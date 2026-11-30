// Parcours de la vente, joué dans Chromium sur un build configuré avec une clé de TEST et une API simulée :
// quota gratuit → limite → page Premium → paiement (Stripe simulé) → licence signée → Premium illimité,
// puis falsification de la licence (refusée) et réactivation par code. Échoue au moindre écart.
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { signAsync } from '@noble/ed25519';

const PORT = 4180;
const SITE = `http://localhost:${PORT}/`;
const APP = `${SITE}app/`;
const API = 'https://api.e2e.invalid';
const OUT = 'e2e/out';
const CLE_PRIVEE_TEST = new Uint8Array(32).fill(0x11); // même graine que tests/cles-test.ts
const SESSION = 'cs_test_e2e_abcdefghijkl';
mkdirSync(OUT, { recursive: true });

const b64 = (o) => Buffer.from(o).toString('base64url');
async function jeton(i) {
  const corps = b64(new TextEncoder().encode(JSON.stringify({ p: 'premium', i, d: Date.now() })));
  return `LAURIER-1.${corps}.${b64(await signAsync(new TextEncoder().encode(`LAURIER-1.${corps}`), CLE_PRIVEE_TEST))}`;
}

execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'e2e-vente', '--outDir', 'dist-vente', '--emptyOutDir'], { stdio: 'inherit' });
const serveur = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--outDir', 'dist-vente', '--port', String(PORT), '--strictPort'], { stdio: 'pipe' });
await new Promise((ok, ko) => {
  const t = setTimeout(() => ko(new Error('preview ne démarre pas')), 20000);
  serveur.stdout.on('data', (d) => { if (String(d).includes(String(PORT))) { clearTimeout(t); ok(); } });
});

let echecs = 0;
const verifier = (cond, msg) => { if (!cond) { echecs++; console.error(`✗ ${msg}`); } else console.log(`✓ ${msg}`); };
const navigateur = await chromium.launch();
try {
  const ctx = await navigateur.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'fr-FR', reducedMotion: 'reduce' });
  const appels = [];
  const licence = await jeton(SESSION);
  await ctx.route(`${API}/**`, async (route) => {
    const url = new URL(route.request().url());
    appels.push(url.pathname);
    if (url.pathname === '/paiement') {
      const retour = url.searchParams.get('retour');
      return route.fulfill({ status: 303, headers: { location: `${retour}?session_id=${SESSION}` } });
    }
    if (url.pathname === '/licence' && url.searchParams.get('session_id') === SESSION) {
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': `http://localhost:${PORT}` }, body: JSON.stringify({ licence }) });
    }
    return route.fulfill({ status: 404, body: '{}' });
  });
  const page = await ctx.newPage();
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  const capture = (nom, pleine = false) => page.screenshot({ path: `${OUT}/${nom}.png`, fullPage: pleine });
  const etat = (f) => page.evaluate(f);

  // Vitrine avec vente active
  await page.goto(SITE);
  await page.waitForSelector('#cta-premium');
  verifier((await page.textContent('#tarif')).includes('19,99 €'), 'vitrine : tarif Premium 19,99 € affiché');
  await page.goto(`${SITE}cgv.html`);
  const cgv = await page.textContent('main');
  verifier(cgv.includes('Éditeur de test') && cgv.includes('L221-28') && !cgv.includes('{{'), 'CGV : informations vendeur et rétractation renseignées');

  // Onboarding puis quota gratuit : 20 questions par jour
  await page.goto(APP);
  await page.waitForSelector('#ecran-bienvenue');
  await page.click('[data-niveau="cr"]');
  await page.click('text=Commencer');
  await page.waitForSelector('#bandeau-premium');
  verifier((await page.textContent('#bandeau-premium')).includes('20/20'), 'accueil : bandeau offre gratuite 20/20');
  await capture('v01-accueil-gratuit');
  for (let serie = 0; serie < 2; serie++) {
    await page.goto(`${APP}#/serie?mode=rapide&graine=${serie + 7}`);
    await page.waitForSelector('#ecran-serie .choix button');
    for (let i = 0; i < 10; i++) {
      await page.click('.choix button[data-choix="0"]');
      await page.click('#suivant');
    }
    await page.waitForSelector('#bilan-serie');
  }
  verifier((await page.textContent('#reste-gratuit')).includes('utilisé vos 20'), 'bilan : quota du jour épuisé annoncé');
  await page.goto(`${APP}#/serie?mode=situations`);
  await page.waitForSelector('#limite-questions');
  verifier(true, 'série bloquée après 20 questions : offre Premium proposée');
  await capture('v02-limite-questions');

  // Un examen blanc gratuit, puis blocage
  await page.goto(`${APP}#/examen`);
  await page.click('#demarrer-examen');
  await page.waitForSelector('#ecran-examen');
  await page.click('#terminer');
  await page.click('.dialogue .btn-primaire');
  await page.waitForSelector('#ecran-resultat');
  await page.goto(`${APP}#/examen`);
  await page.waitForSelector('#limite-examen');
  verifier(true, 'deuxième examen blanc bloqué : offre Premium proposée');

  // Page Premium : consentement obligatoire, puis paiement simulé
  await page.click('#voir-premium');
  await page.waitForSelector('#ecran-premium #offre');
  verifier((await page.textContent('#prix')) === '19,99 €', 'Premium : prix affiché');
  verifier(await page.isDisabled('#acheter'), 'Premium : bouton inactif tant que la renonciation n’est pas cochée');
  await capture('v03-premium', true);
  await page.check('#consentement');
  await page.click('#acheter');
  await page.waitForSelector('#premium-active', { timeout: 10000 });
  verifier(appels.includes('/paiement') && appels.includes('/licence'), 'paiement : redirection Stripe puis récupération de la licence');
  verifier(!page.url().includes('session_id=cs_'), 'retour de paiement : identifiant de session retiré de l’adresse');
  verifier((await page.textContent('#code-affiche')).startsWith('LAURIER-1.'), 'merci : code d’accès affiché');
  await capture('v04-merci');
  await page.click('#commencer-premium');
  await page.waitForSelector('#ecran-accueil');
  verifier(await etat(() => !document.querySelector('#bandeau-premium') && window.__laurier.premium), 'Premium actif : plus de bandeau');
  await page.goto(`${APP}#/serie?mode=rapide`);
  await page.waitForSelector('#ecran-serie .choix button');
  verifier(true, 'Premium : séries débloquées');
  await page.goto(`${APP}#/examen`);
  await page.waitForSelector('#demarrer-examen');
  verifier(true, 'Premium : examens blancs débloqués');

  // Licence revérifiée au lancement ; une licence falsifiée est retirée
  await page.reload();
  await page.waitForSelector('#demarrer-examen');
  await page.waitForTimeout(300);
  verifier(await etat(() => window.__laurier.premium), 'rechargement : Premium conservé (signature valide)');
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('laurier.sauvegarde'));
    const [a, b, c] = s.licence.jeton.split('.');
    s.licence.jeton = `${a}.${b}.${c.slice(0, -3)}AAA`;
    localStorage.setItem('laurier.sauvegarde', JSON.stringify(s));
  });
  await page.goto(`${APP}#/accueil`);
  await page.reload();
  await page.waitForSelector('#ecran-accueil');
  await page.waitForFunction(() => window.__laurier.sauvegarde.licence === null, null, { timeout: 5000 });
  verifier(true, 'licence falsifiée : refusée et retirée');

  // Réactivation par code sur un autre appareil
  await page.goto(`${APP}#/premium`);
  await page.click('#bloc-code summary');
  await page.fill('#code-licence', 'LAURIER-1.faux.code');
  await page.click('#activer-code');
  await page.waitForTimeout(300);
  verifier(await etat(() => !window.__laurier.premium), 'code faux : refusé');
  await page.fill('#code-licence', `  ${licence.slice(0, 30)}\n${licence.slice(30)} `);
  await page.click('#activer-code');
  await page.waitForSelector('#deja-premium');
  verifier(await etat(() => window.__laurier.sauvegarde.licence?.source === 'code'), 'code valide collé (avec retour à la ligne) : Premium réactivé');
  await capture('v05-deja-premium');

  // Lien d'activation direct
  const autre = await ctx.newPage();
  await autre.goto(`${APP}#/activer?licence=${await jeton('manuel:presse')}`);
  await autre.waitForSelector('#premium-active');
  verifier(true, 'lien d’activation : Premium activé sans profil préalable');

  verifier(erreurs.length === 0, `aucune erreur JavaScript (${erreurs.join(' | ')})`);
} finally {
  await navigateur.close();
  serveur.kill();
}
if (echecs) { console.error(`${echecs} vérification(s) en échec`); process.exit(1); }
console.log('✓ parcours de vente réussi');
process.exit(0);
