import { MESSAGE_RESEAU, type Boutique, type ResultatAchat } from './boutique';
import type { ConfigVente } from './config';

/** Identifiant du droit (« entitlement ») configuré dans RevenueCat. */
export const DROIT_PREMIUM = 'premium';

/** Sous-ensemble de l'API RevenueCat utilisé ici (facilite les tests et isole la dépendance). */
export interface ApiAchats {
  configure(o: { apiKey: string }): Promise<void>;
  getOfferings(): Promise<{ current: { availablePackages: { product: { priceString: string } }[] } | null }>;
  purchasePackage(o: { aPackage: never }): Promise<{ customerInfo: InfoClient }>;
  restorePurchases(): Promise<{ customerInfo: InfoClient }>;
  getCustomerInfo(): Promise<{ customerInfo: InfoClient }>;
}
interface InfoClient { entitlements: { active: Record<string, unknown> } }

const aLeDroit = (c: InfoClient) => DROIT_PREMIUM in c.entitlements.active;

function estAnnulation(e: unknown): boolean {
  const o = e as { code?: unknown; userCancelled?: unknown } | null;
  return !!o && (o.userCancelled === true || o.code === '1' || o.code === 1);
}

export function boutiqueStore(config: ConfigVente, plateforme: 'ios' | 'android', chargerApi: () => Promise<ApiAchats>): Boutique {
  let pret: Promise<ApiAchats> | null = null;
  const api = () => (pret ??= chargerApi().then(async (a) => {
    const cle = config.revenueCat[plateforme];
    if (!cle) throw new Error('Achat intégré non configuré.');
    await a.configure({ apiKey: cle });
    return a;
  }));
  const paquet = async () => (await (await api()).getOfferings()).current?.availablePackages[0] ?? null;

  const conclure = async (f: () => Promise<{ customerInfo: InfoClient }>): Promise<ResultatAchat> => {
    try {
      const { customerInfo } = await f();
      return aLeDroit(customerInfo) ? { statut: 'premium', jeton: null, source: 'store' } : { statut: 'erreur', message: 'Aucun achat Premium trouvé sur ce compte.' };
    } catch (e) {
      return estAnnulation(e) ? { statut: 'annule' } : { statut: 'erreur', message: MESSAGE_RESEAU };
    }
  };

  return {
    type: 'store',
    prix: async () => {
      try { return (await paquet())?.product.priceString ?? config.prix; } catch { return config.prix; }
    },
    acheter: () => conclure(async () => {
      const p = await paquet();
      if (!p) throw new Error('offre introuvable');
      return (await api()).purchasePackage({ aPackage: p as never });
    }),
    restaurer: () => conclure(async () => (await api()).restorePurchases()),
    verifier: async () => {
      try { return aLeDroit((await (await api()).getCustomerInfo()).customerInfo); } catch { return null; }
    },
  };
}
