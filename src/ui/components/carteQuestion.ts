import { h, svg } from '../dom';
import { ICONES } from '../icones';
import { libelleNotion, theme } from '../../core/themes';
import type { QuestionPosee } from '../../core/types';

const LETTRES = ['A', 'B', 'C', 'D'] as const;

/** Typographie française : espace insécable avant « ? ! : ; » et à l'intérieur des guillemets. */
export function typo(t: string): string {
  return t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
}

export interface OptionsCarte {
  readonly qp: QuestionPosee;
  /** choix affiché sélectionné */
  readonly choisi: number | null;
  /** afficher la correction (couleurs juste/faux) */
  readonly corrige: boolean;
  readonly onChoisir?: (indexAffiche: number) => void;
}

export function enteteQuestion(qp: QuestionPosee): HTMLElement {
  const q = qp.question;
  return h('div', { class: 'rangee' },
    h('span', { class: 'pastille' }, theme(q.theme).court),
    q.type === 'situation'
      ? h('span', { class: 'pastille or' }, svg(ICONES.bulle), 'Mise en situation')
      : h('span', { class: 'pastille' }, libelleNotion(q.theme, q.notion)),
    q.officielle ? h('span', { class: 'pastille verte', title: 'Énoncé de la liste officielle du ministère' }, 'Liste officielle') : null);
}

export function listeChoix(o: OptionsCarte): HTMLElement {
  const { qp, choisi, corrige } = o;
  return h('ul', { class: 'choix', role: 'list' },
    qp.ordre.map((iOrigine, i) => {
      const estBonne = i === qp.bonneAffichee;
      const classe = corrige ? (estBonne ? 'juste' : i === choisi ? 'faux' : 'estompe') : '';
      const fin = corrige && estBonne ? svg(ICONES.coche) : corrige && i === choisi ? svg(ICONES.croix) : null;
      return h('li', null,
        h('button', {
          class: classe,
          'aria-pressed': String(!corrige && i === choisi),
          disabled: corrige && !o.onChoisir ? true : null,
          'data-choix': i,
          onclick: o.onChoisir ? () => o.onChoisir?.(i) : null,
        },
        h('span', { class: 'lettre' }, LETTRES[i]),
        h('span', null, typo(qp.question.choix[iOrigine] ?? '')),
        fin ?? h('span')));
    }));
}

export function verdict(qp: QuestionPosee, juste: boolean | null): HTMLElement {
  const q = qp.question;
  const titre = juste === null ? 'Sans réponse' : juste ? 'Bonne réponse' : 'Ce n’est pas ça';
  return h('div', { class: `verdict ${juste ? 'ok' : 'ko'}`, role: 'status', 'aria-live': 'polite' },
    h('h3', null, svg(juste ? ICONES.coche : ICONES.croix), titre),
    juste ? null : h('p', { style: 'font-weight:600;margin-bottom:6px' }, typo(`Réponse : ${q.choix[q.bonne]}`)),
    h('p', null, typo(q.explication)),
    q.reference ? h('p', { class: 'ref' }, `Référence : ${q.reference}`) : null);
}

/** Raccourcis clavier A/B/C/D et 1-4 pour répondre. */
export function toucheVersChoix(e: KeyboardEvent): number | null {
  const k = e.key.toLowerCase();
  const i = ['a', 'b', 'c', 'd'].indexOf(k);
  if (i >= 0) return i;
  const n = ['1', '2', '3', '4'].indexOf(k);
  return n >= 0 ? n : null;
}
