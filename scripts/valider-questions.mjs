// Valide un ou plusieurs fichiers de questions (JSON). Usage : node scripts/valider-questions.mjs fichier.json [...]
import { readFileSync } from 'node:fs';

const THEMES = {
  principes: ['devise-symboles', 'laicite', 'situation'],
  institutions: ['democratie-vote', 'organisation', 'europe'],
  droits: ['droits-fondamentaux', 'obligations', 'situation'],
  histoire: ['periodes', 'geographie', 'patrimoine'],
  societe: ['installation', 'soins', 'travail', 'parentalite'],
};
const NIVEAUX = ['csp', 'cr'];

let erreurs = 0;
const ids = new Set();
const err = (id, m) => { erreurs++; console.error(`✗ ${id}: ${m}`); };

for (const f of process.argv.slice(2)) {
  let data;
  try { data = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { err(f, 'JSON invalide : ' + e.message); continue; }
  if (!Array.isArray(data)) { err(f, 'doit être un tableau'); continue; }
  for (const q of data) {
    const id = q.id ?? '(sans id)';
    if (typeof q.id !== 'string' || !/^[a-z]{3}-[a-z0-9-]+$/.test(q.id)) err(id, 'id invalide');
    if (ids.has(q.id)) err(id, 'id en double'); ids.add(q.id);
    if (!THEMES[q.theme]) err(id, 'theme inconnu ' + q.theme);
    else if (!THEMES[q.theme].includes(q.notion)) err(id, 'notion inconnue pour ce thème : ' + q.notion);
    if (!['connaissance', 'situation'].includes(q.type)) err(id, 'type invalide');
    if ((q.type === 'situation') !== (q.notion === 'situation')) err(id, 'type/notion incohérents');
    if (!Array.isArray(q.niveaux) || q.niveaux.length === 0 || q.niveaux.some((n) => !NIVEAUX.includes(n))) err(id, 'niveaux invalides');
    if (typeof q.officielle !== 'boolean') err(id, 'officielle doit être booléen');
    if (q.type === 'situation' && q.officielle) err(id, 'une mise en situation ne peut pas être officielle');
    if (typeof q.enonce !== 'string' || q.enonce.trim().length < 8) err(id, 'énoncé trop court');
    if (!Array.isArray(q.choix) || q.choix.length !== 4) err(id, '4 choix requis');
    else {
      if (q.choix.some((c) => typeof c !== 'string' || !c.trim())) err(id, 'choix vide');
      if (new Set(q.choix.map((c) => c.trim().toLowerCase())).size !== 4) err(id, 'choix en double');
      if (q.choix.some((c) => /toutes? les réponses|aucune des réponses/i.test(c))) err(id, '« toutes/aucune des réponses » interdit (les choix sont mélangés)');
    }
    if (![0, 1, 2, 3].includes(q.bonne)) err(id, 'bonne doit être 0..3');
    if (typeof q.explication !== 'string' || q.explication.trim().length < 20) err(id, 'explication trop courte');
    if (q.reference !== undefined && typeof q.reference !== 'string') err(id, 'reference doit être une chaîne');
  }
  console.log(`${f} : ${data.length} questions`);
}
if (erreurs) { console.error(`${erreurs} erreur(s)`); process.exit(1); }
console.log('✓ tout est valide');
