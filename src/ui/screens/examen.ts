import { confirmer, h, svg, vider } from '../dom';
import { ICONES } from '../icones';
import { enteteQuestion, listeChoix, toucheVersChoix, typo } from '../components/carteQuestion';
import { aller } from '../routeur';
import type { Etat } from '../etat';
import { reposer } from '../../core/banque';
import { construireExamen, corriger, type PlanExamen } from '../../core/examen';
import { creerRng, graineAleatoire } from '../../core/rng';
import { repondre as repondreCarte } from '../../core/srs';
import { NB_DETAILS_CONSERVES, type ExamenEnCours } from '../../core/sauvegarde';
import { DUREE_EXAMEN_MS, NB_QUESTIONS_EXAMEN, NIVEAUX_LIBELLES, SEUIL_REUSSITE, THEMES } from '../../core/themes';
import type { ReponseDonnee } from '../../core/types';
import { carteLimite } from '../components/offre';

export function formaterDuree(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Reconstitue le plan d'un examen en cours ; null si la banque a changé entre-temps. */
export function planDepuisEnCours(etat: Etat, e: ExamenEnCours): PlanExamen | null {
  const questions = e.questions.map((q) => reposer(etat.banque, q.id, q.ordre));
  if (questions.some((q) => q === undefined) || questions.length !== NB_QUESTIONS_EXAMEN) return null;
  return { niveau: e.niveau, questions: questions as NonNullable<(typeof questions)[number]>[] };
}

export function ecranExamen(etat: Etat): HTMLElement {
  const enCours = etat.sauvegarde.enCours;
  const plan = enCours ? planDepuisEnCours(etat, enCours) : null;
  if (enCours && plan) return passation(etat, plan, enCours);
  if (enCours && !plan) etat.modifier((s) => { s.enCours = null; });
  return introduction(etat);
}

function introduction(etat: Etat): HTMLElement {
  const regles: [string, string][] = [
    ['40 questions', '28 questions de connaissance et 12 mises en situation, réparties par thème comme à l’examen officiel.'],
    ['45 minutes', 'Le chronomètre tourne. Vous pouvez revenir sur une question et en marquer pour plus tard.'],
    [`${SEUIL_REUSSITE} bonnes réponses`, 'Le seuil de réussite est de 80 %. Une absence de réponse compte comme une erreur.'],
    ['Correction à la fin', 'Comme le jour J : aucune correction pendant l’épreuve, un bilan détaillé à la fin.'],
  ];
  return h('main', { class: 'ecran', id: 'ecran-examen-intro' },
    h('header', { class: 'pile', style: 'gap:4px' }, h('p', { class: 'surtitre' }, `Examen blanc · ${NIVEAUX_LIBELLES[etat.niveau].long}`), h('h1', null, 'Les conditions du jour J')),
    h('div', { class: 'pile' }, regles.map(([t, d]) => h('div', { class: 'carte', style: 'display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:start' },
      h('span', { class: 'glyphe', style: 'width:40px;height:40px' }, svg(ICONES.coche)), h('div', null, h('b', null, t), h('p', { class: 'petit' }, d))))),
    h('div', { class: 'carte pile', style: 'gap:6px' }, h('b', null, 'Répartition des 40 questions'),
      THEMES.map((t) => h('div', { class: 'rangee', style: 'justify-content:space-between' }, h('span', { class: 'petit' }, t.libelle), h('b', null, String(t.notions.reduce((a, n) => a + n.nbExamen, 0)))))),
    etat.acces().examensRestants > 0
      ? h('button', { class: 'btn btn-primaire btn-large', id: 'demarrer-examen', onclick: () => demarrer(etat) }, svg(ICONES.examen), 'Commencer l’examen')
      : carteLimite('examen'),
    h('p', { class: 'petit', style: 'text-align:center' }, 'Source : arrêté du 10 octobre 2025, article 3.'));
}

function demarrer(etat: Etat): void {
  if (etat.acces().examensRestants <= 0) return aller('premium');
  const plan = construireExamen(etat.banque, etat.niveau, creerRng(graineAleatoire()));
  etat.modifier((s) => {
    s.enCours = {
      niveau: plan.niveau,
      debut: etat.maintenant(),
      questions: plan.questions.map((q) => ({ id: q.question.id, ordre: [...q.ordre] })),
      reponses: plan.questions.map(() => null),
      marquees: [],
      index: 0,
    };
  });
  aller('examen');
}

function passation(etat: Etat, plan: PlanExamen, depart: ExamenEnCours): HTMLElement {
  const racine = h('main', { class: 'ecran', id: 'ecran-examen' });
  const reponses = [...depart.reponses];
  const marquees = new Set(depart.marquees);
  let index = Math.min(depart.index, plan.questions.length - 1);
  let termine = false;
  const chrono = h('span', { class: 'chrono', role: 'timer', 'aria-label': 'Temps restant' });
  const restant = () => DUREE_EXAMEN_MS - (etat.maintenant() - depart.debut);

  const persister = () => etat.modifier((s) => {
    if (s.enCours) s.enCours = { ...s.enCours, reponses: [...reponses], marquees: [...marquees], index };
  });

  const tic = () => {
    if (!racine.isConnected && racine.dataset.monte) return void clearInterval(minuteur);
    const r = restant();
    chrono.textContent = formaterDuree(r);
    chrono.classList.toggle('alerte', r < 5 * 60_000);
    if (r <= 0 && !termine) terminer();
  };
  const minuteur = window.setInterval(tic, 1000);

  function choisir(i: number): void {
    reponses[index] = i;
    persister();
    dessiner();
  }

  function aller_(i: number): void {
    index = Math.max(0, Math.min(plan.questions.length - 1, i));
    persister();
    dessiner();
  }

  async function demanderFin(): Promise<void> {
    const vides = reponses.filter((r) => r === null).length;
    const ok = await confirmer('Terminer l’examen ?', vides ? `Il reste ${vides} question${vides > 1 ? 's' : ''} sans réponse : elles compteront comme fausses.` : 'Vous avez répondu à toutes les questions.', 'Terminer', 'Continuer');
    if (ok) terminer();
  }

  function terminer(): void {
    if (termine) return;
    termine = true;
    clearInterval(minuteur);
    document.removeEventListener('keydown', clavier);
    const t = etat.maintenant();
    const donnees: ReponseDonnee[] = plan.questions.map((qp, i) => ({ questionId: qp.question.id, choixAffiche: reponses[i] ?? null, juste: reponses[i] === qp.bonneAffichee, dureeMs: 0 }));
    const c = corriger(plan, donnees);
    etat.modifier((s) => {
      plan.questions.forEach((qp, i) => { s.cartes[qp.question.id] = repondreCarte(s.cartes[qp.question.id], donnees[i]!.juste, t); });
      s.historique.push({
        date: t, niveau: plan.niveau, score: c.score, total: c.total,
        dureeMs: Math.min(DUREE_EXAMEN_MS, t - depart.debut),
        parTheme: c.parTheme.map((v) => ({ theme: v.theme, justes: v.justes, total: v.total })),
        erreurs: c.erreurs,
        detail: { questions: depart.questions, reponses: [...reponses] },
      });
      const sansDetail = s.historique.length - NB_DETAILS_CONSERVES;
      s.historique = s.historique.map((e, i) => (i < sansDetail && e.detail ? { ...e, detail: undefined } : e));
      s.enCours = null;
    });
    aller(`resultat/${etat.sauvegarde.historique.length - 1}`);
  }

  function clavier(e: KeyboardEvent): void {
    if (!racine.isConnected) return document.removeEventListener('keydown', clavier);
    const i = toucheVersChoix(e);
    if (i !== null) choisir(i);
    else if (e.key === 'ArrowRight') aller_(index + 1);
    else if (e.key === 'ArrowLeft') aller_(index - 1);
  }
  document.addEventListener('keydown', clavier);

  function dessiner(): void {
    const qp = plan.questions[index]!;
    const nbRep = reponses.filter((r) => r !== null).length;
    vider(racine);
    racine.dataset.monte = '1';
    racine.append(
      h('header', { class: 'quiz-tete' },
        h('button', { class: 'icone-btn', 'aria-label': 'Mettre en pause et quitter', onclick: () => aller('accueil') }, svg(ICONES.fermer)),
        h('div', { class: 'pile', style: 'gap:0;flex:1' }, h('b', null, `Question ${index + 1} / ${plan.questions.length}`), h('span', { class: 'petit' }, `${nbRep} répondue${nbRep > 1 ? 's' : ''}`)),
        chrono),
      h('article', { class: 'pile', style: 'gap:16px' },
        enteteQuestion(qp),
        h('h2', { class: 'enonce', id: 'enonce' }, typo(qp.question.enonce)),
        listeChoix({ qp, choisi: reponses[index] ?? null, corrige: false, onChoisir: choisir })),
      h('div', { class: 'rangee', style: 'justify-content:space-between' },
        h('button', { class: 'btn btn-fantome', disabled: index === 0 ? true : null, onclick: () => aller_(index - 1) }, svg(ICONES.retour), 'Précédente'),
        h('button', {
          class: `btn btn-fantome`, 'aria-pressed': String(marquees.has(index)), id: 'marquer',
          onclick: () => { if (marquees.has(index)) marquees.delete(index); else marquees.add(index); persister(); dessiner(); },
        }, svg(ICONES.drapeau), marquees.has(index) ? 'Marquée' : 'Marquer')),
      h('details', { class: 'carte' }, h('summary', { style: 'cursor:pointer;font-weight:600' }, 'Vue d’ensemble'),
        h('div', { class: 'cases', style: 'margin-top:12px' }, plan.questions.map((_, i) =>
          h('button', { class: [reponses[i] !== null ? 'repondue' : '', i === index ? 'courante' : '', marquees.has(i) ? 'marquee' : ''].join(' '), 'aria-label': `Question ${i + 1}`, onclick: () => aller_(i) }, String(i + 1))))),
      h('div', { class: 'collant-bas pile' },
        index < plan.questions.length - 1
          ? h('button', { class: 'btn btn-primaire btn-large', id: 'suivante', onclick: () => aller_(index + 1) }, 'Suivante', svg(ICONES.fleche))
          : null,
        h('button', { class: `btn ${index === plan.questions.length - 1 ? 'btn-primaire' : 'btn-secondaire'} btn-large`, id: 'terminer', onclick: () => void demanderFin() }, 'Terminer l’examen')));
    tic();
    window.scrollTo({ top: 0 });
  }

  dessiner();
  return racine;
}
