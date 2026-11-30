/** Configuration de la vente, lue au build (variables VITE_*, voir docs/VENTE.md). */
export interface ConfigVente {
  readonly clePublique: string;
  readonly api: string;
  readonly prix: string;
  readonly revenueCat: { readonly ios: string; readonly android: string };
}

export const PRIX_PAR_DEFAUT = '19,99 €';

export function lireConfig(env: ImportMetaEnv): ConfigVente {
  const cle = (env.VITE_LICENCE_CLE_PUBLIQUE ?? '').trim().toLowerCase();
  return {
    clePublique: /^[0-9a-f]{64}$/.test(cle) ? cle : '',
    api: (env.VITE_API_VENTE ?? '').trim().replace(/\/+$/, ''),
    prix: (env.VITE_PRIX ?? '').trim() || PRIX_PAR_DEFAUT,
    revenueCat: { ios: (env.VITE_REVENUECAT_IOS ?? '').trim(), android: (env.VITE_REVENUECAT_ANDROID ?? '').trim() },
  };
}

/** La vente est active dès qu'une clé publique valide est fournie : sans elle, l'appli reste entièrement gratuite. */
export function venteActive(c: ConfigVente): boolean {
  return c.clePublique !== '';
}

export const CONFIG: ConfigVente = lireConfig(import.meta.env);
