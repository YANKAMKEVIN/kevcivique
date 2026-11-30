/** Icônes au trait (24×24), dessinées pour Laurier. */
const base = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

export const ICONES = {
  accueil: base('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>'),
  entrainer: base('<path d="M4 19.5V6a2 2 0 0 1 2-2h12v13H6a2 2 0 0 0-2 2.5Z"/><path d="M8 8h6M8 11h4"/>'),
  examen: base('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/>'),
  fiches: base('<path d="M5 4h10l4 4v12H5z"/><path d="M15 4v4h4M8 12h8M8 16h6"/>'),
  profil: base('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
  etoile: base('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
  cadenas: base('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  copier: base('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>'),
  retour: base('<path d="m15 5-7 7 7 7"/>'),
  fermer: base('<path d="M6 6l12 12M18 6 6 18"/>'),
  coche: base('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  croix: base('<path d="M7 7l10 10M17 7 7 17"/>'),
  drapeau: base('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
  eclair: base('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
  boucle: base('<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v4h-4"/>'),
  cible: base('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6" fill="currentColor"/>'),
  bulle: base('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
  flamme: base('<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.5 2 1.5 3 2.5 3-1-3 .5-6 .5-8.5Z"/>'),
  calendrier: base('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  livre: base('<path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5Z"/><path d="M12 6v14.5"/>'),
  fleche: base('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  telecharger: base('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
  envoyer: base('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>'),
  info: base('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
} as const;

/** Emblème Laurier : couronne de laurier (généré par scripts/generer-embleme.py). */
export { default as EMBLEME } from '../assets/embleme.svg?raw';
