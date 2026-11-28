import { h, svg, toast, vider } from './dom';
import { ICONES } from './icones';
import { aller, lireRoute, type Route } from './routeur';
import type { Etat } from './etat';
import { ecranAccueil } from './screens/accueil';
import { ecranBienvenue } from './screens/bienvenue';
import { ecranEntrainer } from './screens/entrainer';
import { ecranExamen } from './screens/examen';
import { ecranFiches } from './screens/fiches';
import { ecranProfil } from './screens/profil';
import { ecranResultat } from './screens/resultat';
import { ecranSerie } from './screens/serie';

type Ecran = (etat: Etat, route: Route) => HTMLElement;

const ECRANS: Record<string, Ecran> = {
  bienvenue: ecranBienvenue,
  accueil: ecranAccueil,
  entrainer: ecranEntrainer,
  serie: ecranSerie,
  examen: ecranExamen,
  resultat: ecranResultat,
  fiches: ecranFiches,
  profil: ecranProfil,
};

const ONGLETS: { chemin: string; libelle: string; icone: string; actifs: string[] }[] = [
  { chemin: 'accueil', libelle: 'Accueil', icone: ICONES.accueil, actifs: ['accueil'] },
  { chemin: 'entrainer', libelle: 'S’entraîner', icone: ICONES.entrainer, actifs: ['entrainer', 'serie'] },
  { chemin: 'examen', libelle: 'Examen', icone: ICONES.examen, actifs: ['examen', 'resultat'] },
  { chemin: 'fiches', libelle: 'Fiches', icone: ICONES.fiches, actifs: ['fiches'] },
  { chemin: 'profil', libelle: 'Profil', icone: ICONES.profil, actifs: ['profil'] },
];

/** Applique les réglages d'affichage sur <html>. */
export function appliquerReglages(etat: Etat): void {
  const r = etat.sauvegarde.reglages;
  const racine = document.documentElement;
  // En mode auto, on laisse un éventuel thème imposé par l'hôte (data-theme="dark" | "light").
  if (r.theme === 'auto') { if (racine.dataset.theme === 'clair' || racine.dataset.theme === 'sombre') racine.removeAttribute('data-theme'); }
  else racine.dataset.theme = r.theme;
  racine.dataset.texte = r.texte;
  racine.dataset.animations = r.animations ? 'oui' : 'non';
}

export function demarrerApp(etat: Etat, conteneur: HTMLElement): void {
  const nav = h('nav', { class: 'nav', 'aria-label': 'Navigation principale' },
    h('ul', null, ONGLETS.map((o) => h('li', null, h('a', { href: `#/${o.chemin}`, 'data-onglet': o.chemin }, svg(o.icone), o.libelle)))));
  document.body.appendChild(nav);

  function rendre(): void {
    const route = lireRoute();
    if (!etat.sauvegarde.niveau && route.chemin !== 'bienvenue') return aller('bienvenue');
    const ecran = ECRANS[route.chemin] ?? ecranAccueil;
    const enExamen = route.chemin === 'examen' && etat.sauvegarde.enCours !== null;
    document.body.classList.toggle('mode-examen', enExamen || route.chemin === 'serie' || route.chemin === 'bienvenue');
    nav.querySelectorAll('a').forEach((a) => {
      const o = ONGLETS.find((x) => x.chemin === a.dataset.onglet);
      if (o?.actifs.includes(route.chemin)) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    vider(conteneur);
    conteneur.appendChild(ecran(etat, route));
    const titre = conteneur.querySelector('h1, h2');
    document.title = titre ? `${titre.textContent} · Laurier` : 'Laurier';
  }

  window.addEventListener('hashchange', rendre);
  let reglagesPrecedents = JSON.stringify(etat.sauvegarde.reglages);
  etat.abonner(() => {
    const r = JSON.stringify(etat.sauvegarde.reglages);
    if (r !== reglagesPrecedents) { reglagesPrecedents = r; appliquerReglages(etat); }
  });
  appliquerReglages(etat);
  if (etat.recuperee) setTimeout(() => toast('Votre sauvegarde était abîmée : la dernière copie valide a été restaurée.', 5000), 400);
  rendre();
}
