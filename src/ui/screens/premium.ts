import { h, svg, toast } from '../dom';
import { ICONES } from '../icones';
import { aller } from '../routeur';
import type { Etat } from '../etat';
import type { ResultatAchat } from '../../achat/boutique';
import { EXAMENS_GRATUITS, QUOTA_QUESTIONS_JOUR } from '../../core/acces';
import { nettoyerJeton } from '../../core/licence';
import { SITE } from '../liens';

const LIGNES: [string, string, string][] = [
  ['Questions d’entraînement', `${QUOTA_QUESTIONS_JOUR} par jour`, 'Illimitées'],
  ['Examens blancs de 40 questions', String(EXAMENS_GRATUITS), 'Illimités'],
  ['Mises en situation corrigées', 'Dans le quota', 'Toutes'],
  ['Révisions et « Mes erreurs »', 'Dans le quota', 'Illimitées'],
  ['Fiches « L’essentiel »', 'Toutes', 'Toutes'],
];

/** Traite le résultat d'un achat ou d'une restauration. */
export async function appliquerResultat(etat: Etat, r: ResultatAchat): Promise<void> {
  switch (r.statut) {
    case 'redirection':
    case 'annule':
      return;
    case 'erreur':
      return toast(r.message, 4500);
    case 'premium':
      if (r.jeton) {
        if (!(await etat.activerJeton(r.jeton, 'web'))) return toast('Licence reçue mais invalide. Contactez le support.', 5000);
      } else {
        etat.enregistrerLicence({ jeton: null, source: 'store', activeeLe: etat.maintenant() });
      }
      toast('Premium activé. Bonne préparation !');
      aller('premium');
  }
}

function tableau(): HTMLElement {
  return h('table', { class: 'comparatif' },
    h('thead', null, h('tr', null, h('th', { scope: 'col' }, h('span', { class: 'sr' }, 'Fonction')), h('th', { scope: 'col' }, 'Gratuit'), h('th', { scope: 'col' }, 'Premium'))),
    h('tbody', null, LIGNES.map(([f, g, p]) => h('tr', null, h('th', { scope: 'row' }, f), h('td', null, g), h('td', null, h('b', null, p))))));
}

function blocDejaPremium(etat: Etat): HTMLElement {
  const l = etat.sauvegarde.licence;
  return h('section', { class: 'carte pile', id: 'deja-premium', style: 'text-align:center;align-items:center' },
    h('span', { class: 'glyphe', style: 'color:var(--or)' }, svg(ICONES.etoile)),
    h('h2', null, 'Vous êtes Premium'),
    h('p', { class: 'sous' }, 'Entraînement et examens blancs illimités. Merci de votre confiance !'),
    l?.jeton ? h('button', { class: 'btn btn-secondaire', onclick: () => void copier(l.jeton!) }, svg(ICONES.copier), 'Copier mon code d’accès') : null,
    l?.jeton ? h('p', { class: 'petit' }, 'Ce code réactive Premium sur un autre appareil. Gardez-le précieusement.') : null,
    h('button', { class: 'btn btn-primaire', onclick: () => aller('accueil') }, 'Continuer'));
}

export async function copier(texte: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(texte);
    toast('Code copié.');
  } catch {
    toast('Copie impossible : sélectionnez le code à la main.');
  }
}

function blocAchat(etat: Etat): HTMLElement {
  const boutique = etat.vente.boutique!;
  const web = boutique.type === 'web';
  const prix = h('span', { id: 'prix' }, '…');
  void boutique.prix().then((p) => { prix.textContent = p; });
  const consentement = h('input', { type: 'checkbox', id: 'consentement' });
  const acheter = h('button', { class: 'btn btn-or btn-large', id: 'acheter', disabled: web ? true : null, onclick: async () => {
    acheter.setAttribute('aria-busy', 'true');
    await appliquerResultat(etat, await boutique.acheter());
    acheter.removeAttribute('aria-busy');
  } }, svg(ICONES.cadenas), 'Débloquer Premium');
  consentement.addEventListener('change', () => { acheter.toggleAttribute('disabled', !consentement.checked); });

  return h('section', { class: 'carte pile carte-prix', id: 'offre' },
    h('p', { class: 'surtitre' }, 'Paiement unique'),
    h('p', { class: 'prix-geant' }, prix),
    h('p', { class: 'sous' }, 'Sans abonnement, sans renouvellement. Les mises à jour des questions sont incluses.'),
    web ? h('label', { class: 'consentement', for: 'consentement' }, consentement,
      h('span', { class: 'petit' }, 'Je demande l’accès immédiat à Premium et je reconnais perdre mon droit de rétractation dès son activation (article L221-28 du Code de la consommation). J’accepte les ',
        h('a', { href: `${SITE}/cgv.html`, target: '_blank', rel: 'noopener' }, 'conditions générales de vente'), '.')) : null,
    acheter,
    boutique.restaurer ? h('button', { class: 'btn btn-fantome', id: 'restaurer', onclick: async () => appliquerResultat(etat, await boutique.restaurer!()) }, 'Restaurer un achat') : null,
    h('p', { class: 'petit', style: 'text-align:center' }, web ? 'Paiement sécurisé par Stripe (carte bancaire, Apple Pay, Google Pay).' : 'Paiement géré par votre store.'));
}

function blocCode(etat: Etat): HTMLElement {
  const champ = h('textarea', { id: 'code-licence', rows: 3, placeholder: 'LAURIER-1.…', spellcheck: 'false', autocapitalize: 'off', 'aria-label': 'Code d’accès Premium' });
  return h('details', { class: 'carte pile', id: 'bloc-code' },
    h('summary', null, h('b', null, 'J’ai déjà un code d’accès')),
    h('p', { class: 'petit' }, 'Collez le code reçu après votre achat (ou le lien complet).'),
    champ,
    h('button', { class: 'btn btn-secondaire', id: 'activer-code', onclick: async () => {
      const ok = await etat.activerJeton(nettoyerJeton(champ.value), 'code');
      if (ok) { toast('Premium activé.'); aller('premium'); } else toast('Ce code n’est pas valide. Vérifiez qu’il est complet.', 4000);
    } }, 'Activer'));
}

export function ecranPremium(etat: Etat): HTMLElement {
  const entete = h('header', { class: 'pile', style: 'gap:4px' },
    h('p', { class: 'surtitre' }, 'Laurier Premium'),
    h('h1', null, 'Préparez-vous sans limite'),
    h('p', { class: 'sous' }, 'Toutes les questions officielles corrigées, les mises en situation et autant d’examens blancs que nécessaire, jusqu’au jour J.'));
  if (!etat.venteActive) {
    return h('main', { class: 'ecran', id: 'ecran-premium' }, entete,
      h('section', { class: 'carte pile' }, h('h2', null, 'Tout est gratuit pour l’instant'), h('p', { class: 'sous' }, 'Profitez de toutes les fonctions sans limite.')));
  }
  return h('main', { class: 'ecran', id: 'ecran-premium' }, entete,
    etat.premium ? blocDejaPremium(etat) : blocAchat(etat),
    h('section', { class: 'carte pile' }, h('h2', null, 'Gratuit ou Premium'), tableau()),
    !etat.premium && etat.vente.boutique?.type === 'web' ? blocCode(etat) : null,
    h('p', { class: 'petit', style: 'text-align:center' }, 'Laurier est une application indépendante, non affiliée au ministère de l’Intérieur. ',
      h('a', { href: `${SITE}/confidentialite.html`, target: '_blank', rel: 'noopener' }, 'Confidentialité')));
}
