import { poser, type Banque } from './banque';
import { tirerPondere, type Rng } from './rng';
import { estDue, jourDe } from './srs';
import type { Cartes } from './progression';
import type { Niveau, NotionId, Question, QuestionPosee, ThemeId } from './types';

export type ModeEntrainement =
  | { readonly type: 'theme'; readonly theme: ThemeId; readonly notion?: NotionId }
  | { readonly type: 'situations' }
  | { readonly type: 'erreurs' }
  | { readonly type: 'revision' }
  | { readonly type: 'rapide' };

export const TAILLE_SERIE = 10;

/**
 * Poids d'une question pour l'entraînement : les questions dues, ratées ou jamais vues
 * passent en priorité ; les questions bien maîtrisées reviennent rarement.
 */
export function poidsApprentissage(cartes: Cartes, maintenant: number): (q: Question) => number {
  const jour = jourDe(maintenant);
  return (q) => {
    const c = cartes[q.id];
    if (!c) return 3;
    if (!c.derniereJuste) return 6;
    if (c.due <= jour) return 4;
    return Math.max(0.15, 1 - c.boite * 0.18);
  };
}

export function poolPour(banque: Banque, niveau: Niveau, mode: ModeEntrainement, cartes: Cartes, maintenant: number): Question[] {
  const base = banque.filtrer({ niveau });
  switch (mode.type) {
    case 'theme':
      return base.filter((q) => q.theme === mode.theme && (mode.notion === undefined || q.notion === mode.notion));
    case 'situations':
      return base.filter((q) => q.type === 'situation');
    case 'erreurs':
      return base.filter((q) => cartes[q.id] && !cartes[q.id]!.derniereJuste);
    case 'revision':
      return base.filter((q) => estDue(cartes[q.id], maintenant));
    case 'rapide':
      return base;
  }
}

export function composerSerie(
  banque: Banque, niveau: Niveau, mode: ModeEntrainement, cartes: Cartes, maintenant: number, rng: Rng, taille = TAILLE_SERIE,
): QuestionPosee[] {
  const pool = poolPour(banque, niveau, mode, cartes, maintenant);
  return tirerPondere(pool, Math.min(taille, pool.length), poidsApprentissage(cartes, maintenant), rng).map((q) => poser(q, rng));
}
