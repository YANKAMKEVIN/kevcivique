// Parcours complet joué dans un vrai navigateur (Chromium) sur le build de production.
// Lance `vite preview`, joue l'onboarding, une série, un examen blanc complet, la reprise après
// rechargement, les fiches, le profil, le mode sombre et le hors-ligne. Échoue au moindre écart.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const PORT = 4179;
const URL_SITE = `http://localhost:${PORT}/`;
const URL_APP = `${URL_SITE}app/`;
const OUT = 'e2e/out';
mkdirSync(OUT, { recursive: true });

const serveur = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe' });
await new Promise((ok, ko) => {
  const t = setTimeout(() => ko(new Error('preview ne démarre pas')), 20000);
  serveur.stdout.on('data', (d) => { if (String(d).includes(String(PORT))) { clearTimeout(t); ok(); } });
});

let echecs = 0;
const verifier = (cond, msg) => { if (!cond) { echecs++; console.error(`✗ ${msg}`); } else console.log(`✓ ${msg}`); };
const navigateur = await chromium.launch();
try {
  const ctx = await navigateur.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'fr-FR', reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  const capture = (nom, pleine = false) => page.screenshot({ path: `${OUT}/${nom}.png`, fullPage: pleine });

  // 0. Page de vente : visiteur sans progression → la vitrine, puis l'appli
  await page.goto(URL_SITE);
  await page.waitForSelector('#cta-heros');
  verifier((await page.textContent('#tarif')).includes('Gratuit pendant le lancement'), 'vitrine : vente désactivée → offre de lancement gratuite');
  verifier(!(await page.content()).includes('{{VITE_'), 'vitrine : aucun champ de gabarit oublié');
  await capture('00-vitrine');
  await page.click('#cta-heros');

  // 1. Onboarding
  await page.waitForURL(/\/app\//);
  await page.waitForSelector('#ecran-bienvenue');
  await capture('01-bienvenue');
  await page.click('[data-niveau="csp"]');
  await page.click('text=Commencer');
  await page.waitForSelector('#ecran-accueil');
  verifier(await page.evaluate(() => window.__laurier.sauvegarde.niveau === 'csp'), 'le niveau CSP est enregistré');
  verifier(await page.evaluate(() => !document.querySelector('#bandeau-premium')), 'vente désactivée : aucun bandeau Premium');
  await capture('02-accueil-vide');

  // 2. Série rapide de 10 questions
  await page.click('#cta-serie');
  await page.waitForSelector('#ecran-serie .choix button');
  await capture('03-serie-question');
  await page.screenshot({ path: `${OUT}/site-question.png` });
  for (let i = 0; i < 10; i++) {
    const bonne = await page.evaluate(() => {
      const n = (t) => t.replace(/\u00a0/g, ' ');
      const enonce = n(document.querySelector('#enonce').textContent);
      const q = window.__laurier.banque.toutes.find((x) => x.enonce === enonce);
      const textes = [...document.querySelectorAll('.choix button span:nth-child(2)')].map((s) => n(s.textContent));
      return textes.indexOf(q.choix[q.bonne]);
    });
    verifier(bonne >= 0, `série : bonne réponse localisée (question ${i + 1})`);
    await page.click(`.choix button[data-choix="${i === 2 ? (bonne + 1) % 4 : bonne}"]`);
    await page.waitForSelector('.verdict');
    if (i === 0) { await capture('04-serie-juste'); await page.screenshot({ path: `${OUT}/site-serie.png` }); }
    if (i === 2) await capture('05-serie-faux');
    await page.click('#suivant');
  }
  await page.waitForSelector('#bilan-serie');
  verifier((await page.textContent('#bilan-serie')).includes('9'), 'bilan de série : 9/10');
  await capture('06-serie-bilan', true);
  verifier(await page.evaluate(() => Object.keys(window.__laurier.sauvegarde.cartes).length === 10), '10 cartes de révision créées');

  // 3. Examen blanc complet : 35 bonnes réponses, 5 erreurs
  await page.goto(`${URL_APP}#/examen`);
  await page.waitForSelector('#ecran-examen-intro');
  await capture('07-examen-intro', true);
  await page.click('#demarrer-examen');
  await page.waitForSelector('#ecran-examen');
  const composition = await page.evaluate(() => {
    const e = window.__laurier.sauvegarde.enCours;
    const qs = e.questions.map((q) => window.__laurier.banque.get(q.id));
    const compte = {};
    qs.forEach((q) => { compte[q.theme] = (compte[q.theme] || 0) + 1; });
    return { n: qs.length, situations: qs.filter((q) => q.type === 'situation').length, uniques: new Set(qs.map((q) => q.id)).size, compte };
  });
  verifier(composition.n === 40 && composition.uniques === 40, 'examen : 40 questions distinctes');
  verifier(composition.situations === 12, 'examen : 12 mises en situation');
  verifier(JSON.stringify(composition.compte) === JSON.stringify({ principes: 11, institutions: 6, droits: 11, histoire: 8, societe: 4 }), `examen : répartition par thème conforme ${JSON.stringify(composition.compte)}`);
  for (let i = 0; i < 40; i++) {
    const bonne = await page.evaluate((k) => {
      const e = window.__laurier.sauvegarde.enCours;
      const q = window.__laurier.banque.get(e.questions[k].id);
      return e.questions[k].ordre.indexOf(q.bonne);
    }, i);
    await page.click(`.choix button[data-choix="${i % 8 === 7 ? (bonne + 1) % 4 : bonne}"]`);
    if (i === 5) { await page.click('#marquer'); await capture('08-examen-question'); }
    if (i === 20) {
      await page.reload();
      await page.waitForSelector('#ecran-examen');
      verifier((await page.textContent('#ecran-examen header')).includes('21 répondues'), 'reprise après rechargement : réponses conservées');
    }
    if (i < 39) await page.click('#suivante');
  }
  await page.click('#terminer');
  await page.click('.dialogue .btn-primaire');
  await page.waitForSelector('#ecran-resultat');
  verifier((await page.textContent('#resultat-examen')).includes('35'), 'résultat : 35/40');
  verifier((await page.textContent('#resultat-examen')).includes('réussi'), 'résultat : examen réussi (≥ 32)');
  await capture('09-resultat');
  await page.screenshot({ path: `${OUT}/site-resultat.png` });
  await capture('10-resultat-complet', true);
  verifier(await page.evaluate(() => window.__laurier.sauvegarde.enCours === null && window.__laurier.sauvegarde.historique.length === 1), 'historique enregistré, examen en cours vidé');

  // 4. Accueil avec progression, fiches, entraînement, profil
  await page.goto(`${URL_APP}#/accueil`);
  await page.waitForSelector('#ecran-accueil');
  await capture('11-accueil-progression', true);
  await page.screenshot({ path: `${OUT}/site-accueil.png` });
  await page.goto(URL_SITE);
  await page.waitForURL(/\/app\/#\/accueil/);
  verifier(true, 'vitrine : un utilisateur déjà inscrit est envoyé directement dans l’appli');
  await page.waitForSelector('#ecran-accueil');
  await page.goto(`${URL_APP}#/entrainer`);
  await page.waitForSelector('#ecran-entrainer');
  await capture('12-entrainer', true);
  await page.screenshot({ path: `${OUT}/site-entrainer.png` });
  await page.goto(`${URL_APP}#/fiches/principes`);
  await page.waitForSelector('#ecran-fiche');
  await capture('13-fiche', true);
  await page.goto(`${URL_APP}#/serie?mode=erreurs`);
  await page.waitForSelector('#ecran-serie .choix button');
  verifier(true, 'mode « mes erreurs » propose des questions');
  await page.goto(`${URL_APP}#/profil`);
  await page.waitForSelector('#ecran-profil');
  await page.click('[aria-label="Thème"] [data-valeur="sombre"]');
  verifier(await page.evaluate(() => document.documentElement.dataset.theme === 'sombre'), 'mode sombre appliqué');
  await capture('14-profil-sombre', true);
  await page.goto(`${URL_APP}#/accueil`);
  await page.waitForSelector('#ecran-accueil');
  await capture('15-accueil-sombre');

  // 5. Persistance + hors ligne (service worker)
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForSelector('#ecran-accueil');
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector('#ecran-accueil', { timeout: 8000 });
  verifier(await page.evaluate(() => window.__laurier.sauvegarde.historique.length === 1), 'hors ligne : l’app démarre et retrouve la progression');
  await ctx.setOffline(false);

  // 6. Grand écran
  const bureau = await navigateur.newPage({ viewport: { width: 1280, height: 860 } });
  await bureau.goto(URL_APP);
  await bureau.waitForSelector('#ecran-bienvenue');
  await bureau.screenshot({ path: `${OUT}/16-bureau-bienvenue.png` });
  const vitrine = await navigateur.newPage({ viewport: { width: 1280, height: 860 } });
  await vitrine.goto(`${URL_SITE}?vitrine`);
  await vitrine.waitForSelector('#cta-heros');
  await vitrine.screenshot({ path: `${OUT}/17-bureau-vitrine.png`, fullPage: true });
  for (const page of ['mentions-legales.html', 'confidentialite.html']) {
    await vitrine.goto(`${URL_SITE}${page}`);
    verifier(!(await vitrine.content()).includes('{{VITE_') && (await vitrine.textContent('h1')).length > 3, `${page} : page légale rendue`);
  }

  verifier(erreurs.length === 0, `aucune erreur console (${erreurs.join(' | ')})`);
} finally {
  await navigateur.close();
  serveur.kill();
}
if (echecs) { console.error(`${echecs} vérification(s) en échec`); process.exit(1); }
console.log('✓ parcours complet réussi');
process.exit(0);
