/** Adresse publique du site (page de vente, CGV, confidentialité). Utilisée aussi par les applis mobiles. */
export const SITE = (import.meta.env.VITE_SITE ?? 'https://yankamkevin.github.io/kevcivique').replace(/\/+$/, '');

/** Adresse de contact du support, affichée dans l'appli et sur le site. */
export const CONTACT = import.meta.env.VITE_CONTACT ?? '';
