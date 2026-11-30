import { h, jauge, pourcentage, svg } from '../dom';
import { EMBLEME, ICONES } from '../icones';
import { anneau } from '../components/anneau';
import { aller } from '../routeur';
import { serieJours, type Etat } from '../etat';
import { maitriseParNotion, maitriseParTheme, nbDues, probabiliteReussite } from '../../core/progression';
import { bandeauGratuit } from '../components/offre';
import { NIVEAUX_LIBELLES, SEUIL_REUSSITE, THEMES, theme } from '../../core/themes';

function joursAvant(dateIso: string | null, maintenant: number): number | null {
  if (!dateIso) return null;
  const cible = new Date(`${dateIso}T09:00:00`).getTime();
  return Math.ceil((cible - maintenant) / 86_400_000);
}

export function enteteMarque(etat: Etat): HTMLElement {
  return h('header', { class: 'entete' },
    h('a', { class: 'marque', href: '#/accueil', 'aria-label': 'Laurier, accueil' }, svg(EMBLEME), 'Laurier'),
    h('a', { class: 'pastille verte', href: '#/profil', title: 'Changer de titre' }, NIVEAUX_LIBELLES[etat.niveau].court));
}

export function ecranAccueil(etat: Etat): HTMLElement {
  const t = etat.maintenant();
  const s = etat.sauvegarde;
  const notions = maitriseParNotion(etat.banque, s.cartes, etat.niveau);
  const themes = maitriseParTheme(notions);
  const { scoreAttendu, pReussite } = probabiliteReussite(notions);
  const dues = nbDues(etat.banque, s.cartes, etat.niveau, t);
  const erreurs = etat.banque.filtrer({ niveau: etat.niveau }).filter((q) => s.cartes[q.id] && !s.cartes[q.id]!.derniereJuste).length;
  const vues = Object.keys(s.cartes).length;
  const serie = serieJours(s.joursActifs, t);
  const jours = joursAvant(s.dateExamen, t);
  const dernier = s.historique[s.historique.length - 1];

  const pret = vues >= 25;
  const centre = h('div', null, h('b', null, pret ? String(Math.round(scoreAttendu)) : '—'), h('span', { class: 'petit' }, pret ? '/ 40 estimé' : 'à évaluer'));
  const heros = h('section', { class: 'carte heros', 'aria-labelledby': 'titre-pret' },
    h('div', { class: 'rangee', style: 'gap:18px;flex-wrap:nowrap' },
      anneau(pret ? pReussite : 0, centre, 'var(--or)'),
      h('div', { class: 'pile', style: 'gap:6px' },
        h('p', { class: 'surtitre' }, 'Votre niveau'),
        h('h2', { id: 'titre-pret' }, pret
          ? pReussite >= 0.8 ? 'Vous avez le niveau de l’examen.' : pReussite >= 0.4 ? 'Vous y êtes presque.' : 'Continuez, ça progresse.'
          : 'Faites quelques séries pour estimer votre niveau.'),
        h('p', { class: 'sous' }, pret
          ? `Chance estimée d’obtenir ${SEUIL_REUSSITE}/40 ou plus : ${pourcentage(pReussite)}.`
          : `${vues} question${vues > 1 ? 's' : ''} travaillée${vues > 1 ? 's' : ''} sur 25 nécessaires.`))),
    h('div', { class: 'heros-actions' },
      h('button', { class: 'btn btn-or', id: 'cta-examen', onclick: () => aller('examen') }, svg(ICONES.examen), s.enCours ? 'Reprendre l’examen blanc' : 'Examen blanc'),
      h('button', { class: 'btn btn-secondaire', id: 'cta-serie', onclick: () => aller('serie?mode=rapide') }, svg(ICONES.eclair), 'Série de 10')));

  const raccourcis = h('div', { class: 'grille trio' },
    tuile(ICONES.boucle, 'Révisions', dues ? `${dues} question${dues > 1 ? 's' : ''} à revoir` : 'Rien à réviser', dues > 0, () => aller('serie?mode=revision')),
    tuile(ICONES.cible, 'Mes erreurs', erreurs ? `${erreurs} à retravailler` : 'Aucune en attente', erreurs > 0, () => aller('serie?mode=erreurs')),
    tuile(ICONES.bulle, 'Situations', '12 questions à l’examen', true, () => aller('serie?mode=situations')));

  const stats = h('div', { class: 'rangee', style: 'gap:8px' },
    serie > 0 ? h('span', { class: 'pastille or' }, svg(ICONES.flamme), `${serie} jour${serie > 1 ? 's' : ''} d’affilée`) : null,
    jours !== null && jours >= 0 ? h('span', { class: 'pastille' }, svg(ICONES.calendrier), jours === 0 ? 'Examen aujourd’hui' : `Examen dans ${jours} j`) : null,
    dernier ? h('span', { class: `pastille ${dernier.score >= SEUIL_REUSSITE ? 'verte' : 'rouge'}` }, `Dernier examen : ${dernier.score}/40`) : null);

  const listeThemes = h('section', { class: 'pile', 'aria-labelledby': 'titre-themes' },
    h('div', { class: 'rangee', style: 'justify-content:space-between' }, h('h2', { id: 'titre-themes' }, 'Les 5 thèmes'), h('a', { href: '#/entrainer', class: 'petit' }, 'Tout voir')),
    themes.map((m) => {
      const info = theme(m.theme);
      const nb = THEMES.find((x) => x.id === m.theme)!.notions.reduce((a, n) => a + n.nbExamen, 0);
      return h('button', { class: 'carte cliquable theme-carte', 'data-theme': m.theme, onclick: () => aller(`serie?mode=theme&theme=${m.theme}`) },
        h('span', { class: 'glyphe' }, info.glyphe),
        h('span', { class: 'pile', style: 'gap:6px' },
          h('span', { class: 'rangee', style: 'justify-content:space-between;flex-wrap:nowrap' }, h('b', null, info.libelle), h('span', { class: 'petit nowrap' }, pourcentage(m.maitrise))),
          jauge(m.maitrise, `Maîtrise ${info.libelle}`),
          h('span', { class: 'petit' }, `${nb} questions à l’examen · ${m.vues}/${m.total} vues`)));
    }));

  return h('main', { class: 'ecran', id: 'ecran-accueil' }, enteteMarque(etat), stats.childElementCount ? stats : null, heros, bandeauGratuit(etat), raccourcis, listeThemes);
}

function tuile(icone: string, titre: string, texte: string, actif: boolean, action: () => void): HTMLElement {
  return h('button', { class: 'carte cliquable pile', style: 'gap:6px', disabled: actif ? null : true, onclick: action },
    h('span', { class: 'tuile-icone', style: `color:${actif ? 'var(--laurier)' : 'var(--encre-3)'}` }, svg(icone)),
    h('b', null, titre),
    h('span', { class: 'petit' }, texte));
}
