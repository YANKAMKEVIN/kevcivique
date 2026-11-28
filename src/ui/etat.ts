import type { Banque } from '../core/banque';
import { charger, ecrire, type Sauvegarde, type Stockage } from '../core/sauvegarde';
import { repondre } from '../core/srs';

/** État global de l'application : la sauvegarde + la banque, avec persistance automatique. */
export class Etat {
  private abonnes = new Set<() => void>();
  sauvegarde: Sauvegarde;
  readonly recuperee: boolean;

  constructor(
    readonly banque: Banque,
    private readonly stockage: Stockage,
    readonly maintenant: () => number = () => Date.now(),
  ) {
    const r = charger(stockage, maintenant());
    this.sauvegarde = r.sauvegarde;
    this.recuperee = r.recuperee;
  }

  get niveau() {
    return this.sauvegarde.niveau ?? 'csp';
  }

  modifier(f: (s: Sauvegarde) => void): void {
    f(this.sauvegarde);
    ecrire(this.stockage, this.sauvegarde);
    this.abonnes.forEach((a) => a());
  }

  remplacer(s: Sauvegarde): void {
    this.sauvegarde = s;
    ecrire(this.stockage, s);
    this.abonnes.forEach((a) => a());
  }

  abonner(a: () => void): () => void {
    this.abonnes.add(a);
    return () => this.abonnes.delete(a);
  }

  /** Enregistre une réponse dans la répétition espacée et marque le jour comme actif. */
  noterReponse(questionId: string, juste: boolean): void {
    const t = this.maintenant();
    this.modifier((s) => {
      s.cartes[questionId] = repondre(s.cartes[questionId], juste, t);
      const jour = jourIso(t);
      if (s.joursActifs[s.joursActifs.length - 1] !== jour) s.joursActifs.push(jour);
    });
  }
}

export function jourIso(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Nombre de jours consécutifs d'entraînement se terminant aujourd'hui ou hier. */
export function serieJours(jours: readonly string[], maintenant: number): number {
  const ensemble = new Set(jours);
  const jour = 86_400_000;
  let t = maintenant;
  if (!ensemble.has(jourIso(t))) t -= jour;
  let n = 0;
  while (ensemble.has(jourIso(t))) {
    n++;
    t -= jour;
  }
  return n;
}
