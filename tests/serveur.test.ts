import { describe, expect, it, vi } from 'vitest';
import { PRODUIT, retourValide, traiter, type Env } from '../serveur/src/licence-serveur';
import { verifierJeton } from '../src/core/licence';
import { CLE_PRIVEE_TEST, CLE_PUBLIQUE_TEST } from './cles-test';

const env: Env = {
  STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_PRICE_ID: 'price_123', LICENCE_CLE_PRIVEE: CLE_PRIVEE_TEST,
  ORIGINES: 'https://yankamkevin.github.io, http://localhost:4173',
};
const APP = 'https://yankamkevin.github.io/kevcivique/app/';
const req = (chemin: string, init: RequestInit = {}) => new Request(`https://licence.ex${chemin}`, init);
const rep = (statut: number, corps: unknown) => Promise.resolve(new Response(JSON.stringify(corps), { status: statut }));
const session = (o: Record<string, unknown> = {}) => ({ id: 'cs_test_abcdefghijkl', created: 1_795_000_000, status: 'complete', payment_status: 'paid', metadata: { produit: PRODUIT }, ...o });

describe('serveur de licence', () => {
  it('n’accepte que des adresses de retour https d’une origine autorisée', () => {
    expect(retourValide(`${APP}?x=1#/accueil`, env)?.toString()).toBe(APP);
    expect(retourValide('https://pirate.ex/app/', env)).toBeNull();
    expect(retourValide('http://yankamkevin.github.io/app/', env)).toBeNull();
    expect(retourValide('javascript:alert(1)', env)).toBeNull();
    expect(retourValide('http://localhost:4173/app/', env)?.origin).toBe('http://localhost:4173');
  });

  it('/paiement crée une session Stripe à 19,99 € et redirige (303)', async () => {
    const f = vi.fn((url: string | URL | Request, init?: RequestInit) => {
      void url; void init;
      return rep(200, { url: 'https://checkout.stripe.com/c/pay/cs_test' });
    });
    const r = await traiter(req(`/paiement?retour=${encodeURIComponent(APP)}`), env, f as unknown as typeof fetch);
    expect(r.status).toBe(303);
    expect(r.headers.get('location')).toBe('https://checkout.stripe.com/c/pay/cs_test');
    const [url, init] = f.mock.calls[0]!;
    expect(String(url)).toBe('https://api.stripe.com/v1/checkout/sessions');
    const corps = new URLSearchParams(String(init!.body));
    expect(corps.get('line_items[0][price]')).toBe('price_123');
    expect(corps.get('mode')).toBe('payment');
    expect(corps.get('success_url')).toBe(`${APP}?session_id={CHECKOUT_SESSION_ID}`);
    expect(corps.get('metadata[produit]')).toBe(PRODUIT);
    expect((init!.headers as Record<string, string>).authorization).toBe('Bearer sk_test_x');
  });

  it('/paiement refuse un retour non autorisé sans appeler Stripe', async () => {
    const f = vi.fn();
    const r = await traiter(req('/paiement?retour=https%3A%2F%2Fpirate.ex%2F'), env, f);
    expect(r.status).toBe(400);
    expect(f).not.toHaveBeenCalled();
  });

  it('/licence signe une licence valide pour une session payée, avec CORS', async () => {
    const r = await traiter(req('/licence?session_id=cs_test_abcdefghijkl', { headers: { origin: 'https://yankamkevin.github.io' } }), env, () => rep(200, session()));
    expect(r.status).toBe(200);
    expect(r.headers.get('access-control-allow-origin')).toBe('https://yankamkevin.github.io');
    const { licence } = (await r.json()) as { licence: string };
    expect(await verifierJeton(licence, CLE_PUBLIQUE_TEST)).toMatchObject({ p: 'premium', i: 'cs_test_abcdefghijkl' });
  });

  it('/licence refuse : non payé (402), autre produit (403), inconnu (404), id invalide (400)', async () => {
    const appel = (s: unknown, statut = 200) => traiter(req('/licence?session_id=cs_test_abcdefghijkl'), env, () => rep(statut, s));
    expect((await appel(session({ payment_status: 'unpaid', status: 'open' }))).status).toBe(402);
    expect((await appel(session({ metadata: { produit: 'autre' } }))).status).toBe(403);
    expect((await appel({ error: {} }, 404)).status).toBe(404);
    expect((await traiter(req('/licence?session_id=../../secret'), env, vi.fn())).status).toBe(400);
  });

  it('ne renvoie pas d’en-tête CORS à une origine inconnue ; 404, 405 et panne Stripe', async () => {
    const r = await traiter(req('/sante', { headers: { origin: 'https://pirate.ex' } }), env);
    expect(r.headers.get('access-control-allow-origin')).toBeNull();
    expect((await traiter(req('/rien'), env)).status).toBe(404);
    expect((await traiter(req('/licence', { method: 'POST' }), env)).status).toBe(405);
    expect((await traiter(req('/licence?session_id=cs_test_abcdefghijkl'), env, () => Promise.reject(new Error('panne')))).status).toBe(500);
    expect((await traiter(req(`/paiement?retour=${encodeURIComponent(APP)}`), env, () => rep(500, {}))).status).toBe(502);
  });
});
