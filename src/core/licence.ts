import { signAsync, verifyAsync } from '@noble/ed25519';

/**
 * Licence Premium : un jeton signé (Ed25519) que l'application vérifie hors ligne avec la clé publique.
 * Format : `LAURIER-1.<charge utile en base64url>.<signature en base64url>`.
 * La clé privée ne quitte jamais le serveur de licence (ou le poste de Kevin) ; l'application ne contient
 * que la clé publique, donc personne ne peut fabriquer un jeton valide à partir du code de l'appli.
 * Ce module n'a aucune dépendance au DOM : il est partagé par l'appli, le serveur et les scripts.
 */
export const PREFIXE_LICENCE = 'LAURIER-1';

export interface ChargeLicence {
  /** produit acheté ; une seule offre pour l'instant */
  readonly p: 'premium';
  /** identifiant de la commande (session Stripe, ou référence manuelle pour le support) */
  readonly i: string;
  /** date d'émission (ms) */
  readonly d: number;
}

const encodeur = new TextEncoder();
const decodeur = new TextDecoder();

export function base64url(octets: Uint8Array): string {
  let binaire = '';
  for (const o of octets) binaire += String.fromCharCode(o);
  return btoa(binaire).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function depuisBase64url(texte: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(texte)) return null;
  try {
    const b64 = texte.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (texte.length % 4)) % 4);
    return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

export function hexVersOctets(hex: string): Uint8Array | null {
  const propre = hex.trim().toLowerCase();
  if (!/^([0-9a-f]{2})+$/.test(propre)) return null;
  return Uint8Array.from(propre.match(/../g)!.map((x) => parseInt(x, 16)));
}

export function octetsVersHex(o: Uint8Array): string {
  return Array.from(o, (x) => x.toString(16).padStart(2, '0')).join('');
}

function estCharge(x: unknown): x is ChargeLicence {
  if (typeof x !== 'object' || x === null) return false;
  const o = x as Record<string, unknown>;
  return o.p === 'premium' && typeof o.i === 'string' && o.i.length > 0 && o.i.length <= 200 && typeof o.d === 'number' && Number.isFinite(o.d);
}

/** Nettoie un jeton collé par l'utilisateur (espaces, retours à la ligne, lien complet). */
export function nettoyerJeton(saisie: string): string {
  const s = saisie.trim();
  const dansLien = /licence=([A-Za-z0-9._-]+)/.exec(s);
  return (dansLien ? dansLien[1]! : s).replace(/\s+/g, '');
}

/** Lit la charge utile sans vérifier la signature (pour l'affichage ou un état optimiste). */
export function lireJeton(jeton: string): ChargeLicence | null {
  const parties = jeton.split('.');
  if (parties.length !== 3 || parties[0] !== PREFIXE_LICENCE) return null;
  const octets = depuisBase64url(parties[1]!);
  if (!octets) return null;
  try {
    const charge = JSON.parse(decodeur.decode(octets)) as unknown;
    return estCharge(charge) ? charge : null;
  } catch {
    return null;
  }
}

/** Vérifie la signature d'un jeton avec la clé publique (32 octets, en hexadécimal). */
export async function verifierJeton(jeton: string, clePubliqueHex: string): Promise<ChargeLicence | null> {
  const charge = lireJeton(jeton);
  const cle = hexVersOctets(clePubliqueHex);
  if (!charge || !cle || cle.length !== 32) return null;
  const [prefixe, corps, signature] = jeton.split('.') as [string, string, string];
  const sig = depuisBase64url(signature);
  if (!sig || sig.length !== 64) return null;
  try {
    return (await verifyAsync(sig, encodeur.encode(`${prefixe}.${corps}`), cle)) ? charge : null;
  } catch {
    return null;
  }
}

/** Émet un jeton signé (serveur de licence, script de support, tests). */
export async function emettreJeton(charge: ChargeLicence, clePriveeHex: string): Promise<string> {
  const cle = hexVersOctets(clePriveeHex);
  if (!cle || cle.length !== 32) throw new Error('Clé privée invalide : 32 octets en hexadécimal attendus.');
  if (!estCharge(charge)) throw new Error('Charge de licence invalide.');
  const corps = base64url(encodeur.encode(JSON.stringify({ p: charge.p, i: charge.i, d: charge.d })));
  const signature = await signAsync(encodeur.encode(`${PREFIXE_LICENCE}.${corps}`), cle);
  return `${PREFIXE_LICENCE}.${corps}.${base64url(signature)}`;
}
