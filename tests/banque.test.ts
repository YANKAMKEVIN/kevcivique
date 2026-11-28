import { describe, expect, it } from 'vitest';
import { problemesQuestion } from '../src/core/validation';
import { THEMES } from '../src/core/themes';
import { listeOfficielle, normaliser, questionsBrutes, vraieBanque } from './aide';

describe('banque de questions (données réelles)', () => {
  const brutes = questionsBrutes();
  const toutes = brutes.flatMap((b) => b.questions);
  const banque = vraieBanque();

  it('contient les 7 fichiers attendus et plus de 500 questions', () => {
    expect(brutes.map((b) => b.fichier).sort()).toEqual(['droits.json', 'histoire.json', 'institutions.json', 'principes.json', 'situations-droits.json', 'situations-principes.json', 'societe.json']);
    expect(toutes.length).toBeGreaterThan(500);
  });

  it('chaque question est valide', () => {
    const erreurs = toutes.flatMap((q) => problemesQuestion(q).map((p) => `${(q as { id: string }).id}: ${p}`));
    expect(erreurs).toEqual([]);
  });

  it('les identifiants sont uniques', () => {
    const ids = toutes.map((q) => (q as { id: string }).id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const niveau of ['csp', 'cr'] as const) {
    it(`couvre chaque énoncé de la liste officielle ${niveau.toUpperCase()}, dans le bon thème et au bon niveau`, () => {
      const liste = listeOfficielle(niveau);
      const manquants: string[] = [];
      for (const [theme, enonces] of Object.entries(liste)) {
        for (const e of enonces) {
          const trouve = banque.toutes.find((q) => q.officielle && normaliser(q.enonce) === normaliser(e));
          if (!trouve) manquants.push(`[${theme}] ${e}`);
          else {
            expect(trouve.theme, e).toBe(theme);
            expect(trouve.niveaux, e).toContain(niveau);
          }
        }
      }
      expect(manquants).toEqual([]);
    });
  }

  it('toute question marquée officielle figure bien dans une liste officielle', () => {
    const tous = [...Object.values(listeOfficielle('csp')).flat(), ...Object.values(listeOfficielle('cr')).flat()].map(normaliser);
    const intrus = banque.toutes.filter((q) => q.officielle && !tous.includes(normaliser(q.enonce))).map((q) => q.id);
    expect(intrus).toEqual([]);
  });

  it('a assez de questions pour composer un examen par notion et par niveau (3 tirages différents minimum)', () => {
    for (const niveau of ['csp', 'cr'] as const) {
      for (const t of THEMES) {
        for (const n of t.notions) {
          const nb = banque.filtrer({ niveau, theme: t.id, notion: n.id }).length;
          expect(nb, `${niveau} ${t.id}/${n.id}`).toBeGreaterThanOrEqual(n.nbExamen * 3);
        }
      }
    }
  });

  it('propose au moins 25 mises en situation par thème concerné et par niveau', () => {
    for (const niveau of ['csp', 'cr'] as const) {
      for (const theme of ['principes', 'droits'] as const) {
        expect(banque.filtrer({ niveau, theme, type: 'situation' }).length).toBeGreaterThanOrEqual(25);
      }
    }
  });

  it('ne laisse pas deviner la réponse : la bonne réponse n’est pas systématiquement la plus longue', () => {
    const plusLongue = banque.toutes.filter((q) => {
      const l = q.choix[q.bonne].length;
      return q.choix.every((c, i) => i === q.bonne || c.length < l);
    }).length;
    expect(plusLongue / banque.toutes.length).toBeLessThan(0.5);
  });

  it('répartit la bonne réponse sur les 4 positions d’origine', () => {
    const comptes = [0, 0, 0, 0];
    banque.toutes.forEach((q) => comptes[q.bonne]!++);
    comptes.forEach((c) => expect(c / banque.toutes.length).toBeGreaterThan(0.15));
  });

  it('n’utilise pas de formulations interdites (« toutes les réponses », « A et B »)', () => {
    const fautifs = banque.toutes.filter((q) => q.choix.some((c) => /toutes? les réponses|aucune des réponses|^[A-D] et [A-D]$/i.test(c))).map((q) => q.id);
    expect(fautifs).toEqual([]);
  });
});
