/** Modèle de domaine de Laurier. Aucune dépendance au DOM ici. */

export type ThemeId = 'principes' | 'institutions' | 'droits' | 'histoire' | 'societe';
export type Niveau = 'csp' | 'cr';
export type TypeQuestion = 'connaissance' | 'situation';

export type NotionId =
  | 'devise-symboles' | 'laicite'
  | 'democratie-vote' | 'organisation' | 'europe'
  | 'droits-fondamentaux' | 'obligations'
  | 'periodes' | 'geographie' | 'patrimoine'
  | 'installation' | 'soins' | 'travail' | 'parentalite'
  | 'situation';

export interface Question {
  readonly id: string;
  readonly theme: ThemeId;
  readonly notion: NotionId;
  readonly type: TypeQuestion;
  readonly niveaux: readonly Niveau[];
  readonly officielle: boolean;
  readonly enonce: string;
  readonly choix: readonly [string, string, string, string];
  readonly bonne: 0 | 1 | 2 | 3;
  readonly explication: string;
  readonly reference?: string;
}

/** Une question telle que présentée : choix mélangés, bonne réponse recalculée. */
export interface QuestionPosee {
  readonly question: Question;
  /** ordre[i] = index du choix d'origine affiché en position i */
  readonly ordre: readonly [number, number, number, number];
  readonly bonneAffichee: number;
}

export interface ReponseDonnee {
  readonly questionId: string;
  /** index affiché choisi, ou null si pas de réponse */
  readonly choixAffiche: number | null;
  readonly juste: boolean;
  readonly dureeMs: number;
}
