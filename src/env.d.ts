declare const __VERSION__: string;

interface ImportMetaEnv {
  /** Clé publique Ed25519 (64 caractères hexadécimaux) qui vérifie les licences. Vide = vente désactivée, tout est gratuit. */
  readonly VITE_LICENCE_CLE_PUBLIQUE?: string;
  /** URL du serveur de licence (Cloudflare Worker), sans barre finale. */
  readonly VITE_API_VENTE?: string;
  /** Prix affiché sur le web (le prix des stores vient des stores). */
  readonly VITE_PRIX?: string;
  /** Clés publiques RevenueCat (achat intégré dans les applis mobiles). */
  readonly VITE_REVENUECAT_IOS?: string;
  readonly VITE_REVENUECAT_ANDROID?: string;
  /** Adresse publique du site (sans barre finale). */
  readonly VITE_SITE?: string;
  /** Adresse e-mail du support. */
  readonly VITE_CONTACT?: string;
}
