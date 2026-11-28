import { describe, expect, it } from 'vitest';
import { composerSerie, poidsApprentissage, poolPour } from '../src/core/entrainement';
import { maitriseParNotion, maitriseParTheme, nbDues, probabiliteReussite, aPriori, type Cartes } from '../src/core/progression';
import { creerRng } from '../src/core/rng';
import { BOITE_MAX, estDue, jourDe, maitriseCarte, repondre } from '../src/core/srs';
import { vraieBanque } from './aide';

const JOUR = 86_400_000;
const T0 = new Date('2026-11-28T10:00:00').getTime();

describe('répétition espacée (Leitner)', () => {
  it('monte d’une boîte par bonne réponse et espace les révisions', () => {
    let c = repondre(undefined, true, T0);
    expect(c.boite).toBe(1);
    expect(c.due).toBe(jourDe(T0) + 1);
    c = repondre(c, true, T0);
    c = repondre(c, true, T0);
    expect(c.boite).toBe(3);
    expect(c.due).toBe(jourDe(T0) + 4);
  });
  it('plafonne à la dernière boîte', () => {
    let c = repondre(undefined, true, T0);
    for (let i = 0; i < 10; i++) c = repondre(c, true, T0);
    expect(c.boite).toBe(BOITE_MAX);
    expect(maitriseCarte(c)).toBe(1);
  });
  it('renvoie en boîte 1 après une erreur, révisable dès le lendemain', () => {
    let c = repondre(undefined, true, T0);
    c = repondre(repondre(c, true, T0), false, T0);
    expect(c.boite).toBe(1);
    expect(c.derniereJuste).toBe(false);
    expect(estDue(c, T0)).toBe(false);
    expect(estDue(c, T0 + JOUR)).toBe(true);
    expect(c.vues).toBe(3);
    expect(c.justes).toBe(2);
  });
});

describe('entraînement', () => {
  const banque = vraieBanque();
  it('une série par thème ne contient que ce thème, sans doublon', () => {
    const s = composerSerie(banque, 'csp', { type: 'theme', theme: 'histoire', notion: 'geographie' }, {}, T0, creerRng(1));
    expect(s).toHaveLength(10);
    expect(new Set(s.map((q) => q.question.id)).size).toBe(10);
    expect(s.every((q) => q.question.theme === 'histoire' && q.question.notion === 'geographie')).toBe(true);
  });
  it('le mode erreurs ne propose que les questions ratées à la dernière tentative', () => {
    const [a, b] = banque.filtrer({ niveau: 'cr' });
    const cartes: Cartes = { [a!.id]: repondre(undefined, false, T0), [b!.id]: repondre(undefined, true, T0) };
    expect(poolPour(banque, 'cr', { type: 'erreurs' }, cartes, T0).map((q) => q.id)).toEqual([a!.id]);
  });
  it('le mode révision ne propose que les cartes dues', () => {
    const [a, b] = banque.filtrer({ niveau: 'csp' });
    const cartes: Cartes = { [a!.id]: repondre(undefined, true, T0 - 3 * JOUR), [b!.id]: repondre(repondre(repondre(undefined, true, T0), true, T0), true, T0) };
    expect(poolPour(banque, 'csp', { type: 'revision' }, cartes, T0).map((q) => q.id)).toEqual([a!.id]);
    expect(nbDues(banque, cartes, 'csp', T0)).toBe(1);
  });
  it('donne la priorité aux erreurs, puis aux questions nouvelles', () => {
    const [a, b, c] = banque.toutes;
    const p = poidsApprentissage({ [a!.id]: repondre(undefined, false, T0), [c!.id]: repondre(repondre(repondre(undefined, true, T0), true, T0), true, T0) }, T0);
    expect(p(a!)).toBeGreaterThan(p(b!));
    expect(p(b!)).toBeGreaterThan(p(c!));
  });
  it('les situations ne contiennent que des mises en situation', () => {
    const s = composerSerie(banque, 'cr', { type: 'situations' }, {}, T0, creerRng(4));
    expect(s.every((q) => q.question.type === 'situation')).toBe(true);
  });
});

describe('progression et estimation de réussite', () => {
  const banque = vraieBanque();
  it('sans données : maîtrise nulle, a priori neutre', () => {
    const m = maitriseParNotion(banque, {}, 'csp');
    expect(m.every((n) => n.maitrise === 0)).toBe(true);
    expect(aPriori({})).toBe(0.5);
    const { scoreAttendu } = probabiliteReussite(m);
    expect(scoreAttendu).toBeCloseTo(20, 5);
  });
  it('quelqu’un qui maîtrise toute la banque a une très forte chance de réussite', () => {
    let cartes: Cartes = {};
    for (const q of banque.filtrer({ niveau: 'csp' })) {
      let c = repondre(undefined, true, T0);
      for (let i = 0; i < 5; i++) c = repondre(c, true, T0);
      cartes = { ...cartes, [q.id]: c };
    }
    const m = maitriseParNotion(banque, cartes, 'csp');
    expect(maitriseParTheme(m).every((t) => t.maitrise === 1)).toBe(true);
    expect(probabiliteReussite(m).pReussite).toBeGreaterThan(0.95);
  });
  it('quelqu’un qui se trompe partout a une chance quasi nulle', () => {
    const cartes: Cartes = Object.fromEntries(banque.filtrer({ niveau: 'cr' }).map((q) => [q.id, repondre(repondre(undefined, false, T0), false, T0)]));
    expect(probabiliteReussite(maitriseParNotion(banque, cartes, 'cr')).pReussite).toBeLessThan(0.01);
  });
  it('la distribution de Poisson-binomiale est bien normalisée (p = 0,8 partout ⇒ P(≥32) ≈ 0,59)', () => {
    const m = maitriseParNotion(banque, {}, 'csp').map((n) => ({ ...n, pJuste: 0.8 }));
    const { pReussite, scoreAttendu } = probabiliteReussite(m);
    expect(scoreAttendu).toBeCloseTo(32, 5);
    expect(pReussite).toBeGreaterThan(0.55);
    expect(pReussite).toBeLessThan(0.65);
  });
});
