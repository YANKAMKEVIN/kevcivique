import { h, svg } from '../dom';
import { ICONES } from '../icones';
import { aller, type Route } from '../routeur';
import type { Etat } from '../etat';
import { recupererLicence } from '../../achat/web';
import { CONFIG } from '../../achat/config';
import { nettoyerJeton } from '../../core/licence';
import { copier } from './premium';
import { CONTACT } from '../liens';

/**
 * Retour de paiement (#/merci?session_id=…) ou lien d'activation (#/activer?licence=…).
 * Récupère et vérifie la licence, puis montre le code à conserver.
 */
export function ecranMerci(etat: Etat, route: Route): HTMLElement {
  const racine = h('main', { class: 'ecran', id: 'ecran-merci' });
  const statut = h('section', { class: 'carte pile', style: 'text-align:center;align-items:center', 'aria-live': 'polite' },
    h('span', { class: 'chargement', 'aria-hidden': 'true' }), h('h1', null, 'Activation de votre accès…'));
  racine.append(statut);

  const echec = (message: string) => {
    statut.replaceChildren(svg(ICONES.fermer), h('h1', null, 'Activation impossible'), h('p', { class: 'sous', id: 'erreur-activation' }, message),
      h('button', { class: 'btn btn-primaire', onclick: () => aller(route.segments.join('/') + '?' + route.params.toString()) }, 'Réessayer'),
      CONTACT ? h('p', { class: 'petit' }, 'Besoin d’aide ? ', h('a', { href: `mailto:${CONTACT}` }, CONTACT)) : '');
  };
  const reussite = (jeton: string) => {
    // L'adresse ne garde ni l'identifiant de paiement ni le code (historique, partage d'écran).
    history.replaceState(null, '', `${location.pathname}#/premium`);
    statut.replaceChildren(
      h('span', { class: 'glyphe', style: 'color:var(--or)' }, svg(ICONES.etoile)),
      h('h1', { id: 'premium-active' }, 'Bienvenue dans Premium'),
      h('p', { class: 'sous' }, 'Entraînement et examens blancs illimités sont débloqués sur cet appareil.'),
      h('div', { class: 'code-licence', id: 'code-affiche' }, jeton),
      h('p', { class: 'petit' }, 'Gardez ce code (capture d’écran ou e-mail à vous-même) : il réactive Premium sur un autre téléphone, dans Profil › Premium.'),
      h('div', { class: 'grille' },
        h('button', { class: 'btn btn-secondaire', onclick: () => void copier(jeton) }, svg(ICONES.copier), 'Copier'),
        h('a', { class: 'btn btn-secondaire', href: `mailto:?subject=${encodeURIComponent('Mon code Laurier Premium')}&body=${encodeURIComponent(jeton)}` }, svg(ICONES.envoyer), 'M’envoyer')),
      h('button', { class: 'btn btn-or btn-large', id: 'commencer-premium', onclick: () => aller('accueil') }, 'Commencer'));
  };

  void (async () => {
    const licence = route.params.get('licence');
    const session = route.params.get('session_id');
    if (licence) {
      const jeton = nettoyerJeton(licence);
      return (await etat.activerJeton(jeton, 'code')) ? reussite(jeton) : echec('Ce lien d’activation n’est pas valide.');
    }
    if (!session) return echec('Aucun paiement à activer.');
    const r = await recupererLicence(CONFIG, session);
    if (r.statut !== 'premium' || !r.jeton) return echec(r.statut === 'erreur' ? r.message : 'Paiement non confirmé.');
    return (await etat.activerJeton(r.jeton, 'web')) ? reussite(r.jeton) : echec('Licence reçue mais invalide. Contactez le support avec votre reçu.');
  })();
  return racine;
}
