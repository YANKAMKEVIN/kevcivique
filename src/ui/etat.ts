import type { Banque } from '../core/banque';
import { calculerAcces, compterQuestion, type Acces } from '../core/acces';
import { lireJeton, verifierJeton } from '../core/licence';
import { charger, ecrire, type LicenceStockee, type Sauvegarde, type Stockage } from '../core/sauvegarde';
import { repondre } from '../core/srs';
import type { Boutique } from '../achat/boutique';

export interface OptionsVente {
  /** clé publique des licences ; vide = vente désactivée, tout est illimité */
  readonly clePublique: string;
  readonly boutique: Boutique | null;
}

const SANS_VENTE: OptionsVente = { clePublique: '', boutique: null };

/** État global de l'application : la sauvegarde + la banque, avec persistance automatique. */
export class Etat {
  private abonnes = new Set<() => void>();
  sauvegarde: Sauvegarde;
  readonly recuperee: boolean;

  constructor(
    readonly banque: Banque,
    private readonly stockage: Stockage,
    readonly maintenant: () => number = () => Date.now(),
    readonly vente: OptionsVente = SANS_VENTE,
  ) {
    const r = charger(stockage, maintenant());
    this.sauvegarde = r.sauvegarde;
    this.recuperee = r.recuperee;
  }

  get venteActive(): boolean {
    return this.vente.clePublique !== '';
  }

  /** Premium « optimiste » : une licence lisible est enregistrée. La signature est revérifiée par verifierLicence(). */
  get premium(): boolean {
    const l = this.sauvegarde.licence;
    if (!l) return false;
    return l.source === 'store' || (l.jeton !== null && lireJeton(l.jeton) !== null);
  }

  acces(): Acces {
    return calculerAcces(this.sauvegarde, jourIso(this.maintenant()), this.venteActive, this.premium);
  }

  /** Vérifie puis enregistre un jeton de licence. Renvoie false si le jeton est faux. */
  async activerJeton(jeton: string, source: 'web' | 'code'): Promise<boolean> {
    if (!(await verifierJeton(jeton, this.vente.clePublique))) return false;
    this.enregistrerLicence({ jeton, source, activeeLe: this.maintenant() });
    return true;
  }

  enregistrerLicence(l: LicenceStockee | null): void {
    this.modifier((s) => { s.licence = l; });
  }

  /**
   * Au lancement : revérifie la signature du jeton (web) ou le droit auprès du store (mobile).
   * Un jeton invalide est retiré ; un store injoignable (hors ligne) ne retire rien.
   */
  async verifierLicence(): Promise<void> {
    const l = this.sauvegarde.licence;
    if (!l || !this.venteActive) return;
    if (l.source === 'store') {
      const ok = await this.vente.boutique?.verifier?.();
      if (ok === false) this.enregistrerLicence(null);
      return;
    }
    if (!l.jeton || !(await verifierJeton(l.jeton, this.vente.clePublique))) this.enregistrerLicence(null);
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
  noterReponse(questionId: string, juste: boolean, entrainement = true): void {
    const t = this.maintenant();
    this.modifier((s) => {
      s.cartes[questionId] = repondre(s.cartes[questionId], juste, t);
      const jour = jourIso(t);
      if (s.joursActifs[s.joursActifs.length - 1] !== jour) s.joursActifs.push(jour);
      if (entrainement) compterQuestion(s, jour);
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
