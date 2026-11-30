import { h, svg } from '../dom';
import { ICONES } from '../icones';
import { aller } from '../routeur';
import { EXAMENS_GRATUITS, QUOTA_QUESTIONS_JOUR } from '../../core/acces';
import type { Etat } from '../etat';

/** Carte affichée quand l'offre gratuite est épuisée. Ton factuel : on dit ce qui reste gratuit. */
export function carteLimite(raison: 'questions' | 'examen'): HTMLElement {
  const [titre, texte] = raison === 'questions'
    ? ['Vos 20 questions du jour sont faites', `L’offre gratuite donne ${QUOTA_QUESTIONS_JOUR} questions d’entraînement par jour. Revenez demain, ou passez à Premium pour vous entraîner sans limite.`]
    : ['Votre examen blanc gratuit est passé', `L’offre gratuite comprend ${EXAMENS_GRATUITS} examen blanc complet. Premium débloque des examens blancs illimités, chaque fois avec de nouvelles questions.`];
  return h('section', { class: 'carte pile offre-limite', id: `limite-${raison}`, style: 'text-align:center;align-items:center' },
    h('span', { class: 'glyphe', style: 'color:var(--or)' }, svg(ICONES.etoile)),
    h('h2', null, titre),
    h('p', { class: 'sous' }, texte),
    h('button', { class: 'btn btn-or btn-large', id: 'voir-premium', onclick: () => aller('premium') }, 'Découvrir Premium'),
    h('a', { href: '#/fiches', class: 'petit' }, 'Les fiches « L’essentiel » restent gratuites'));
}

/** Bandeau discret de l'accueil pour les utilisateurs de l'offre gratuite. */
export function bandeauGratuit(etat: Etat): HTMLElement | null {
  const a = etat.acces();
  if (a.premium) return null;
  return h('a', { class: 'carte bandeau-premium', href: '#/premium', id: 'bandeau-premium' },
    h('span', { class: 'tuile-icone', style: 'color:var(--or)' }, svg(ICONES.etoile)),
    h('span', { class: 'pile', style: 'gap:2px' },
      h('b', null, 'Offre gratuite'),
      h('span', { class: 'petit' }, `${a.questionsRestantes}/${QUOTA_QUESTIONS_JOUR} questions aujourd’hui · ${a.examensRestants ? '1 examen blanc offert' : 'examen blanc offert utilisé'}`)),
    h('span', { class: 'pastille or nowrap' }, 'Premium'));
}
