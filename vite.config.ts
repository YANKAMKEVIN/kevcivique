import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

/** Fichiers de public/, récursivement, en chemins relatifs « ./… ». */
function fichiersPublics(dossier = 'public', prefixe = '.'): string[] {
  return readdirSync(dossier).flatMap((f) => (statSync(join(dossier, f)).isDirectory() ? fichiersPublics(join(dossier, f), `${prefixe}/${f}`) : [`${prefixe}/${f}`]));
}

/** Génère sw.js avec la liste exacte des fichiers du build, pour un fonctionnement hors ligne complet. */
function serviceWorker(): Plugin {
  return {
    name: 'laurier-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      const fichiers = ['./', './app/', ...Object.keys(bundle).filter((f) => !f.endsWith('.woff')).map((f) => `./${f}`), ...fichiersPublics().filter((f) => !f.startsWith('./site/'))];
      const hash = createHash('sha256').update(fichiers.join('|')).digest('hex').slice(0, 12);
      const source = readFileSync('scripts/sw-modele.js', 'utf8')
        .replace('__HASH__', `${pkg.version}-${hash}`)
        .replace('__FICHIERS__', JSON.stringify([...new Set(fichiers)]));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

/** Champs des pages légales et de la page de vente, remplis depuis les variables d'environnement. */
export const CHAMPS_EDITEUR = ['VITE_EDITEUR_NOM', 'VITE_EDITEUR_STATUT', 'VITE_EDITEUR_SIRET', 'VITE_EDITEUR_ADRESSE', 'VITE_CONTACT', 'VITE_MENTION_TVA', 'VITE_MEDIATEUR'] as const;

/**
 * Gabarit des pages HTML statiques : {{VITE_X}} est remplacé par la valeur (échappée),
 * <!--si-vente-->…<!--/si-vente--> n'apparaît que si la vente est active, <!--sinon-vente-->…<!--/sinon-vente--> sinon.
 */
const DEFAUTS: Record<string, string> = { VITE_PRIX: '19,99 €', VITE_SITE: 'https://yankamkevin.github.io/kevcivique' };

export function gabarit(html: string, env: Record<string, string>): string {
  const vente = /^[0-9a-fA-F]{64}$/.test(env.VITE_LICENCE_CLE_PUBLIQUE ?? '');
  const echapper = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return html
    .replace(/<!--si-vente-->([\s\S]*?)<!--\/si-vente-->/g, (_, c: string) => (vente ? c : ''))
    .replace(/<!--sinon-vente-->([\s\S]*?)<!--\/sinon-vente-->/g, (_, c: string) => (vente ? '' : c))
    .replace(/\{\{(VITE_[A-Z_]+)\}\}/g, (_, k: string) => echapper(env[k] || DEFAUTS[k] || '—'));
}

function pagesStatiques(env: Record<string, string>): Plugin {
  return { name: 'laurier-gabarit', transformIndexHtml: (html) => gabarit(html, env) };
}

/** Garde-fou : on ne vend pas sans pages légales complètes. */
function verifierVente(env: Record<string, string>): void {
  if (!/^[0-9a-fA-F]{64}$/.test(env.VITE_LICENCE_CLE_PUBLIQUE ?? '')) return;
  const manquants = [...CHAMPS_EDITEUR, 'VITE_API_VENTE'].filter((k) => !env[k]);
  if (manquants.length) throw new Error(`Vente activée mais informations manquantes : ${manquants.join(', ')} (voir docs/VENTE.md).`);
}

/**
 * Build « natif » (Capacitor) : seule l'appli est construite, et sa page devient index.html
 * à la racine (les applis mobiles n'ont pas besoin de la page de vente).
 */
function pageNative(): Plugin {
  return {
    name: 'laurier-natif',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const page = bundle['app/index.html'];
      if (!page || page.type !== 'asset') return;
      delete bundle['app/index.html'];
      this.emitFile({ type: 'asset', fileName: 'index.html', source: String(page.source).replace(/(href|src)="\.\.\//g, '$1="./') });
    },
    closeBundle() {
      // Les captures de la page de vente n'ont rien à faire dans les applis.
      rmSync('dist-natif/site', { recursive: true, force: true });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const natif = mode === 'natif';
  verifierVente(env);
  return {
    base: './',
    define: { __VERSION__: JSON.stringify(pkg.version) },
    plugins: natif ? [pagesStatiques(env), pageNative()] : [pagesStatiques(env), serviceWorker()],
    build: {
      target: 'es2020',
      assetsInlineLimit: 0,
      chunkSizeWarningLimit: 600,
      outDir: natif ? 'dist-natif' : 'dist',
      rollupOptions: {
        input: (natif
          ? { app: 'app/index.html' }
          : { site: 'index.html', app: 'app/index.html', cgv: 'cgv.html', mentions: 'mentions-legales.html', confidentialite: 'confidentialite.html' }) as Record<string, string>,
      },
    },
    test: { environment: 'node', include: ['tests/**/*.test.ts'] },
  };
});
