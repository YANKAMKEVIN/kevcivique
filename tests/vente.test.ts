import { describe, expect, it, vi } from 'vitest';
import { emettreJeton, lireJeton, nettoyerJeton, verifierJeton, depuisBase64url, base64url } from '../src/core/licence';
import { ACCES_ILLIMITE, EXAMENS_GRATUITS, QUOTA_QUESTIONS_JOUR, calculerAcces, compterQuestion, tailleSerieAutorisee } from '../src/core/acces';
import { lireConfig, venteActive } from '../src/achat/config';
import { recupererLicence, urlPaiement, urlRetour, boutiqueWeb } from '../src/achat/web';
import { boutiqueStore, type ApiAchats } from '../src/achat/store';
import { sauvegardeNeuve, decoder } from '../src/core/sauvegarde';
import { CLE_PRIVEE_TEST, CLE_PUBLIQUE_TEST } from './cles-test';

const T = new Date('2026-11-30T10:00:00').getTime();
const charge = { p: 'premium' as const, i: 'cs_test_abcdefghijkl', d: T };

describe('licence signée', () => {
  it('un jeton émis est vérifié avec la clé publique', async () => {
    const j = await emettreJeton(charge, CLE_PRIVEE_TEST);
    expect(j.startsWith('LAURIER-1.')).toBe(true);
    expect(await verifierJeton(j, CLE_PUBLIQUE_TEST)).toEqual(charge);
  });

  it('la signature est déterministe : redemander la licence d’une session donne le même code', async () => {
    expect(await emettreJeton(charge, CLE_PRIVEE_TEST)).toBe(await emettreJeton(charge, CLE_PRIVEE_TEST));
  });

  it('refuse un jeton modifié, tronqué, d’une autre clé ou mal formé', async () => {
    const j = await emettreJeton(charge, CLE_PRIVEE_TEST);
    const [pre, corps, sig] = j.split('.') as [string, string, string];
    const falsifie = `${pre}.${base64url(new TextEncoder().encode(JSON.stringify({ ...charge, i: 'gratuit' })))}.${sig}`;
    expect(await verifierJeton(falsifie, CLE_PUBLIQUE_TEST)).toBeNull();
    expect(await verifierJeton(j.slice(0, -4), CLE_PUBLIQUE_TEST)).toBeNull();
    expect(await verifierJeton(j, 'ab'.repeat(32))).toBeNull();
    expect(await verifierJeton(`${pre}.${corps}`, CLE_PUBLIQUE_TEST)).toBeNull();
    expect(await verifierJeton('n’importe quoi', CLE_PUBLIQUE_TEST)).toBeNull();
    expect(await verifierJeton(j, '')).toBeNull();
  });

  it('refuse d’émettre avec une clé ou une charge invalide', async () => {
    await expect(emettreJeton(charge, 'abc')).rejects.toThrow();
    await expect(emettreJeton({ ...charge, i: '' }, CLE_PRIVEE_TEST)).rejects.toThrow();
  });

  it('nettoie un code collé avec espaces ou dans un lien complet', async () => {
    const j = await emettreJeton(charge, CLE_PRIVEE_TEST);
    expect(nettoyerJeton(`  ${j.slice(0, 20)}\n${j.slice(20)}  `)).toBe(j);
    expect(nettoyerJeton(`https://exemple.fr/app/#/activer?licence=${j}`)).toBe(j);
    expect(lireJeton(j)?.i).toBe(charge.i);
  });

  it('base64url : aller-retour et rejet des caractères interdits', () => {
    const o = new Uint8Array([0, 250, 255, 62, 63]);
    expect(depuisBase64url(base64url(o))).toEqual(o);
    expect(depuisBase64url('a+b/')).toBeNull();
  });
});

describe('offre gratuite', () => {
  const jour = '2026-11-30';

  it('vente désactivée ou Premium : tout est illimité', () => {
    const s = sauvegardeNeuve(T);
    expect(calculerAcces(s, jour, false, false)).toEqual(ACCES_ILLIMITE);
    expect(calculerAcces(s, jour, true, true)).toEqual(ACCES_ILLIMITE);
  });

  it('20 questions par jour, remises à zéro le lendemain', () => {
    const s = sauvegardeNeuve(T);
    for (let i = 0; i < QUOTA_QUESTIONS_JOUR - 3; i++) compterQuestion(s, jour);
    const a = calculerAcces(s, jour, true, false);
    expect(a.questionsRestantes).toBe(3);
    expect(tailleSerieAutorisee(a, 10)).toBe(3);
    for (let i = 0; i < 5; i++) compterQuestion(s, jour);
    expect(calculerAcces(s, jour, true, false).questionsRestantes).toBe(0);
    expect(calculerAcces(s, '2026-12-01', true, false).questionsRestantes).toBe(QUOTA_QUESTIONS_JOUR);
  });

  it('un seul examen blanc gratuit, l’examen en cours compte', () => {
    const s = sauvegardeNeuve(T);
    expect(calculerAcces(s, jour, true, false).examensRestants).toBe(EXAMENS_GRATUITS);
    s.enCours = { niveau: 'csp', debut: T, questions: [], reponses: [], marquees: [], index: 0 };
    expect(calculerAcces(s, jour, true, false).examensRestants).toBe(0);
  });

  it('la migration v2 → v3 ajoute quota et licence sans rien perdre', () => {
    const v2 = { version: 2, niveau: 'cr', creeLe: 5, cartes: {}, historique: [], enCours: null, joursActifs: ['2026-11-29'], reglages: { theme: 'sombre' } };
    const s = decoder(JSON.stringify(v2), T)!;
    expect(s.version).toBe(3);
    expect(s.niveau).toBe('cr');
    expect(s.reglages.theme).toBe('sombre');
    expect(s.quota).toEqual({ jour: '', questions: 0 });
    expect(s.licence).toBeNull();
  });

  it('une licence ou un quota invalides sont écartés au chargement', () => {
    const s = { ...sauvegardeNeuve(T), quota: { jour: 'hier', questions: -4 }, licence: { source: 'web', jeton: 42 } };
    const d = decoder(JSON.stringify(s), T)!;
    expect(d.quota).toEqual({ jour: '', questions: 0 });
    expect(d.licence).toBeNull();
    const store = decoder(JSON.stringify({ ...sauvegardeNeuve(T), licence: { source: 'store', jeton: null, activeeLe: 1 } }), T)!;
    expect(store.licence?.source).toBe('store');
  });
});

describe('configuration de la vente', () => {
  it('sans clé publique valide, la vente reste désactivée', () => {
    expect(venteActive(lireConfig({} as ImportMetaEnv))).toBe(false);
    expect(venteActive(lireConfig({ VITE_LICENCE_CLE_PUBLIQUE: 'xyz' } as ImportMetaEnv))).toBe(false);
    const c = lireConfig({ VITE_LICENCE_CLE_PUBLIQUE: CLE_PUBLIQUE_TEST.toUpperCase(), VITE_API_VENTE: 'https://api.ex/' } as ImportMetaEnv);
    expect(venteActive(c)).toBe(true);
    expect(c.api).toBe('https://api.ex');
    expect(c.prix).toBe('19,99 €');
  });
});

describe('achat web (Stripe)', () => {
  const config = lireConfig({ VITE_LICENCE_CLE_PUBLIQUE: CLE_PUBLIQUE_TEST, VITE_API_VENTE: 'https://api.ex' } as ImportMetaEnv);
  const reponse = (statut: number, corps: unknown) => Promise.resolve(new Response(JSON.stringify(corps), { status: statut }));

  it('construit l’adresse de paiement avec un retour vers l’appli', () => {
    const retour = urlRetour({ origin: 'https://site.fr', pathname: '/kevcivique/app/' });
    expect(retour).toBe('https://site.fr/kevcivique/app/');
    expect(urlPaiement(config, retour)).toBe('https://api.ex/paiement?retour=https%3A%2F%2Fsite.fr%2Fkevcivique%2Fapp%2F');
  });

  it('acheter redirige vers le serveur de paiement', async () => {
    const naviguer = vi.fn();
    const b = boutiqueWeb(config, naviguer, { origin: 'https://site.fr', pathname: '/app/' });
    expect(await b.acheter()).toEqual({ statut: 'redirection' });
    expect(naviguer).toHaveBeenCalledWith('https://api.ex/paiement?retour=https%3A%2F%2Fsite.fr%2Fapp%2F');
    expect(await b.prix()).toBe('19,99 €');
  });

  it('récupère la licence d’une session payée, gère attente, refus et réseau', async () => {
    const ok = await recupererLicence(config, 'cs_test_abcdefghijkl', () => reponse(200, { licence: 'LAURIER-1.x.y' }));
    expect(ok).toEqual({ statut: 'premium', jeton: 'LAURIER-1.x.y', source: 'web' });
    expect((await recupererLicence(config, 'cs_test_abcdefghijkl', () => reponse(402, {}))).statut).toBe('erreur');
    expect(await recupererLicence(config, 'cs_test_abcdefghijkl', () => Promise.reject(new Error('hors ligne')))).toMatchObject({ statut: 'erreur', message: expect.stringContaining('réseau') });
    const f = vi.fn();
    expect((await recupererLicence(config, 'pas-une-session', f)).statut).toBe('erreur');
    expect(f).not.toHaveBeenCalled();
  });
});

describe('achat intégré (stores, RevenueCat)', () => {
  const config = lireConfig({ VITE_LICENCE_CLE_PUBLIQUE: CLE_PUBLIQUE_TEST, VITE_REVENUECAT_IOS: 'appl_test', VITE_REVENUECAT_ANDROID: 'goog_test' } as ImportMetaEnv);
  const info = (actif: boolean) => ({ customerInfo: { entitlements: { active: actif ? { premium: {} } : {} } } });
  function faux(o: Partial<ApiAchats> = {}): ApiAchats {
    return {
      configure: vi.fn(async () => undefined),
      getOfferings: async () => ({ current: { availablePackages: [{ product: { priceString: '19,99 €' } }] } }),
      purchasePackage: async () => info(true),
      restorePurchases: async () => info(false),
      getCustomerInfo: async () => info(true),
      ...o,
    };
  }

  it('configure avec la clé de la plateforme, affiche le prix du store, achète', async () => {
    const api = faux();
    const b = boutiqueStore(config, 'android', async () => api);
    expect(await b.prix()).toBe('19,99 €');
    expect(api.configure).toHaveBeenCalledWith({ apiKey: 'goog_test' });
    expect(await b.acheter()).toEqual({ statut: 'premium', jeton: null, source: 'store' });
    expect(await b.verifier!()).toBe(true);
  });

  it('annulation, restauration sans achat et store injoignable', async () => {
    const annule = boutiqueStore(config, 'ios', async () => faux({ purchasePackage: async () => { throw { code: '1', userCancelled: true }; } }));
    expect(await annule.acheter()).toEqual({ statut: 'annule' });
    expect((await annule.restaurer!()).statut).toBe('erreur');
    const panne = boutiqueStore(config, 'ios', async () => faux({ getCustomerInfo: async () => { throw new Error('réseau'); } }));
    expect(await panne.verifier!()).toBeNull();
  });

  it('sans clé RevenueCat, l’achat échoue proprement', async () => {
    const b = boutiqueStore(lireConfig({ VITE_LICENCE_CLE_PUBLIQUE: CLE_PUBLIQUE_TEST } as ImportMetaEnv), 'ios', async () => faux());
    expect((await b.acheter()).statut).toBe('erreur');
    expect(await b.prix()).toBe('19,99 €');
  });
});

describe('pages statiques et retour de paiement', async () => {
  const { gabarit } = await import('../vite.config');
  const { routeRetourPaiement } = await import('../src/ui/app');

  it('gabarit : blocs conditionnels selon la vente, valeurs échappées', () => {
    const html = '<!--si-vente-->A {{VITE_PRIX}}<!--/si-vente--><!--sinon-vente-->B<!--/sinon-vente--> {{VITE_EDITEUR_NOM}}';
    expect(gabarit(html, {})).toBe('B —');
    expect(gabarit(html, { VITE_LICENCE_CLE_PUBLIQUE: CLE_PUBLIQUE_TEST, VITE_EDITEUR_NOM: '<b>X</b>' })).toBe('A 19,99 € &lt;b&gt;X&lt;/b&gt;');
  });

  it('le retour de Stripe (?session_id=…) devient la route #/merci', () => {
    expect(routeRetourPaiement({ search: '?session_id=cs_test_abc', pathname: '/k/app/', hash: '' })).toBe('/k/app/#/merci?session_id=cs_test_abc');
    expect(routeRetourPaiement({ search: '', pathname: '/k/app/', hash: '#/accueil' })).toBeNull();
  });
});
