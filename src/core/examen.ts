import { poser, type Banque } from './banque';
import { melanger, tirerPondere, type Rng } from './rng';
import { SEUIL_REUSSITE, THEMES } from './themes';
import type { Niveau, NotionId, Question, QuestionPosee, ReponseDonnee, ThemeId } from './types';

export interface PlanExamen {
  readonly niveau: Niveau;
  readonly questions: readonly QuestionPosee[];
}

export interface Ventilation {
  readonly theme: ThemeId;
  readonly notion?: NotionId;
  readonly justes: number;
  readonly total: number;
}

export interface Correction {
  readonly score: number;
  readonly total: number;
  readonly reussi: boolean;
  readonly parTheme: readonly Ventilation[];
  readonly parNotion: readonly Ventilation[];
  readonly erreurs: readonly string[];
}

export type PoidsQuestion = (q: Question) => number;

/**
 * Compose un examen blanc conforme à l'arrêté du 10 octobre 2025 :
 * 40 questions, nombre fixe par thème et par notion. Les questions de connaissance
 * sont tirées en priorité dans la liste officielle du niveau.
 */
export function construireExamen(banque: Banque, niveau: Niveau, rng: Rng, poids: PoidsQuestion = () => 1): PlanExamen {
  const questions: QuestionPosee[] = [];
  for (const t of THEMES) {
    const duTheme: Question[] = [];
    for (const n of t.notions) {
      const type = n.id === 'situation' ? 'situation' : 'connaissance';
      const pool = banque.filtrer({ niveau, theme: t.id, notion: n.id, type });
      const officielles = pool.filter((q) => q.officielle || type === 'situation');
      const autres = pool.filter((q) => !officielles.includes(q));
      const tirage = tirerPondere(officielles, n.nbExamen, poids, rng);
      if (tirage.length < n.nbExamen) tirage.push(...tirerPondere(autres, n.nbExamen - tirage.length, poids, rng));
      if (tirage.length < n.nbExamen) {
        throw new Error(`Banque insuffisante : ${t.id}/${n.id} (${niveau}) — ${tirage.length}/${n.nbExamen}`);
      }
      duTheme.push(...tirage);
    }
    for (const q of melanger(duTheme, rng)) questions.push(poser(q, rng));
  }
  return { niveau, questions };
}

export function corriger(plan: PlanExamen, reponses: readonly (ReponseDonnee | undefined)[]): Correction {
  const parTheme = new Map<ThemeId, { justes: number; total: number }>();
  const parNotion = new Map<string, { theme: ThemeId; notion: NotionId; justes: number; total: number }>();
  const erreurs: string[] = [];
  let score = 0;
  plan.questions.forEach((qp, i) => {
    const q = qp.question;
    const juste = reponses[i]?.choixAffiche === qp.bonneAffichee;
    if (juste) score++;
    else erreurs.push(q.id);
    const t = parTheme.get(q.theme) ?? { justes: 0, total: 0 };
    t.total++;
    if (juste) t.justes++;
    parTheme.set(q.theme, t);
    const cle = `${q.theme}/${q.notion}`;
    const n = parNotion.get(cle) ?? { theme: q.theme, notion: q.notion, justes: 0, total: 0 };
    n.total++;
    if (juste) n.justes++;
    parNotion.set(cle, n);
  });
  return {
    score,
    total: plan.questions.length,
    reussi: score >= SEUIL_REUSSITE,
    parTheme: THEMES.filter((t) => parTheme.has(t.id)).map((t) => ({ theme: t.id, ...parTheme.get(t.id)! })),
    parNotion: [...parNotion.values()],
    erreurs,
  };
}
