import { estQuestion } from './validation';
import { melanger, type Rng } from './rng';
import type { Niveau, NotionId, Question, QuestionPosee, ThemeId } from './types';

/** Banque de questions indexée. Immuable une fois construite. */
export class Banque {
  readonly toutes: readonly Question[];
  private readonly parId: ReadonlyMap<string, Question>;

  constructor(questions: readonly Question[]) {
    const ids = new Set<string>();
    for (const q of questions) {
      if (ids.has(q.id)) throw new Error(`Identifiant de question en double : ${q.id}`);
      ids.add(q.id);
    }
    this.toutes = questions;
    this.parId = new Map(questions.map((q) => [q.id, q]));
  }

  static depuisBrut(sources: readonly unknown[][]): Banque {
    const valides: Question[] = [];
    for (const lot of sources) for (const q of lot) if (estQuestion(q)) valides.push(q);
    return new Banque(valides);
  }

  get(id: string): Question | undefined {
    return this.parId.get(id);
  }

  filtrer(f: { niveau?: Niveau; theme?: ThemeId; notion?: NotionId; type?: Question['type']; officielle?: boolean }): Question[] {
    return this.toutes.filter(
      (q) =>
        (f.niveau === undefined || q.niveaux.includes(f.niveau)) &&
        (f.theme === undefined || q.theme === f.theme) &&
        (f.notion === undefined || q.notion === f.notion) &&
        (f.type === undefined || q.type === f.type) &&
        (f.officielle === undefined || q.officielle === f.officielle),
    );
  }
}

/** Mélange les propositions d'une question pour la présenter. */
export function poser(question: Question, rng: Rng): QuestionPosee {
  const ordre = melanger([0, 1, 2, 3], rng) as [number, number, number, number];
  return { question, ordre, bonneAffichee: ordre.indexOf(question.bonne) };
}

/** Reconstitue une question posée depuis une sauvegarde (id + ordre). */
export function reposer(banque: Banque, id: string, ordre: readonly number[]): QuestionPosee | undefined {
  const question = banque.get(id);
  if (!question) return undefined;
  const valide = ordre.length === 4 && [0, 1, 2, 3].every((i) => ordre.includes(i));
  const o = (valide ? ordre : [0, 1, 2, 3]) as [number, number, number, number];
  return { question, ordre: o, bonneAffichee: o.indexOf(question.bonne) };
}
