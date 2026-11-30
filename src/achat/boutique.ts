/**
 * Boutique : abstraction de l'achat Premium.
 * - Web : paiement Stripe Checkout, puis licence signée renvoyée par le serveur de licence.
 * - Applis iOS / Android : achat intégré des stores (obligatoire pour un contenu numérique), via RevenueCat.
 * L'interface utilisateur ne connaît que cette interface ; les tests utilisent une boutique factice.
 */
export type ResultatAchat =
  | { readonly statut: 'redirection' }
  | { readonly statut: 'premium'; readonly jeton: string | null; readonly source: 'web' | 'store' }
  | { readonly statut: 'annule' }
  | { readonly statut: 'erreur'; readonly message: string };

export interface Boutique {
  readonly type: 'web' | 'store';
  /** prix à afficher (récupéré auprès du store sur mobile) */
  prix(): Promise<string>;
  /** lance l'achat ; sur le web, quitte la page vers Stripe */
  acheter(): Promise<ResultatAchat>;
  /** restaure un achat déjà fait (obligatoire sur les stores) ; null si non applicable */
  restaurer: (() => Promise<ResultatAchat>) | null;
  /** vérifie au lancement que l'achat store est toujours valide (remboursement…) ; null sur le web */
  verifier: (() => Promise<boolean | null>) | null;
}

export const MESSAGE_RESEAU = 'Connexion impossible. Vérifiez votre réseau puis réessayez.';
