/** Routeur par fragment d'URL (#/chemin?param=valeur) : fonctionne hors ligne et en PWA. */
export interface Route {
  readonly chemin: string;
  readonly segments: readonly string[];
  readonly params: URLSearchParams;
}

export function lireRoute(hash: string = location.hash): Route {
  const brut = hash.replace(/^#\/?/, '');
  const [chemin = '', requete = ''] = brut.split('?');
  const segments = chemin.split('/').filter(Boolean);
  return { chemin: segments[0] ?? 'accueil', segments, params: new URLSearchParams(requete) };
}

export function aller(chemin: string): void {
  const cible = `#/${chemin.replace(/^\/?/, '')}`;
  if (location.hash === cible) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = cible;
}
