import { emettreJeton } from '../../src/core/licence';

/**
 * Serveur de licence Laurier (Cloudflare Worker, offre gratuite suffisante).
 * Deux routes utiles :
 *   GET /paiement?retour=<url de l'appli>  → crée une session Stripe Checkout et y redirige
 *   GET /licence?session_id=cs_…          → vérifie auprès de Stripe que la session est payée, renvoie la licence signée
 * Aucune base de données : la licence est dérivée de la session Stripe (signature déterministe),
 * donc redemander la licence d'une même session renvoie toujours le même code.
 */
export interface Env {
  /** clé secrète Stripe (sk_live_… ou sk_test_…) — secret */
  STRIPE_SECRET_KEY: string;
  /** identifiant du prix Stripe (price_…) du produit « Laurier Premium » à 19,99 € */
  STRIPE_PRICE_ID: string;
  /** clé privée Ed25519 en hexadécimal (64 caractères) — secret, ne jamais la publier */
  LICENCE_CLE_PRIVEE: string;
  /** origines autorisées, séparées par des virgules (ex. https://yankamkevin.github.io) */
  ORIGINES: string;
}

export const PRODUIT = 'laurier-premium';
const STRIPE = 'https://api.stripe.com/v1';

type Fetch = typeof fetch;

function json(corps: unknown, statut: number, origine: string | null): Response {
  const entetes: Record<string, string> = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  if (origine) { entetes['access-control-allow-origin'] = origine; entetes.vary = 'Origin'; }
  return new Response(JSON.stringify(corps), { status: statut, headers: entetes });
}

export function originesAutorisees(env: Env): string[] {
  return env.ORIGINES.split(',').map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean);
}

/** L'adresse de retour doit être https (ou localhost) et appartenir à une origine autorisée. */
export function retourValide(retour: string | null, env: Env): URL | null {
  if (!retour) return null;
  let u: URL;
  try { u = new URL(retour); } catch { return null; }
  const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
  if (u.protocol !== 'https:' && !(local && u.protocol === 'http:')) return null;
  if (!originesAutorisees(env).includes(u.origin)) return null;
  u.search = '';
  u.hash = '';
  return u;
}

function formulaire(champs: Record<string, string>): string {
  return new URLSearchParams(champs).toString();
}

async function stripe(env: Env, f: Fetch, chemin: string, init: RequestInit = {}): Promise<Response> {
  return f(`${STRIPE}${chemin}`, {
    ...init,
    headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'content-type': 'application/x-www-form-urlencoded', 'stripe-version': '2024-06-20' },
  });
}

async function creerPaiement(url: URL, env: Env, f: Fetch): Promise<Response> {
  const retour = retourValide(url.searchParams.get('retour'), env);
  if (!retour) return json({ erreur: 'Adresse de retour non autorisée.' }, 400, null);
  const base = retour.toString();
  const rep = await stripe(env, f, '/checkout/sessions', {
    method: 'POST',
    body: formulaire({
      mode: 'payment',
      'line_items[0][price]': env.STRIPE_PRICE_ID,
      'line_items[0][quantity]': '1',
      success_url: `${base}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}#/premium`,
      locale: 'fr',
      allow_promotion_codes: 'true',
      'metadata[produit]': PRODUIT,
      // La description figure sur le reçu envoyé par e-mail par Stripe : elle sert de confirmation sur support
      // durable de l'accord et de la renonciation au droit de rétractation (art. L221-28, 13° et L221-13).
      'payment_intent_data[description]': 'Laurier Premium (accès numérique immédiat). Vous avez demandé l’accès immédiat et renoncé au droit de rétractation (art. L221-28, 13° du Code de la consommation).',
      'custom_text[submit][message]': 'Accès immédiat : en payant, vous renoncez au droit de rétractation pour ce contenu numérique (art. L221-28 du Code de la consommation).',
    }),
  });
  const session = (await rep.json().catch(() => ({}))) as { url?: string };
  if (!rep.ok || !session.url) return json({ erreur: 'Paiement momentanément indisponible.' }, 502, null);
  return new Response(null, { status: 303, headers: { location: session.url, 'cache-control': 'no-store' } });
}

interface SessionStripe { id: string; created: number; status: string; payment_status: string; metadata?: Record<string, string> }

async function delivrerLicence(url: URL, env: Env, f: Fetch, origine: string | null): Promise<Response> {
  const id = url.searchParams.get('session_id') ?? '';
  if (!/^cs_[A-Za-z0-9_]{10,200}$/.test(id)) return json({ erreur: 'Session invalide.' }, 400, origine);
  const rep = await stripe(env, f, `/checkout/sessions/${encodeURIComponent(id)}`);
  if (rep.status === 404) return json({ erreur: 'Paiement introuvable.' }, 404, origine);
  if (!rep.ok) return json({ erreur: 'Vérification du paiement impossible pour le moment.' }, 502, origine);
  const s = (await rep.json()) as SessionStripe;
  if (s.metadata?.produit !== PRODUIT) return json({ erreur: 'Ce paiement ne concerne pas Laurier Premium.' }, 403, origine);
  if (s.status !== 'complete' || s.payment_status !== 'paid') return json({ erreur: 'Paiement non confirmé.' }, 402, origine);
  const licence = await emettreJeton({ p: 'premium', i: s.id, d: s.created * 1000 }, env.LICENCE_CLE_PRIVEE);
  return json({ licence }, 200, origine);
}

export async function traiter(req: Request, env: Env, f: Fetch = fetch): Promise<Response> {
  const url = new URL(req.url);
  const origineDemandee = req.headers.get('origin');
  const origine = origineDemandee && originesAutorisees(env).includes(origineDemandee) ? origineDemandee : null;
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: origine ? { 'access-control-allow-origin': origine, 'access-control-allow-methods': 'GET', 'access-control-max-age': '86400', vary: 'Origin' } : {} });
  }
  if (req.method !== 'GET') return json({ erreur: 'Méthode non autorisée.' }, 405, origine);
  try {
    switch (url.pathname) {
      case '/paiement': return await creerPaiement(url, env, f);
      case '/licence': return await delivrerLicence(url, env, f, origine);
      case '/sante': return json({ ok: true }, 200, origine);
      default: return json({ erreur: 'Introuvable.' }, 404, origine);
    }
  } catch {
    return json({ erreur: 'Erreur interne.' }, 500, origine);
  }
}

export default { fetch: (req: Request, env: Env) => traiter(req, env) };
