import type { Sauvegarde } from './sauvegarde';

/**
 * Offre gratuite et Premium. Règle simple à expliquer en une phrase :
 * gratuit = 20 questions d'entraînement par jour + 1 examen blanc complet + toutes les fiches ;
 * Premium (paiement unique) = tout en illimité.
 * Tant que la vente n'est pas configurée (pas de clé publique), tout reste gratuit et illimité.
 */
export const QUOTA_QUESTIONS_JOUR = 20;
export const EXAMENS_GRATUITS = 1;

export interface Acces {
  readonly premium: boolean;
  /** questions d'entraînement encore disponibles aujourd'hui (Infinity si illimité) */
  readonly questionsRestantes: number;
  /** examens blancs encore disponibles (Infinity si illimité) */
  readonly examensRestants: number;
}

export const ACCES_ILLIMITE: Acces = { premium: true, questionsRestantes: Infinity, examensRestants: Infinity };

export function questionsDuJour(s: Sauvegarde, jour: string): number {
  return s.quota.jour === jour ? s.quota.questions : 0;
}

/** Examens blancs consommés : terminés + celui en cours (commencer un examen le consomme). */
export function examensConsommes(s: Sauvegarde): number {
  return s.historique.length + (s.enCours ? 1 : 0);
}

export function calculerAcces(s: Sauvegarde, jour: string, venteActive: boolean, premium: boolean): Acces {
  if (!venteActive || premium) return ACCES_ILLIMITE;
  return {
    premium: false,
    questionsRestantes: Math.max(0, QUOTA_QUESTIONS_JOUR - questionsDuJour(s, jour)),
    examensRestants: Math.max(0, EXAMENS_GRATUITS - examensConsommes(s)),
  };
}

/** Compte une question d'entraînement répondue aujourd'hui. */
export function compterQuestion(s: Sauvegarde, jour: string): void {
  s.quota = { jour, questions: questionsDuJour(s, jour) + 1 };
}

/** Taille d'une série en tenant compte du quota restant (0 = afficher l'offre Premium). */
export function tailleSerieAutorisee(acces: Acces, tailleVoulue: number): number {
  return Math.max(0, Math.min(tailleVoulue, acces.questionsRestantes));
}
