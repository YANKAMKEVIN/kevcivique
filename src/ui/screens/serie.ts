import { h, jauge, svg, vider } from '../dom';
import { ICONES } from '../icones';
import { enteteQuestion, listeChoix, toucheVersChoix, typo, verdict } from '../components/carteQuestion';
import { aller, type Route } from '../routeur';
import { sonFaux, sonJuste, sonVictoire } from '../sons';
import type { Etat } from '../etat';
import { composerSerie, TAILLE_SERIE, type ModeEntrainement } from '../../core/entrainement';
import { QUOTA_QUESTIONS_JOUR, tailleSerieAutorisee } from '../../core/acces';
import { carteLimite } from '../components/offre';
import { creerRng, graineAleatoire } from '../../core/rng';
import { theme, libelleNotion, THEMES } from '../../core/themes';
import type { NotionId, QuestionPosee, ThemeId } from '../../core/types';

export function modeDepuisRoute(r: Route): ModeEntrainement {
  const m = r.params.get('mode');
  const t = r.params.get('theme') as ThemeId | null;
  if (m === 'theme' && t && THEMES.some((x) => x.id === t)) {
    const n = r.params.get('notion') as NotionId | null;
    return n && theme(t).notions.some((x) => x.id === n) ? { type: 'theme', theme: t, notion: n } : { type: 'theme', theme: t };
  }
  if (m === 'situations' || m === 'erreurs' || m === 'revision') return { type: m };
  return { type: 'rapide' };
}

export function titreMode(m: ModeEntrainement): string {
  switch (m.type) {
    case 'theme': return m.notion ? libelleNotion(m.theme, m.notion) : theme(m.theme).libelle;
    case 'situations': return 'Mises en situation';
    case 'erreurs': return 'Mes erreurs';
    case 'revision': return 'Révisions du jour';
    case 'rapide': return 'Série rapide';
  }
}

export function ecranSerie(etat: Etat, route: Route): HTMLElement {
  const mode = modeDepuisRoute(route);
  const graine = Number(route.params.get('graine')) || graineAleatoire();
  const racine = h('main', { class: 'ecran', id: 'ecran-serie' });
  const taille = tailleSerieAutorisee(etat.acces(), TAILLE_SERIE);
  if (taille === 0) {
    racine.append(barreHaut(titreMode(mode), 0, 0, 0), carteLimite('questions'));
    return racine;
  }
  const questions = composerSerie(etat.banque, etat.niveau, mode, etat.sauvegarde.cartes, etat.maintenant(), creerRng(graine), taille);
  const resultats: { qp: QuestionPosee; juste: boolean }[] = [];
  let index = 0;
  let choisi: number | null = null;
  let corrige = false;
  const sons = () => etat.sauvegarde.reglages.sons;

  if (questions.length === 0) {
    racine.append(barreHaut(titreMode(mode), 0, 0, 0), h('div', { class: 'carte vide pile' }, svg(ICONES.coche),
      h('h2', null, mode.type === 'erreurs' ? 'Aucune erreur à retravailler' : 'Rien à réviser pour l’instant'),
      h('p', { class: 'sous' }, 'Revenez plus tard ou lancez une série rapide.'),
      h('button', { class: 'btn btn-primaire', onclick: () => aller('serie?mode=rapide') }, 'Série rapide')));
    return racine;
  }

  function repondre(i: number): void {
    if (corrige) return;
    const qp = questions[index]!;
    choisi = i;
    corrige = true;
    const juste = i === qp.bonneAffichee;
    resultats.push({ qp, juste });
    etat.noterReponse(qp.question.id, juste);
    (juste ? sonJuste : sonFaux)(sons());
    dessiner();
  }

  function suivant(): void {
    index++;
    choisi = null;
    corrige = false;
    if (index >= questions.length) bilan();
    else dessiner();
  }

  function clavier(e: KeyboardEvent): void {
    if (!racine.isConnected) return document.removeEventListener('keydown', clavier);
    if (index >= questions.length) return;
    const i = toucheVersChoix(e);
    if (i !== null && !corrige) repondre(i);
    else if (corrige && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); suivant(); }
  }
  document.addEventListener('keydown', clavier);

  function dessiner(): void {
    const qp = questions[index]!;
    vider(racine);
    racine.append(
      barreHaut(titreMode(mode), index + 1, questions.length, (index + (corrige ? 1 : 0)) / questions.length),
      h('article', { class: 'pile', style: 'gap:16px', 'aria-labelledby': 'enonce' },
        enteteQuestion(qp),
        h('h2', { class: 'enonce', id: 'enonce' }, typo(qp.question.enonce)),
        listeChoix({ qp, choisi, corrige, onChoisir: corrige ? undefined : repondre }),
        corrige ? verdict(qp, choisi === qp.bonneAffichee) : null),
      corrige ? h('div', { class: 'collant-bas' },
        h('button', { class: 'btn btn-primaire btn-large', id: 'suivant', onclick: suivant }, index + 1 >= questions.length ? 'Voir le bilan' : 'Question suivante', svg(ICONES.fleche))) : '');
    if (corrige) (racine.querySelector('#suivant') as HTMLButtonElement | null)?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  function bilan(): void {
    const acces = etat.acces();
    const justes = resultats.filter((r) => r.juste).length;
    const rates = resultats.filter((r) => !r.juste);
    if (justes === resultats.length) sonVictoire(sons());
    vider(racine);
    racine.append(
      barreHaut(titreMode(mode), questions.length, questions.length, 1),
      h('section', { class: 'carte pile', id: 'bilan-serie', style: 'text-align:center;align-items:center' },
        h('p', { class: 'surtitre' }, 'Bilan de la série'),
        h('p', { class: 'score-geant' }, String(justes), h('small', null, ` / ${resultats.length}`)),
        h('p', { class: 'sous' }, justes === resultats.length ? 'Sans faute. Bravo !' : justes / resultats.length >= 0.8 ? 'Très bien, au niveau de l’examen.' : 'Les erreurs reviendront dans vos révisions : c’est comme ça qu’on progresse.')),
      rates.length ? h('section', { class: 'pile' }, h('h2', null, 'À retenir'),
        rates.map((r) => h('div', { class: 'carte pile', style: 'gap:8px' },
          h('b', null, r.qp.question.enonce),
          h('p', { style: 'color:var(--laurier-fonce);font-weight:600' }, `✓ ${r.qp.question.choix[r.qp.question.bonne]}`),
          h('p', { class: 'petit' }, r.qp.question.explication)))) : '',
      acces.premium ? '' : h('p', { class: 'carte petit', id: 'reste-gratuit', style: 'text-align:center' },
        acces.questionsRestantes > 0
          ? `Offre gratuite : encore ${acces.questionsRestantes} question${acces.questionsRestantes > 1 ? 's' : ''} sur ${QUOTA_QUESTIONS_JOUR} aujourd’hui. `
          : `Vous avez utilisé vos ${QUOTA_QUESTIONS_JOUR} questions gratuites du jour. `,
        h('a', { href: '#/premium' }, 'Passer en illimité')),
      h('div', { class: 'pile' },
        h('button', { class: 'btn btn-primaire btn-large', id: 'encore', onclick: () => aller(`${route.segments.join('/')}?${nouveauxParams(route)}`) }, 'Nouvelle série'),
        h('button', { class: 'btn btn-secondaire btn-large', onclick: () => aller('accueil') }, 'Retour à l’accueil')));
  }

  dessiner();
  return racine;
}

function nouveauxParams(r: Route): string {
  const p = new URLSearchParams(r.params);
  p.set('graine', String(graineAleatoire()));
  return p.toString();
}

function barreHaut(titre: string, numero: number, total: number, avancement: number): HTMLElement {
  return h('header', { class: 'pile', style: 'gap:10px' },
    h('div', { class: 'quiz-tete' },
      h('button', { class: 'icone-btn', 'aria-label': 'Quitter la série', onclick: () => history.length > 1 ? history.back() : aller('accueil') }, svg(ICONES.fermer)),
      total ? jauge(avancement, 'Progression de la série') : h('span'),
      total ? h('span', { class: 'petit', style: 'font-variant-numeric:tabular-nums' }, `${numero}/${total}`) : null),
    h('p', { class: 'surtitre' }, titre));
}
