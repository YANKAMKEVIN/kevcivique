import type { NotionId, ThemeId } from './types';

export interface NotionInfo {
  readonly id: NotionId;
  readonly libelle: string;
  /** nombre de questions à l'examen (arrêté du 10 octobre 2025, art. 3) */
  readonly nbExamen: number;
}

export interface ThemeInfo {
  readonly id: ThemeId;
  readonly libelle: string;
  readonly court: string;
  readonly glyphe: string;
  readonly notions: readonly NotionInfo[];
}

/**
 * Répartition officielle des 40 questions.
 * Source : arrêté du 10 octobre 2025, article 3 (NOR INTV2527907A), version en vigueur au 27/11/2026.
 */
export const THEMES: readonly ThemeInfo[] = [
  {
    id: 'principes', libelle: 'Principes et valeurs de la République', court: 'Principes', glyphe: 'I',
    notions: [
      { id: 'devise-symboles', libelle: 'Devise et symboles de la République', nbExamen: 3 },
      { id: 'laicite', libelle: 'Laïcité', nbExamen: 2 },
      { id: 'situation', libelle: 'Mises en situation', nbExamen: 6 },
    ],
  },
  {
    id: 'institutions', libelle: 'Système institutionnel et politique', court: 'Institutions', glyphe: 'II',
    notions: [
      { id: 'democratie-vote', libelle: 'Démocratie et droit de vote', nbExamen: 3 },
      { id: 'organisation', libelle: 'Organisation de la République française', nbExamen: 2 },
      { id: 'europe', libelle: 'Institutions européennes', nbExamen: 1 },
    ],
  },
  {
    id: 'droits', libelle: 'Droits et devoirs', court: 'Droits et devoirs', glyphe: 'III',
    notions: [
      { id: 'droits-fondamentaux', libelle: 'Droits fondamentaux', nbExamen: 2 },
      { id: 'obligations', libelle: 'Obligations et devoirs', nbExamen: 3 },
      { id: 'situation', libelle: 'Mises en situation', nbExamen: 6 },
    ],
  },
  {
    id: 'histoire', libelle: 'Histoire, géographie et culture', court: 'Histoire et géo', glyphe: 'IV',
    notions: [
      { id: 'periodes', libelle: 'Périodes et personnages historiques', nbExamen: 3 },
      { id: 'geographie', libelle: 'Territoires et géographie', nbExamen: 3 },
      { id: 'patrimoine', libelle: 'Patrimoine français', nbExamen: 2 },
    ],
  },
  {
    id: 'societe', libelle: 'Vivre dans la société française', court: 'Vie en France', glyphe: 'V',
    notions: [
      { id: 'installation', libelle: "S'installer et résider en France", nbExamen: 1 },
      { id: 'soins', libelle: "L'accès aux soins", nbExamen: 1 },
      { id: 'travail', libelle: 'Travailler en France', nbExamen: 1 },
      { id: 'parentalite', libelle: 'Autorité parentale et école', nbExamen: 1 },
    ],
  },
];

export const NB_QUESTIONS_EXAMEN = 40;
export const SEUIL_REUSSITE = 32;
export const DUREE_EXAMEN_MS = 45 * 60 * 1000;

export function theme(id: ThemeId): ThemeInfo {
  const t = THEMES.find((x) => x.id === id);
  if (!t) throw new Error(`Thème inconnu : ${id}`);
  return t;
}

export function libelleNotion(themeId: ThemeId, notion: NotionId): string {
  return theme(themeId).notions.find((n) => n.id === notion)?.libelle ?? notion;
}

export const NIVEAUX_LIBELLES = {
  csp: { court: 'CSP', long: 'Carte de séjour pluriannuelle' },
  cr: { court: 'CR', long: 'Carte de résident' },
} as const;
