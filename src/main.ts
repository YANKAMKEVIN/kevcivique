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

const etat = new Etat(chargerBanque(), stockageNavigateur());
demarrerApp(etat, document.getElementById('app')!);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => undefined));
}

// Accès de test (parcours e2e) : lecture seule de l'état.
(window as unknown as { __laurier: Etat }).__laurier = etat;
