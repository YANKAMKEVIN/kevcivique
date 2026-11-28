/**
 * Répétition espacée (système de Leitner à 6 boîtes).
 * Une bonne réponse fait monter la carte d'une boîte, une erreur la renvoie en boîte 1.
 */
export interface EtatCarte {
  boite: number;
  /** jour (numéro de jour depuis l'époque, heure locale) où la carte redevient due */
  due: number;
  vues: number;
  justes: number;
  /** horodatage de la dernière réponse (ms) */
  derniere: number;
  /** la dernière réponse était-elle juste ? */
  derniereJuste: boolean;
}

export const BOITE_MAX = 5;
const INTERVALLES_JOURS = [0, 1, 2, 4, 8, 16] as const;

export function jourDe(ms: number): number {
  const d = new Date(ms);
  return Math.floor((ms - d.getTimezoneOffset() * 60_000) / 86_400_000);
}

export function repondre(etat: EtatCarte | undefined, juste: boolean, maintenant: number): EtatCarte {
  const base: EtatCarte = etat ?? { boite: 0, due: 0, vues: 0, justes: 0, derniere: 0, derniereJuste: false };
  const boite = juste ? Math.min(base.boite + 1, BOITE_MAX) : 1;
  return {
    boite,
    due: jourDe(maintenant) + (INTERVALLES_JOURS[boite] ?? 16),
    vues: base.vues + 1,
    justes: base.justes + (juste ? 1 : 0),
    derniere: maintenant,
    derniereJuste: juste,
  };
}

export function estDue(etat: EtatCarte | undefined, maintenant: number): boolean {
  return etat !== undefined && etat.due <= jourDe(maintenant);
}

/** Maîtrise d'une carte entre 0 et 1 (0 si jamais vue). */
export function maitriseCarte(etat: EtatCarte | undefined): number {
  if (!etat) return 0;
  return etat.boite / BOITE_MAX;
}
