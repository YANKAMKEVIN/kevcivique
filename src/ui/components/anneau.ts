import { h } from '../dom';

/** Anneau de progression SVG (valeur 0..1). */
export function anneau(valeur: number, centre: HTMLElement, couleur = 'var(--laurier)'): HTMLElement {
  const r = 54;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, valeur));
  const div = h('div', { class: 'anneau' });
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 120 120');
  s.setAttribute('aria-hidden', 'true');
  const fond = document.createElementNS(ns, 'circle');
  Object.entries({ cx: '60', cy: '60', r: String(r), fill: 'none', stroke: 'rgba(127,127,127,.18)', 'stroke-width': '10' }).forEach(([k, x]) => fond.setAttribute(k, x));
  const arc = document.createElementNS(ns, 'circle');
  Object.entries({ cx: '60', cy: '60', r: String(r), fill: 'none', stroke: couleur, 'stroke-width': '10', 'stroke-linecap': 'round', 'stroke-dasharray': `${c * v} ${c}` }).forEach(([k, x]) => arc.setAttribute(k, x));
  s.append(fond, arc);
  div.append(s, h('div', { class: 'valeur' }, centre));
  return div;
}
