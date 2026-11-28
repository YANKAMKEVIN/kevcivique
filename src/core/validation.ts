import { THEMES } from './themes';
import type { Question } from './types';

/** Valide une entrée brute de la banque ; renvoie la liste des problèmes (vide si valide). */
export function problemesQuestion(q: unknown): string[] {
  const p: string[] = [];
  if (typeof q !== 'object' || q === null) return ['pas un objet'];
  const o = q as Record<string, unknown>;
  const theme = THEMES.find((t) => t.id === o.theme);
  if (typeof o.id !== 'string' || !/^[a-z]{3}-[a-z0-9-]+$/.test(o.id)) p.push('id invalide');
  if (!theme) p.push('thème inconnu');
  else if (!theme.notions.some((n) => n.id === o.notion)) p.push('notion hors thème');
  if (o.type !== 'connaissance' && o.type !== 'situation') p.push('type invalide');
  if ((o.type === 'situation') !== (o.notion === 'situation')) p.push('type et notion incohérents');
  if (!Array.isArray(o.niveaux) || o.niveaux.length === 0 || o.niveaux.some((n) => n !== 'csp' && n !== 'cr')) p.push('niveaux invalides');
  if (typeof o.officielle !== 'boolean') p.push('officielle non booléen');
  if (typeof o.enonce !== 'string' || o.enonce.trim().length < 8) p.push('énoncé trop court');
  if (!Array.isArray(o.choix) || o.choix.length !== 4 || o.choix.some((c) => typeof c !== 'string' || !c.trim())) p.push('4 choix non vides requis');
  else if (new Set(o.choix.map((c: string) => c.trim().toLowerCase())).size !== 4) p.push('choix en double');
  if (o.bonne !== 0 && o.bonne !== 1 && o.bonne !== 2 && o.bonne !== 3) p.push('bonne hors 0..3');
  if (typeof o.explication !== 'string' || o.explication.trim().length < 20) p.push('explication trop courte');
  if (o.reference !== undefined && typeof o.reference !== 'string') p.push('référence invalide');
  return p;
}

export function estQuestion(q: unknown): q is Question {
  return problemesQuestion(q).length === 0;
}
