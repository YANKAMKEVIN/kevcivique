import { MESSAGE_RESEAU, type Boutique, type ResultatAchat } from './boutique';
import type { ConfigVente } from './config';

/** Adresse de retour après paiement : la page actuelle de l'appli, sans le fragment. */
export function urlRetour(location: Pick<Location, 'origin' | 'pathname'>): string {
  return `${location.origin}${location.pathname}`;
}

export function urlPaiement(config: ConfigVente, retour: string): string {
  return `${config.api}/paiement?retour=${encodeURIComponent(retour)}`;
}

/**
 * Récupère la licence d'une session Stripe payée. Le serveur vérifie le paiement auprès de Stripe
 * avant de signer : l'identifiant de session seul ne suffit pas à obtenir une licence.
 */
export async function recupererLicence(config: ConfigVente, sessionId: string, f: typeof fetch = fetch): Promise<ResultatAchat> {
  if (!/^cs_[A-Za-z0-9_]{10,200}$/.test(sessionId)) return { statut: 'erreur', message: 'Lien de paiement invalide.' };
  let rep: Response;
  try {
    rep = await f(`${config.api}/licence?session_id=${encodeURIComponent(sessionId)}`, { headers: { accept: 'application/json' } });
  } catch {
    return { statut: 'erreur', message: MESSAGE_RESEAU };
  }
  const corps = (await rep.json().catch(() => ({}))) as { licence?: unknown; erreur?: unknown };
  if (rep.ok && typeof corps.licence === 'string') return { statut: 'premium', jeton: corps.licence, source: 'web' };
  if (rep.status === 402) return { statut: 'erreur', message: 'Le paiement n’est pas encore confirmé. Réessayez dans une minute.' };
  return { statut: 'erreur', message: typeof corps.erreur === 'string' ? corps.erreur : 'Impossible de récupérer votre accès. Contactez le support avec votre reçu.' };
}

export function boutiqueWeb(config: ConfigVente, naviguer: (url: string) => void, location: Pick<Location, 'origin' | 'pathname'>): Boutique {
  return {
    type: 'web',
    prix: async () => config.prix,
    acheter: async () => {
      if (!config.api) return { statut: 'erreur', message: 'Le paiement en ligne n’est pas encore ouvert.' };
      naviguer(urlPaiement(config, urlRetour(location)));
      return { statut: 'redirection' };
    },
    restaurer: null,
    verifier: null,
  };
}
