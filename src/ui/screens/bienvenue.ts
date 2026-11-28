import { h, svg } from '../dom';
import { EMBLEME, ICONES } from '../icones';
import { aller } from '../routeur';
import type { Etat } from '../etat';
import type { Niveau } from '../../core/types';

/** Premier lancement : choisir son titre (niveau de l'examen) et, si on la connaît, la date de l'examen. */
export function ecranBienvenue(etat: Etat): HTMLElement {
  let niveau: Niveau | null = etat.sauvegarde.niveau;
  const options: { id: Niveau; titre: string; texte: string }[] = [
    { id: 'csp', titre: 'Carte de séjour pluriannuelle', texte: 'Première demande de carte de séjour pluriannuelle (CSP).' },
    { id: 'cr', titre: 'Carte de résident', texte: 'Première demande de carte de résident (CR). Questions un peu plus poussées.' },
  ];
  const valider = h('button', { class: 'btn btn-primaire btn-large', disabled: niveau === null, onclick: () => commencer() }, 'Commencer', svg(ICONES.fleche));
  const date = h('input', { type: 'date', id: 'date-examen', value: etat.sauvegarde.dateExamen ?? '' });
  const boutons = options.map((o) =>
    h('button', {
      'aria-pressed': String(niveau === o.id),
      'data-niveau': o.id,
      onclick: () => {
        niveau = o.id;
        boutons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.niveau === o.id)));
        valider.disabled = false;
      },
    },
    h('span', { class: 'glyphe' }, o.id.toUpperCase()),
    h('span', null, h('b', null, o.titre), h('br'), h('span', { class: 'petit' }, o.texte))));

  function commencer(): void {
    if (!niveau) return;
    const n = niveau;
    etat.modifier((s) => {
      s.niveau = n;
      s.dateExamen = /^\d{4}-\d{2}-\d{2}$/.test(date.value) ? date.value : null;
    });
    aller('accueil');
  }

  return h('main', { class: 'ecran', id: 'ecran-bienvenue' },
    h('div', { class: 'carte heros pile', style: 'padding:28px 22px' },
      svg(EMBLEME, 'embleme-heros'),
      h('p', { class: 'surtitre', style: 'color:var(--or)' }, 'Examen civique 2026'),
      h('h1', null, 'Réussissez votre examen civique, sereinement.'),
      h('p', { class: 'sous' }, 'Entraînement par thème, mises en situation corrigées et examens blancs de 40 questions, au format de l’arrêté du 10 octobre 2025.')),
    h('section', { class: 'pile' },
      h('h2', null, 'Quel titre demandez-vous ?'),
      h('div', { class: 'choix-titre' }, boutons)),
    h('label', { class: 'champ', for: 'date-examen' },
      h('span', null, h('b', null, 'Date de votre examen'), ' ', h('span', { class: 'petit' }, '(facultatif)')),
      date),
    valider,
    h('p', { class: 'petit', style: 'text-align:center' },
      'Application indépendante, sans lien avec le ministère de l’Intérieur. Vos données restent sur votre appareil.'));
}
