import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Banque } from '../src/core/banque';
import type { Question } from '../src/core/types';

const ICI = dirname(fileURLToPath(import.meta.url));
export const DOSSIER = join(ICI, '../src/data/questions');

export function questionsBrutes(): { fichier: string; questions: unknown[] }[] {
  return readdirSync(DOSSIER).filter((f) => f.endsWith('.json')).map((f) => ({ fichier: f, questions: JSON.parse(readFileSync(join(DOSSIER, f), 'utf8')) as unknown[] }));
}

export function vraieBanque(): Banque {
  return new Banque(questionsBrutes().flatMap((x) => x.questions as Question[]));
}

/** Lit une liste officielle relevée sur le site du ministère : { theme: énoncés[] }. */
export function listeOfficielle(niveau: 'csp' | 'cr'): Record<string, string[]> {
  const texte = readFileSync(join(ICI, `../sources/liste-officielle-${niveau}.txt`), 'utf8');
  const out: Record<string, string[]> = {};
  let courant = '';
  for (const ligne of texte.split('\n')) {
    if (ligne.startsWith('## ')) { courant = ligne.slice(3).trim(); out[courant] = []; } else if (courant && ligne.trim() && !ligne.startsWith('#')) out[courant]!.push(ligne.trim());
  }
  return out;
}

/** Normalisation tolérante aux coquilles typographiques (apostrophes, guillemets, tirets, casse). */
export function normaliser(s: string): string {
  return s.normalize('NFC').replace(/[’‘`]/g, "'").replace(/[«»"“”]/g, '"').replace(/\s+/g, ' ').replace(/Qu'est ce/g, "Qu'est-ce").replace(/Champs[ -]Élysées/g, 'Champs-Élysées').replace(/Etat/g, 'État').replace(/ est elle /g, ' est-elle ').replace(/"\s/g, '"').replace(/\s"/g, '"').trim().toLowerCase();
}
