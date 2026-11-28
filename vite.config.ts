import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vitest/config';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

/** Génère public/sw.js avec la liste exacte des fichiers du build, pour un fonctionnement hors ligne complet. */
function serviceWorker(): Plugin {
  return {
    name: 'laurier-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      const fichiers = ['./', './index.html', ...Object.keys(bundle).filter((f) => !f.endsWith('.woff')).map((f) => `./${f}`), ...readdirSync('public').map((f) => `./${f}`)];
      const hash = createHash('sha256').update(fichiers.join('|')).digest('hex').slice(0, 12);
      const source = readFileSync('scripts/sw-modele.js', 'utf8')
        .replace('__HASH__', `${pkg.version}-${hash}`)
        .replace('__FICHIERS__', JSON.stringify([...new Set(fichiers)]));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(pkg.version) },
  plugins: [serviceWorker()],
  build: { target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 600 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
