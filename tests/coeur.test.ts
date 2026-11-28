import { describe, expect, it } from 'vitest';
import { Banque, poser, reposer } from '../src/core/banque';
import { construireExamen, corriger } from '../src/core/examen';
import { creerRng, melanger, tirerPondere } from '../src/core/rng';
import { THEMES, NB_QUESTIONS_EXAMEN, SEUIL_REUSSITE } from '../src/core/themes';
import type { Question, ReponseDonnee } from '../src/core/types';
import { vraieBanque } from './aide';

describe('rng', () => {
  it('est déterministe pour une même graine', () => {
    const a = creerRng(42), b = creerRng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it('produit des valeurs dans [0, 1[', () => {
    const r = creerRng(7);
    for (let i = 0; i < 1000; i++) { const v = r(); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
  });
  it('mélange sans perdre ni dupliquer, sans muter l’entrée', () => {
    const src = [1, 2, 3, 4, 5, 6];
    const m = melanger(src, creerRng(3));
    expect([...m].sort()).toEqual(src);
    expect(src).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('le tirage pondéré favorise les poids élevés', () => {
    const r = creerRng(9);
    let lourd = 0;
    for (let i = 0; i < 400; i++) if (tirerPondere(['leger', 'lourd'], 1, (x) => (x === 'lourd' ? 9 : 1), r)[0] === 'lourd') lourd++;
    expect(lourd).toBeGreaterThan(300);
  });
});

describe('poser / reposer', () => {
  const q = vraieBanque().toutes[0]!;
  it('recalcule la bonne réponse après mélange', () => {
    for (let g = 0; g < 50; g++) {
      const qp = poser(q, creerRng(g));
      expect(qp.ordre[qp.bonneAffichee]).toBe(q.bonne);
      expect([...qp.ordre].sort()).toEqual([0, 1, 2, 3]);
    }
  });
  it('reconstitue une question depuis la sauvegarde et rejette un ordre corrompu', () => {
    const b = vraieBanque();
    const qp = reposer(b, q.id, [3, 1, 0, 2])!;
    expect(qp.question.choix[qp.ordre[qp.bonneAffichee]!]).toBe(q.choix[q.bonne]);
    expect(reposer(b, q.id, [0, 0, 1, 2])!.ordre).toEqual([0, 1, 2, 3]);
    expect(reposer(b, 'inexistant', [0, 1, 2, 3])).toBeUndefined();
  });
});

describe('Banque', () => {
  it('refuse les identifiants en double', () => {
    const q = vraieBanque().toutes[0]!;
    expect(() => new Banque([q, q])).toThrow(/double/);
  });
  it('écarte les entrées invalides au chargement brut', () => {
    const q = vraieBanque().toutes[0]!;
    const b = Banque.depuisBrut([[q, { id: 'xx' }, { ...q, id: 'abc-zzz', choix: ['a', 'a', 'b', 'c'] }]]);
    expect(b.toutes).toHaveLength(1);
  });
});

describe('examen blanc conforme à l’arrêté du 10 octobre 2025', () => {
  const banque = vraieBanque();
  for (const niveau of ['csp', 'cr'] as const) {
    it(`compose 40 questions distinctes avec la répartition officielle (${niveau}) sur 200 tirages`, () => {
      for (let g = 0; g < 200; g++) {
        const plan = construireExamen(banque, niveau, creerRng(g));
        expect(plan.questions).toHaveLength(NB_QUESTIONS_EXAMEN);
        const ids = plan.questions.map((q) => q.question.id);
        expect(new Set(ids).size).toBe(40);
        for (const t of THEMES) for (const n of t.notions) {
          const nb = plan.questions.filter((q) => q.question.theme === t.id && q.question.notion === n.id).length;
          expect(nb, `${t.id}/${n.id}`).toBe(n.nbExamen);
        }
        expect(plan.questions.filter((q) => q.question.type === 'situation')).toHaveLength(12);
        expect(plan.questions.every((q) => q.question.niveaux.includes(niveau))).toBe(true);
        expect(plan.questions.filter((q) => q.question.type === 'connaissance').every((q) => q.question.officielle)).toBe(true);
      }
    });
  }
  it('varie les questions d’un examen à l’autre', () => {
    const a = construireExamen(banque, 'csp', creerRng(1)).questions.map((q) => q.question.id);
    const b = construireExamen(banque, 'csp', creerRng(2)).questions.map((q) => q.question.id);
    expect(a.filter((id) => b.includes(id)).length).toBeLessThan(25);
  });
  it('signale une banque insuffisante plutôt que de produire un examen faux', () => {
    const petite = new Banque(banque.toutes.slice(0, 30) as Question[]);
    expect(() => construireExamen(petite, 'csp', creerRng(1))).toThrow(/insuffisante/);
  });
});

describe('correction', () => {
  const banque = vraieBanque();
  const plan = construireExamen(banque, 'cr', creerRng(5));
  const repondreN = (n: number): ReponseDonnee[] => plan.questions.map((qp, i) => {
    const choix = i < n ? qp.bonneAffichee : (qp.bonneAffichee + 1) % 4;
    return { questionId: qp.question.id, choixAffiche: choix, juste: choix === qp.bonneAffichee, dureeMs: 0 };
  });
  it('32/40 est réussi, 31/40 ne l’est pas', () => {
    expect(corriger(plan, repondreN(SEUIL_REUSSITE)).reussi).toBe(true);
    expect(corriger(plan, repondreN(SEUIL_REUSSITE - 1)).reussi).toBe(false);
  });
  it('une absence de réponse vaut 0', () => {
    const c = corriger(plan, plan.questions.map(() => undefined));
    expect(c.score).toBe(0);
    expect(c.erreurs).toHaveLength(40);
  });
  it('ventile par thème et par notion de façon cohérente', () => {
    const c = corriger(plan, repondreN(40));
    expect(c.score).toBe(40);
    expect(c.parTheme.reduce((s, t) => s + t.total, 0)).toBe(40);
    expect(c.parTheme.map((t) => t.total)).toEqual([11, 6, 11, 8, 4]);
    expect(c.parNotion.reduce((s, n) => s + n.justes, 0)).toBe(40);
  });
});
