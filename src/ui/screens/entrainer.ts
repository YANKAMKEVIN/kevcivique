import { h, jauge, pourcentage, svg } from '../dom';
import { ICONES } from '../icones';
import { aller } from '../routeur';
import type { Etat } from '../etat';
import { maitriseParNotion } from '../../core/progression';
import { THEMES } from '../../core/themes';

export function ecranEntrainer(etat: Etat): HTMLElement {
  const notions = maitriseParNotion(etat.banque, etat.sauvegarde.cartes, etat.niveau);
  const modes = h('div', { class: 'grille' },
    mode(ICONES.eclair, 'Série rapide', '10 questions de tous les thèmes', 'rapide'),
    mode(ICONES.bulle, 'Mises en situation', 'Scènes de la vie quotidienne', 'situations'),
    mode(ICONES.boucle, 'Révisions', 'Répétition espacée', 'revision'),
    mode(ICONES.cible, 'Mes erreurs', 'Ce qui n’est pas encore acquis', 'erreurs'));

  const parTheme = THEMES.map((t) =>
    h('section', { class: 'carte pile', 'aria-labelledby': `t-${t.id}` },
      h('div', { class: 'rangee', style: 'flex-wrap:nowrap;gap:12px' },
        h('span', { class: 'glyphe' }, t.glyphe),
        h('div', { class: 'pile', style: 'gap:2px;flex:1' }, h('h3', { id: `t-${t.id}` }, t.libelle),
          h('span', { class: 'petit' }, `${t.notions.reduce((a, n) => a + n.nbExamen, 0)} questions sur 40 à l’examen`)),
        h('button', { class: 'btn btn-secondaire', style: 'min-height:42px;padding:0 16px', onclick: () => aller(`serie?mode=theme&theme=${t.id}`) }, 'Tout')),
      h('div', { class: 'pile', style: 'gap:8px' },
        t.notions.map((n) => {
          const m = notions.find((x) => x.theme === t.id && x.notion === n.id);
          return h('button', {
            class: 'carte cliquable', style: 'padding:12px 14px;box-shadow:none',
            onclick: () => aller(`serie?mode=theme&theme=${t.id}&notion=${n.id}`),
          },
          h('span', { class: 'rangee', style: 'justify-content:space-between;flex-wrap:nowrap' },
            h('span', null, n.libelle, ' ', h('span', { class: 'petit' }, `· ${n.nbExamen} à l’examen`)),
            h('span', { class: 'petit' }, m ? pourcentage(m.maitrise) : '')),
          h('span', { style: 'display:block;margin-top:8px' }, jauge(m?.maitrise ?? 0, n.libelle)));
        }))));

  return h('main', { class: 'ecran', id: 'ecran-entrainer' },
    h('header', { class: 'pile', style: 'gap:4px' }, h('p', { class: 'surtitre' }, 'S’entraîner'), h('h1', null, 'Choisissez votre séance')),
    modes,
    h('h2', null, 'Par thème et par notion'),
    parTheme);
}

function mode(icone: string, titre: string, texte: string, id: string): HTMLElement {
  return h('button', { class: 'carte cliquable pile', style: 'gap:6px', 'data-mode': id, onclick: () => aller(`serie?mode=${id}`) },
    h('span', { class: 'tuile-icone', style: 'color:var(--laurier)' }, svg(icone)), h('b', null, titre), h('span', { class: 'petit' }, texte));
}
