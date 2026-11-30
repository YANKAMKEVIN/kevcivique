import '@fontsource/fraunces/latin-600.css';
import '@fontsource/fraunces/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './ui/styles.css';
import { chargerBanque } from './data/banque';
import { demarrerApp } from './ui/app';
import { Etat } from './ui/etat';
import { memoireStockage, type Stockage } from './core/sauvegarde';
import { CONFIG, venteActive } from './achat/config';
import { creerBoutique, estNatif } from './achat';

function stockageNavigateur(): Stockage {
  try {
    const t = '__laurier_test__';
    localStorage.setItem(t, '1');
    localStorage.removeItem(t);
    return localStorage;
  } catch {
    return memoireStockage(); // navigation privée stricte : l'app fonctionne, sans persistance
  }
}

const vente = venteActive(CONFIG) ? { clePublique: CONFIG.clePublique, boutique: creerBoutique() } : { clePublique: '', boutique: null };
const etat = new Etat(chargerBanque(), stockageNavigateur(), () => Date.now(), vente);
demarrerApp(etat, document.getElementById('app')!);
void etat.verifierLicence();

// Hors ligne sur le web (PWA). Inutile dans les applis mobiles, qui embarquent déjà tous les fichiers.
if ('serviceWorker' in navigator && import.meta.env.PROD && !estNatif()) {
  window.addEventListener('load', () => void navigator.serviceWorker.register(new URL('../sw.js', location.href), { scope: '../' }).catch(() => undefined));
}

// Accès de test (parcours e2e) : lecture seule de l'état.
(window as unknown as { __laurier: Etat }).__laurier = etat;
