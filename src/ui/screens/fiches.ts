import { h, svg } from '../dom';
import { ICONES } from '../icones';
import { aller, type Route } from '../routeur';
import type { Etat } from '../etat';
import { FICHES } from '../../data/fiches';
import { THEMES, theme } from '../../core/themes';
import type { ThemeId } from '../../core/types';

/** Rend « **gras** » sans innerHTML. */
export function texteRiche(t: string): (string | HTMLElement)[] {
  return t.split(/\*\*(.+?)\*\*/g).map((morceau, i) => (i % 2 ? h('strong', null, morceau) : morceau));
}

export function ecranFiches(_etat: Etat, route: Route): HTMLElement {
  const id = route.segments[1] as ThemeId | undefined;
  const t = THEMES.find((x) => x.id === id);
  if (!t) {
    return h('main', { class: 'ecran', id: 'ecran-fiches' },
      h('header', { class: 'pile', style: 'gap:4px' }, h('p', { class: 'surtitre' }, 'Fiches'), h('h1', null, 'L’essentiel à retenir'),
        h('p', { class: 'sous' }, 'Les repères du programme officiel, thème par thème, en quelques lignes.')),
      h('div', { class: 'pile' }, THEMES.map((x) =>
        h('a', { class: 'carte cliquable theme-carte', href: `#/fiches/${x.id}`, style: 'text-decoration:none;color:inherit' },
          h('span', { class: 'glyphe' }, x.glyphe),
          h('span', null, h('b', null, x.libelle), h('br'), h('span', { class: 'petit' }, x.notions.filter((n) => n.id !== 'situation').map((n) => n.libelle).join(' · ')))))));
  }
  const fiches = FICHES.filter((f) => f.theme === t.id);
  return h('main', { class: 'ecran', id: 'ecran-fiche' },
    h('header', { class: 'quiz-tete' },
      h('a', { class: 'icone-btn', href: '#/fiches', 'aria-label': 'Toutes les fiches' }, svg(ICONES.retour)),
      h('div', { class: 'pile', style: 'gap:0' }, h('p', { class: 'surtitre' }, `Thème ${theme(t.id).glyphe}`), h('h1', { style: 'font-size:1.6rem' }, t.libelle))),
    fiches.map((f) => h('article', { class: 'carte fiche' },
      h('h3', null, f.titre),
      h('ul', null, f.points.map((p) => h('li', null, texteRiche(p)))),
      h('button', { class: 'btn btn-secondaire', style: 'margin-top:14px;min-height:42px', onclick: () => aller(`serie?mode=theme&theme=${f.theme}&notion=${f.notion}`) }, svg(ICONES.entrainer), 'S’entraîner sur ce point'))),
    t.notions.some((n) => n.id === 'situation')
      ? h('div', { class: 'carte pile', style: 'gap:8px' }, h('b', null, '6 mises en situation à l’examen'),
        h('p', { class: 'petit' }, 'Ce thème comporte 6 questions de mise en situation, non publiées par le ministère. Entraînez-vous sur nos scènes de la vie quotidienne.'),
        h('button', { class: 'btn btn-primaire', onclick: () => aller(`serie?mode=theme&theme=${t.id}&notion=situation`) }, 'Mises en situation'))
      : null);
}
