import type { EtatCarte } from './srs';
import type { Niveau, ThemeId } from './types';

/**
 * Sauvegarde versionnée. Toute évolution du format passe par une migration
 * (MIGRATIONS) et un test. Les données invalides ne font jamais planter l'application :
 * on tente la copie de secours, puis on repart d'un état neuf en conservant la copie corrompue.
 */
export const VERSION_SAUVEGARDE = 3;
export const CLE = 'laurier.sauvegarde';
export const CLE_SECOURS = 'laurier.sauvegarde.secours';
export const CLE_CORROMPUE = 'laurier.sauvegarde.corrompue';

export interface ExamenPasse {
  readonly date: number;
  readonly niveau: Niveau;
  readonly score: number;
  readonly total: number;
  readonly dureeMs: number;
  readonly parTheme: readonly { theme: ThemeId; justes: number; total: number }[];
  readonly erreurs: readonly string[];
  /** détail pour la correction question par question (conservé pour les 10 derniers examens) */
  readonly detail?: { readonly questions: readonly { id: string; ordre: readonly number[] }[]; readonly reponses: readonly (number | null)[] };
}

export const NB_DETAILS_CONSERVES = 10;

export interface ExamenEnCours {
  readonly niveau: Niveau;
  readonly debut: number;
  readonly questions: readonly { id: string; ordre: readonly number[] }[];
  readonly reponses: readonly (number | null)[];
  readonly marquees: readonly number[];
  readonly index: number;
}

export interface Reglages {
  theme: 'auto' | 'clair' | 'sombre';
  texte: 'normal' | 'grand';
  sons: boolean;
  animations: boolean;
}

/** Accès Premium enregistré sur l'appareil. Le jeton (achat web ou code) est revérifié à chaque lancement. */
export interface LicenceStockee {
  readonly jeton: string | null;
  readonly source: 'web' | 'code' | 'store';
  readonly activeeLe: number;
}

export interface Sauvegarde {
  version: typeof VERSION_SAUVEGARDE;
  creeLe: number;
  niveau: Niveau | null;
  dateExamen: string | null;
  cartes: Record<string, EtatCarte>;
  historique: ExamenPasse[];
  enCours: ExamenEnCours | null;
  /** jours (AAAA-MM-JJ) où l'utilisateur s'est entraîné, pour la série */
  joursActifs: string[];
  reglages: Reglages;
  /** questions d'entraînement répondues aujourd'hui (offre gratuite) */
  quota: { jour: string; questions: number };
  licence: LicenceStockee | null;
}

export interface Stockage {
  getItem(cle: string): string | null;
  setItem(cle: string, valeur: string): void;
  removeItem(cle: string): void;
}

export function reglagesParDefaut(): Reglages {
  return { theme: 'auto', texte: 'normal', sons: true, animations: true };
}

export function sauvegardeNeuve(maintenant: number): Sauvegarde {
  return {
    version: VERSION_SAUVEGARDE,
    creeLe: maintenant,
    niveau: null,
    dateExamen: null,
    cartes: {},
    historique: [],
    enCours: null,
    joursActifs: [],
    reglages: reglagesParDefaut(),
    quota: { jour: '', questions: 0 },
    licence: null,
  };
}

type Brut = Record<string, unknown>;

/** v1 (prototype) : { version: 1, niveau, progression: { [id]: { boite, vues, justes } }, examens: [...] } */
function migrerV1(v1: Brut): Brut {
  const progression = (v1.progression ?? {}) as Record<string, Brut>;
  const cartes: Record<string, EtatCarte> = {};
  for (const [id, p] of Object.entries(progression)) {
    const boite = Number(p.boite) || 0;
    cartes[id] = { boite, due: 0, vues: Number(p.vues) || 0, justes: Number(p.justes) || 0, derniere: 0, derniereJuste: boite > 1 };
  }
  return {
    version: 2,
    creeLe: Number(v1.creeLe) || Date.now(),
    niveau: v1.niveau ?? null,
    dateExamen: null,
    cartes,
    historique: Array.isArray(v1.examens) ? v1.examens : [],
    enCours: null,
    joursActifs: [],
    reglages: reglagesParDefaut(),
  };
}

/** v2 → v3 : ajout de l'offre gratuite (quota du jour) et de la licence Premium. */
function migrerV2(v2: Brut): Brut {
  return { ...v2, version: 3, quota: { jour: '', questions: 0 }, licence: null };
}

const MIGRATIONS: Record<number, (b: Brut) => Brut> = { 1: migrerV1, 2: migrerV2 };

function lireLicence(x: unknown): LicenceStockee | null {
  if (typeof x !== 'object' || x === null) return null;
  const o = x as Brut;
  const source = o.source === 'web' || o.source === 'code' || o.source === 'store' ? o.source : null;
  const jeton = typeof o.jeton === 'string' && o.jeton.length < 2000 ? o.jeton : null;
  if (!source || (source !== 'store' && !jeton)) return null;
  return { jeton, source, activeeLe: typeof o.activeeLe === 'number' ? o.activeeLe : 0 };
}

function lireQuota(x: unknown): { jour: string; questions: number } {
  const o = (typeof x === 'object' && x !== null ? x : {}) as Brut;
  const jour = typeof o.jour === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.jour) ? o.jour : '';
  const questions = typeof o.questions === 'number' && Number.isFinite(o.questions) && o.questions >= 0 ? Math.floor(o.questions) : 0;
  return jour ? { jour, questions } : { jour: '', questions: 0 };
}

function estCarte(c: unknown): c is EtatCarte {
  if (typeof c !== 'object' || c === null) return false;
  const o = c as Brut;
  return ['boite', 'due', 'vues', 'justes', 'derniere'].every((k) => typeof o[k] === 'number' && Number.isFinite(o[k])) && typeof o.derniereJuste === 'boolean';
}

/** Normalise une sauvegarde à jour : écarte les champs invalides plutôt que d'échouer. */
function normaliser(b: Brut, maintenant: number): Sauvegarde {
  const neuve = sauvegardeNeuve(maintenant);
  const cartes: Record<string, EtatCarte> = {};
  if (typeof b.cartes === 'object' && b.cartes !== null) {
    for (const [id, c] of Object.entries(b.cartes as Brut)) if (estCarte(c)) cartes[id] = c;
  }
  const r = (typeof b.reglages === 'object' && b.reglages !== null ? b.reglages : {}) as Partial<Reglages>;
  const niveau = b.niveau === 'csp' || b.niveau === 'cr' ? b.niveau : null;
  const historique = Array.isArray(b.historique)
    ? (b.historique as ExamenPasse[]).filter((e) => e && typeof e.score === 'number' && typeof e.date === 'number' && Array.isArray(e.parTheme))
    : [];
  const enCours = b.enCours && typeof b.enCours === 'object' && Array.isArray((b.enCours as Brut).questions) ? (b.enCours as ExamenEnCours) : null;
  return {
    version: VERSION_SAUVEGARDE,
    creeLe: typeof b.creeLe === 'number' ? b.creeLe : neuve.creeLe,
    niveau,
    dateExamen: typeof b.dateExamen === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.dateExamen) ? b.dateExamen : null,
    cartes,
    historique: historique.slice(-100),
    enCours,
    joursActifs: Array.isArray(b.joursActifs) ? (b.joursActifs as unknown[]).filter((j): j is string => typeof j === 'string').slice(-400) : [],
    reglages: {
      theme: r.theme === 'clair' || r.theme === 'sombre' ? r.theme : 'auto',
      texte: r.texte === 'grand' ? 'grand' : 'normal',
      sons: typeof r.sons === 'boolean' ? r.sons : true,
      animations: typeof r.animations === 'boolean' ? r.animations : true,
    },
    quota: lireQuota(b.quota),
    licence: lireLicence(b.licence),
  };
}

/** Décode un texte de sauvegarde ; renvoie null s'il est illisible ou d'une version future. */
export function decoder(texte: string | null, maintenant: number): Sauvegarde | null {
  if (!texte) return null;
  let b: Brut;
  try {
    const parse = JSON.parse(texte) as unknown;
    if (typeof parse !== 'object' || parse === null || Array.isArray(parse)) return null;
    b = parse as Brut;
  } catch {
    return null;
  }
  let version = typeof b.version === 'number' ? b.version : 0;
  if (version > VERSION_SAUVEGARDE || version < 1) return null;
  while (version < VERSION_SAUVEGARDE) {
    const m = MIGRATIONS[version];
    if (!m) return null;
    b = m(b);
    version = typeof b.version === 'number' ? b.version : version + 1;
  }
  return normaliser(b, maintenant);
}

export function charger(stockage: Stockage, maintenant: number): { sauvegarde: Sauvegarde; recuperee: boolean } {
  let principal: string | null = null;
  try {
    principal = stockage.getItem(CLE);
  } catch {
    return { sauvegarde: sauvegardeNeuve(maintenant), recuperee: false };
  }
  const ok = decoder(principal, maintenant);
  if (ok) return { sauvegarde: ok, recuperee: false };
  if (principal === null) return { sauvegarde: sauvegardeNeuve(maintenant), recuperee: false };
  // Sauvegarde principale illisible : on la met de côté et on tente la copie de secours.
  try {
    stockage.setItem(CLE_CORROMPUE, principal);
  } catch {
    /* stockage plein : tant pis pour la copie */
  }
  const secours = decoder(safeGet(stockage, CLE_SECOURS), maintenant);
  return { sauvegarde: secours ?? sauvegardeNeuve(maintenant), recuperee: true };
}

function safeGet(s: Stockage, cle: string): string | null {
  try {
    return s.getItem(cle);
  } catch {
    return null;
  }
}

/** Écrit la sauvegarde ; l'ancienne version valide devient la copie de secours. Renvoie false si l'écriture échoue. */
export function ecrire(stockage: Stockage, s: Sauvegarde): boolean {
  try {
    const precedent = stockage.getItem(CLE);
    if (precedent && decoder(precedent, Date.now())) stockage.setItem(CLE_SECOURS, precedent);
    stockage.setItem(CLE, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

export function exporter(s: Sauvegarde): string {
  return JSON.stringify({ application: 'laurier', exporteLe: new Date().toISOString(), ...s }, null, 0);
}

export function importer(texte: string, maintenant: number): Sauvegarde | null {
  try {
    const b = JSON.parse(texte) as Brut;
    if (b.application !== 'laurier') return null;
    delete b.application;
    delete b.exporteLe;
    return decoder(JSON.stringify(b), maintenant);
  } catch {
    return null;
  }
}

export function memoireStockage(): Stockage & { donnees: Map<string, string> } {
  const donnees = new Map<string, string>();
  return {
    donnees,
    getItem: (k) => donnees.get(k) ?? null,
    setItem: (k, v) => void donnees.set(k, v),
    removeItem: (k) => void donnees.delete(k),
  };
}
