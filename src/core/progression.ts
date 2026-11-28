import type { Banque } from './banque';
import { maitriseCarte, estDue, type EtatCarte } from './srs';
import { SEUIL_REUSSITE, THEMES } from './themes';
import type { Niveau, NotionId, ThemeId } from './types';

export type Cartes = Readonly<Record<string, EtatCarte>>;

export interface MaitriseNotion {
  readonly theme: ThemeId;
  readonly notion: NotionId;
  readonly nbExamen: number;
  readonly total: number;
  readonly vues: number;
  /** 0..1 : moyenne des boîtes de Leitner sur toutes les questions du niveau */
  readonly maitrise: number;
  /** probabilité estimée de bien répondre à une question de cette notion */
  readonly pJuste: number;
}

/** Probabilité de bonne réponse estimée (lissage de Laplace, pondéré par la couverture). */
function tauxCarte(c: EtatCarte): number {
  return (c.justes + (c.derniereJuste ? 1 : 0)) / (c.vues + 1);
}

/**
 * Niveau général estimé sur toutes les questions vues : sert d'a priori pour les questions
 * jamais rencontrées (quelqu'un qui réussit ailleurs a de bonnes chances de réussir aussi celles-ci).
 */
export function aPriori(cartes: Cartes): number {
  const toutes = Object.values(cartes);
  const somme = toutes.reduce((s, c) => s + tauxCarte(c), 0);
  return (somme + 1) / (toutes.length + 2);
}

function estimerP(cartes: readonly (EtatCarte | undefined)[], prior: number): number {
  const vues = cartes.filter((c): c is EtatCarte => c !== undefined);
  if (vues.length === 0) return prior;
  // Taux de réussite par carte, la dernière réponse comptant double (récence).
  const somme = vues.reduce((s, c) => s + tauxCarte(c), 0);
  const pVues = (somme + prior) / (vues.length + 1);
  const couverture = vues.length / cartes.length;
  return couverture * pVues + (1 - couverture) * prior;
}

export function maitriseParNotion(banque: Banque, cartes: Cartes, niveau: Niveau): MaitriseNotion[] {
  const out: MaitriseNotion[] = [];
  const prior = aPriori(cartes);
  for (const t of THEMES) {
    for (const n of t.notions) {
      const qs = banque.filtrer({ niveau, theme: t.id, notion: n.id });
      const etats = qs.map((q) => cartes[q.id]);
      out.push({
        theme: t.id,
        notion: n.id,
        nbExamen: n.nbExamen,
        total: qs.length,
        vues: etats.filter(Boolean).length,
        maitrise: qs.length ? etats.reduce((s, e) => s + maitriseCarte(e), 0) / qs.length : 0,
        pJuste: qs.length ? estimerP(etats, prior) : 0,
      });
    }
  }
  return out;
}

export function maitriseParTheme(notions: readonly MaitriseNotion[]): { theme: ThemeId; maitrise: number; vues: number; total: number }[] {
  return THEMES.map((t) => {
    const ns = notions.filter((n) => n.theme === t.id);
    const total = ns.reduce((s, n) => s + n.total, 0);
    return {
      theme: t.id,
      total,
      vues: ns.reduce((s, n) => s + n.vues, 0),
      maitrise: total ? ns.reduce((s, n) => s + n.maitrise * n.total, 0) / total : 0,
    };
  });
}

/**
 * Probabilité de réussir l'examen (≥ 32/40) : distribution de Poisson-binomiale
 * sur les 40 questions, chaque notion ayant sa probabilité estimée.
 */
export function probabiliteReussite(notions: readonly MaitriseNotion[]): { scoreAttendu: number; pReussite: number } {
  const ps: number[] = [];
  for (const n of notions) for (let i = 0; i < n.nbExamen; i++) ps.push(n.pJuste);
  let dist = [1];
  for (const p of ps) {
    const suivante = new Array<number>(dist.length + 1).fill(0);
    dist.forEach((v, k) => {
      suivante[k] = (suivante[k] ?? 0) + v * (1 - p);
      suivante[k + 1] = (suivante[k + 1] ?? 0) + v * p;
    });
    dist = suivante;
  }
  const pReussite = dist.slice(SEUIL_REUSSITE).reduce((s, v) => s + v, 0);
  return { scoreAttendu: ps.reduce((s, p) => s + p, 0), pReussite };
}

export function nbDues(banque: Banque, cartes: Cartes, niveau: Niveau, maintenant: number): number {
  return banque.filtrer({ niveau }).filter((q) => estDue(cartes[q.id], maintenant)).length;
}
