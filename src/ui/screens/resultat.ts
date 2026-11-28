import { h, jauge, svg } from '../dom';
import { EMBLEME, ICONES } from '../icones';
import { enteteQuestion, listeChoix, typo, verdict } from '../components/carteQuestion';
import { aller, type Route } from '../routeur';
import { sonVictoire } from '../sons';
import type { Etat } from '../etat';
import { reposer } from '../../core/banque';
import { SEUIL_REUSSITE, theme } from '../../core/themes';
import { formaterDuree } from './examen';

export function ecranResultat(etat: Etat, route: Route): HTMLElement {
  const i = Number(route.segments[1]);
  const exam = etat.sauvegarde.historique[i];
  if (!exam) {
    return h('main', { class: 'ecran' }, h('div', { class: 'carte vide pile' }, h('h2', null, 'Résultat introuvable'),
      h('button', { class: 'btn btn-primaire', onclick: () => aller('accueil') }, 'Retour à l’accueil')));
  }
  const reussi = exam.score >= SEUIL_REUSSITE;
  const ecart = exam.score - SEUIL_REUSSITE;
  if (reussi && route.params.get('fete') !== 'non') queueMicrotask(() => sonVictoire(etat.sauvegarde.reglages.sons));

  const entete = h('section', { class: `carte ${reussi ? 'heros' : ''} pile`, id: 'resultat-examen', style: 'align-items:center;text-align:center;gap:10px' },
    reussi ? svg(EMBLEME, 'sceau') : null,
    h('p', { class: 'surtitre' }, reussi ? 'Examen blanc réussi' : 'Examen blanc non validé'),
    h('p', { class: 'score-geant' }, String(exam.score), h('small', null, ' / 40')),
    h('p', { class: 'sous' }, reussi
      ? ecart === 0 ? 'Réussi, de justesse : visez une marge de 3 ou 4 points avant le jour J.' : `${ecart} point${ecart > 1 ? 's' : ''} au-dessus du seuil de 32. Excellent.`
      : `Il manque ${-ecart} point${ecart < -1 ? 's' : ''} pour atteindre 32/40. Les erreurs ci-dessous sont ajoutées à vos révisions.`),
    h('p', { class: 'petit' }, `Durée : ${formaterDuree(exam.dureeMs)} · ${new Date(exam.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`));

  const parTheme = h('section', { class: 'carte pile' }, h('h2', null, 'Par thème'),
    exam.parTheme.map((t) => h('div', { class: 'barre-theme' },
      h('span', null, theme(t.theme).libelle), h('b', null, `${t.justes}/${t.total}`),
      jauge(t.total ? t.justes / t.total : 0, theme(t.theme).libelle))));

  const detail = exam.detail;
  const correction = detail
    ? h('section', { class: 'pile', id: 'correction' }, h('h2', null, 'Correction détaillée'),
      h('div', { class: 'carte' }, h('div', { class: 'cases' }, detail.questions.map((q, k) => {
        const qp = reposer(etat.banque, q.id, q.ordre);
        const juste = qp ? detail.reponses[k] === qp.bonneAffichee : false;
        return h('a', { class: `${juste ? 'juste' : 'faux'}`, href: `#q-${k}`, style: 'display:grid;place-items:center;aspect-ratio:1;border-radius:8px;font-size:.78rem;font-weight:650;text-decoration:none', 'aria-label': `Question ${k + 1} : ${juste ? 'juste' : 'fausse'}` }, String(k + 1));
      }))),
      detail.questions.map((q, k) => {
        const qp = reposer(etat.banque, q.id, q.ordre);
        if (!qp) return null;
        const rep = detail.reponses[k] ?? null;
        const juste = rep === qp.bonneAffichee;
        return h('details', { class: 'carte', id: `q-${k}`, open: juste ? null : true },
          h('summary', { style: 'cursor:pointer;list-style:none' },
            h('span', { class: 'rangee', style: 'flex-wrap:nowrap;align-items:flex-start' },
              h('span', { class: `pastille ${juste ? 'verte' : 'rouge'}` }, String(k + 1)),
              h('b', null, typo(qp.question.enonce)))),
          h('div', { class: 'pile', style: 'margin-top:12px' }, enteteQuestion(qp), listeChoix({ qp, choisi: rep, corrige: true }), verdict(qp, rep === null ? null : juste)));
      }))
    : null;

  return h('main', { class: 'ecran', id: 'ecran-resultat' },
    entete,
    h('div', { class: 'grille' },
      h('button', { class: 'btn btn-primaire', onclick: () => aller('examen') }, svg(ICONES.boucle), 'Nouvel examen blanc'),
      exam.erreurs.length ? h('button', { class: 'btn btn-secondaire', onclick: () => aller('serie?mode=erreurs') }, svg(ICONES.cible), 'Retravailler mes erreurs') : null),
    parTheme,
    correction);
}
