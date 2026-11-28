import { Banque } from '../core/banque';

/** Charge toutes les questions de src/data/questions/*.json (inclus au build). */
const modules = import.meta.glob<{ default: unknown[] }>('./questions/*.json', { eager: true });

export function chargerBanque(): Banque {
  return Banque.depuisBrut(Object.values(modules).map((m) => m.default));
}
