import { confirmer, h, svg, toast } from '../dom';
import { ICONES } from '../icones';
import { aller } from '../routeur';
import type { Etat } from '../etat';
import { exporter, importer, sauvegardeNeuve, type Reglages } from '../../core/sauvegarde';
import { NIVEAUX_LIBELLES, SEUIL_REUSSITE } from '../../core/themes';
import type { Niveau } from '../../core/types';

function segment<T extends string>(libelle: string, options: readonly [T, string][], valeur: T, onChange: (v: T) => void): HTMLElement {
  const boutons = options.map(([v, l]) => h('button', {
    'aria-pressed': String(v === valeur), 'data-valeur': v,
    onclick: () => { boutons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.valeur === v))); onChange(v); },
  }, l));
  return h('div', { class: 'pile', style: 'gap:6px' }, h('span', { class: 'petit', style: 'font-weight:600' }, libelle), h('div', { class: 'segment', role: 'group', 'aria-label': libelle }, boutons));
}

export function ecranProfil(etat: Etat): HTMLElement {
  const s = etat.sauvegarde;
  const regler = <K extends keyof Reglages>(k: K, v: Reglages[K]) => etat.modifier((x) => { x.reglages[k] = v; });
  const date = h('input', { type: 'date', id: 'profil-date', value: s.dateExamen ?? '', onchange: (e: Event) => {
    const v = (e.target as HTMLInputElement).value;
    etat.modifier((x) => { x.dateExamen = /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null; });
  } });

  const fichier = h('input', { type: 'file', accept: 'application/json,.json', class: 'sr', id: 'import-fichier', onchange: async (e: Event) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    const nouvelle = importer(await f.text(), etat.maintenant());
    if (!nouvelle) return toast('Fichier non reconnu : rien n’a été modifié.');
    if (await confirmer('Remplacer votre progression ?', 'La progression de ce fichier remplacera celle de cet appareil.', 'Remplacer')) {
      etat.remplacer(nouvelle);
      toast('Progression importée.');
    }
  } });

  const historique = s.historique.slice().reverse().slice(0, 12);
  const indexReel = (k: number) => s.historique.length - 1 - k;

  return h('main', { class: 'ecran', id: 'ecran-profil' },
    h('header', { class: 'pile', style: 'gap:4px' }, h('p', { class: 'surtitre' }, 'Profil'), h('h1', null, 'Mon examen')),
    h('section', { class: 'carte pile' },
      segment<Niveau>('Titre demandé', [['csp', NIVEAUX_LIBELLES.csp.long], ['cr', NIVEAUX_LIBELLES.cr.long]], etat.niveau, (v) => etat.modifier((x) => { x.niveau = v; })),
      h('label', { class: 'champ', for: 'profil-date' }, h('span', { class: 'petit', style: 'font-weight:600' }, 'Date de l’examen'), date)),
    etat.venteActive ? h('a', { class: 'carte cliquable rangee', id: 'lien-premium', href: '#/premium', style: 'justify-content:space-between;text-decoration:none;color:inherit' },
      h('span', { class: 'pile', style: 'gap:2px' }, h('b', null, 'Laurier Premium'), h('span', { class: 'petit' }, etat.premium ? 'Actif sur cet appareil' : 'Offre gratuite · passer en illimité')),
      h('span', { class: `pastille ${etat.premium ? 'verte' : 'or'}` }, etat.premium ? 'Actif' : 'Découvrir')) : null,
    h('section', { class: 'carte pile' }, h('h2', null, 'Historique des examens blancs'),
      historique.length
        ? historique.map((e, k) => h('a', { href: `#/resultat/${indexReel(k)}?fete=non`, class: 'rangee', style: 'justify-content:space-between;text-decoration:none;color:inherit;padding:8px 0;border-bottom:1px solid var(--trait)' },
          h('span', null, new Date(e.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }), ' ', h('span', { class: 'petit' }, NIVEAUX_LIBELLES[e.niveau].court)),
          h('span', { class: `pastille ${e.score >= SEUIL_REUSSITE ? 'verte' : 'rouge'}` }, `${e.score}/40`)))
        : h('p', { class: 'petit' }, 'Aucun examen blanc pour l’instant.')),
    h('section', { class: 'carte pile' }, h('h2', null, 'Affichage'),
      segment('Thème', [['auto', 'Auto'], ['clair', 'Clair'], ['sombre', 'Sombre']], s.reglages.theme, (v) => regler('theme', v)),
      segment('Taille du texte', [['normal', 'Normale'], ['grand', 'Grande']], s.reglages.texte, (v) => regler('texte', v)),
      segment('Sons et vibrations', [['oui', 'Activés'], ['non', 'Coupés']], s.reglages.sons ? 'oui' : 'non', (v) => regler('sons', v === 'oui')),
      segment('Animations', [['oui', 'Activées'], ['non', 'Réduites']], s.reglages.animations ? 'oui' : 'non', (v) => regler('animations', v === 'oui'))),
    h('section', { class: 'carte pile' }, h('h2', null, 'Mes données'),
      h('p', { class: 'petit' }, 'Votre progression est enregistrée uniquement sur cet appareil. Exportez-la pour la transférer sur un autre téléphone.'),
      h('div', { class: 'grille' },
        h('button', { class: 'btn btn-secondaire', id: 'exporter', onclick: () => telecharger(exporter(etat.sauvegarde)) }, svg(ICONES.telecharger), 'Exporter'),
        h('label', { class: 'btn btn-secondaire', for: 'import-fichier', tabindex: 0 }, svg(ICONES.envoyer), 'Importer', fichier)),
      h('button', { class: 'btn btn-fantome', style: 'color:var(--corail)', onclick: async () => {
        if (await confirmer('Tout effacer ?', 'Votre progression et vos examens blancs seront supprimés de cet appareil.', 'Tout effacer')) {
          etat.remplacer(sauvegardeNeuve(etat.maintenant()));
          aller('bienvenue');
        }
      } }, 'Réinitialiser ma progression')),
    h('section', { class: 'carte pile', id: 'sources' }, h('h2', null, 'Sources et mentions'),
      h('p', { class: 'petit' }, 'Laurier est une application indépendante. Elle n’est ni éditée, ni validée par le ministère de l’Intérieur, la CCI Paris Île-de-France ou France Éducation international.'),
      h('ul', { class: 'petit', style: 'margin:0;padding-left:1.1em;display:flex;flex-direction:column;gap:4px' },
        h('li', null, 'Format et programme : arrêté du 10 octobre 2025 relatif au programme, aux épreuves et aux modalités d’organisation de l’examen civique (Légifrance).'),
        h('li', null, 'Questions de connaissance : listes officielles CSP et CR publiées sur formation-civique.interieur.gouv.fr (énoncés repris tels quels ; propositions, réponses et explications rédigées par Laurier).'),
        h('li', null, 'Mises en situation : rédigées par Laurier, le ministère ne les publie pas.')),
      h('p', { class: 'petit' }, 'Une erreur ? Les réponses sont relues, mais signalez-nous tout doute : la loi évolue.'),
      h('p', { class: 'petit' }, `Version ${__VERSION__}`)));
}

function telecharger(contenu: string): void {
  const url = URL.createObjectURL(new Blob([contenu], { type: 'application/json' }));
  const a = h('a', { href: url, download: `laurier-progression-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Fichier de progression téléchargé.');
}
