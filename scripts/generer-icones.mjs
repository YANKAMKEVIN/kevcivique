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
