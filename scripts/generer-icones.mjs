// Rend les icônes PNG de la PWA à partir des SVG (Playwright).
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const navigateur = await chromium.launch();
const page = await navigateur.newPage();
for (const [src, out, taille] of [
  ['public/icone.svg', 'public/icone-180.png', 180],
  ['public/icone.svg', 'public/icone-192.png', 192],
  ['public/icone.svg', 'public/icone-512.png', 512],
  ['public/icone-maskable.svg', 'public/icone-maskable-512.png', 512],
]) {
  const svg = readFileSync(src, 'utf8').replace('<svg', `<svg width="${taille}" height="${taille}"`);
  await page.setViewportSize({ width: taille, height: taille });
  await page.setContent(`<body style="margin:0;background:transparent">${svg}</body>`);
  await page.screenshot({ path: out, omitBackground: true });
}
await navigateur.close();
console.log('icônes générées');

// Sources des icônes et écrans de démarrage des applis mobiles (npm run natif:icones).
const p2 = await (await chromium.launch()).newPage();
const emblemeSeul = readFileSync('src/assets/embleme.svg', 'utf8');
await p2.setViewportSize({ width: 1024, height: 1024 });
await p2.setContent(`<body style="margin:0">${readFileSync('public/icone-maskable.svg', 'utf8').replace('<svg', '<svg width="1024" height="1024"')}</body>`);
await p2.screenshot({ path: 'assets/icon-only.png' });
for (const [fichier, fond, encre] of [['assets/splash.png', '#f6f1e6', '#2c6a4c'], ['assets/splash-dark.png', '#0f1623', '#5fb08a']]) {
  await p2.setViewportSize({ width: 2732, height: 2732 });
  await p2.setContent(`<body style="margin:0;height:2732px;display:grid;place-items:center;background:${fond};color:${encre}">
    <div style="width:560px;height:560px">${emblemeSeul.replace('<svg', '<svg width="560" height="560"')}</div></body>`);
  await p2.screenshot({ path: fichier });
}
await p2.context().browser().close();
console.log('sources natives générées dans assets/');
