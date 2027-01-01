import { cpSync, existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath, URL } from 'node:url';

import { defineConfig, type Plugin } from 'vite';
import vue from '@vitejs/plugin-vue';

import { validateContent, validateNews } from './src/utils/contentSchema';

const PROJECT_ROOT = fileURLToPath(new URL('.', import.meta.url));
/** Fichiers de données éditables (textes + associations, événements, actualités). */
const DATA_DIR = join(PROJECT_ROOT, 'src', 'data');
const DIST_DATA_DIR = join(PROJECT_ROOT, 'dist', 'data');
const CONTENT_FILE = join(DATA_DIR, 'content.json');
const NEWS_FILE = join(DATA_DIR, 'news.json');

/**
 * JSON de `src/data` importés dans le bundle (et non lus via `fetch`) :
 * inutile de les publier sous `/data/`.
 */
const BUNDLED_DATA_FILES = new Set(['content.json']);

/**
 * Base path public du site (préfixe de toutes les URL d'assets).
 *
 * - `/` (défaut) : domaine dédié (toulouse-esport-connect.fr, Netlify, Vercel…).
 * - `/tec/` : GitHub Pages « project site » (`https://<user>.github.io/tec/`),
 *   surchargeable en CI via `VITE_BASE_PATH`.
 *
 * Sans ce préfixe, le `index.html` déployé demande `/assets/index-*.js` à la
 * racine de `github.io` → 404 → page blanche.
 */
function normalizeBasePath(value: string | undefined): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed || trimmed === '/') return '/';
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}/`;
}

const BASE_PATH = normalizeBasePath(process.env.VITE_BASE_PATH);

/**
 * Réécrit les URL absolues du dossier public (`/media/...`) dans le CSS émis.
 *
 * Vite ne préfixe pas `base` sur les `url('/media/…')` écrites à la main dans
 * les feuilles de style : sur un sous-chemin (`/tec/`), elles pointeraient vers
 * la racine du domaine. Les composants, eux, utilisent `publicUrl()`.
 */
function tecPublicBaseAssets(): Plugin {
  let base = '/';
  return {
    name: 'tec:public-base-assets',
    configResolved(config) {
      base = config.base;
    },
    generateBundle(_options, bundle) {
      if (base === '/') return;
      const prefix = base.replace(/\/+$/, '');
      for (const file of Object.values(bundle)) {
        if (file.type !== 'asset' || !file.fileName.endsWith('.css')) continue;
        const source =
          typeof file.source === 'string' ? file.source : new TextDecoder().decode(file.source);
        file.source = source
          .replace(/url\('\/media\//g, `url('${prefix}/media/`)
          .replace(/url\("\/media\//g, `url("${prefix}/media/`)
          .replace(/url\(\/media\//g, `url(${prefix}/media/`);
      }
    },
  };
}

/**
 * Sert `src/data/*.json` à l'URL `/data/*.json` (lus par `services/api.ts`) :
 * - en dev via un middleware (les JSON de `src/data` restent la source unique) ;
 * - en build via une copie vers `dist/data` (requis pour `vite preview`).
 * Les fichiers de `BUNDLED_DATA_FILES` sont exclus (déjà dans le bundle).
 */
function tecDataAssets(): Plugin {
  return {
    name: 'tec:data-assets',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const url = (request.url ?? '').split('?')[0];
        // En dev avec un `base` non racine (`VITE_BASE_PATH=/tec/`), l'URL
        // reçue est `/tec/data/…` : on retire le préfixe avant de résoudre.
        const pathname = url.startsWith(BASE_PATH) ? `/${url.slice(BASE_PATH.length)}` : url;
        if (!pathname.startsWith('/data/') || !pathname.endsWith('.json')) {
          next();
          return;
        }
        // `basename` interdit toute traversée de répertoire hors de src/data
        const fileName = basename(pathname);
        const filePath = join(DATA_DIR, fileName);
        if (BUNDLED_DATA_FILES.has(fileName) || !existsSync(filePath)) {
          next();
          return;
        }
        response.setHeader('Content-Type', 'application/json; charset=utf-8');
        response.end(readFileSync(filePath, 'utf8'));
      });
    },
    closeBundle() {
      if (existsSync(DATA_DIR)) {
        cpSync(DATA_DIR, DIST_DATA_DIR, {
          recursive: true,
          filter: (source) => !BUNDLED_DATA_FILES.has(basename(source)),
        });
      }
    },
  };
}

/**
 * Vérifie `src/data/content.json` (textes des pages, édités par des humains)
 * contre `contentSchema` :
 * - au build : toute erreur fait échouer `vite build` avec la liste des
 *   champs fautifs (ex. `pages.home.hero.title : Texte vide`) ;
 * - en dev : la vérification est rejouée à chaque sauvegarde du fichier et
 *   les erreurs s'affichent dans le terminal (l'overlay Vite signale aussi un
 *   JSON syntaxiquement invalide).
 */
function tecContentValidation(): Plugin {
  function validate(): string[] {
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(CONTENT_FILE, 'utf8'));
    } catch (error) {
      return [`JSON invalide : ${error instanceof Error ? error.message : String(error)}`];
    }
    const news = JSON.parse(readFileSync(NEWS_FILE, 'utf8')) as { image?: string }[];
    return [
      ...validateContent(parsed),
      ...validateNews(news).map((line) => `news.json › ${line}`),
      ...news
        .filter(({ image }) => image && !existsSync(join(PROJECT_ROOT, 'public', image)))
        .map(({ image }) => `news.json › image introuvable : public${image}`),
    ];
  }

  function report(errors: string[]): string {
    return `[content] src/data : ${errors.length} erreur(s) :\n  - ${errors.join('\n  - ')}`;
  }

  return {
    name: 'tec:content-validation',
    buildStart() {
      const errors = validate();
      if (errors.length === 0) return;
      if (this.meta.watchMode) {
        this.warn(report(errors));
        return;
      }
      this.error(report(errors));
    },
    configureServer(server) {
      server.watcher.add(CONTENT_FILE);
      server.watcher.on('change', (file) => {
        if (file !== CONTENT_FILE) return;
        const errors = validate();
        if (errors.length > 0) server.config.logger.error(report(errors));
      });
    },
  };
}

/**
 * Injecte dans `index.html` la langue, le titre et la description déclarés dans
 * `content.json` (`%site.locale%`, `%site.homeDocumentTitle%`…).
 */
function tecHtmlTexts(): Plugin {
  return {
    name: 'tec:html-texts',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const { site } = JSON.parse(readFileSync(CONTENT_FILE, 'utf8')) as {
          site: Record<string, string>;
        };
        return html.replace(/%site\.(\w+)%/g, (_match, key: string) =>
          site[key].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
        );
      },
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  base: BASE_PATH,
  plugins: [
    vue(),
    tecContentValidation(),
    tecHtmlTexts(),
    tecDataAssets(),
    tecPublicBaseAssets(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  css: {
    devSourcemap: true,
  },
  build: {
    // Une seule feuille de style : les pages générées sont mises en forme avant
    // le chargement du JavaScript.
    cssCodeSplit: false,
    copyPublicDir: !isSsrBuild,
    sourcemap: true,
    rollupOptions: {
      output: {
        // Vite 8 (Rolldown) : l'objet `manualChunks` n'est plus supporté.
        // Chunking vendors via l'API native `advancedChunks.groups`.
        advancedChunks: {
          groups: [
            { name: 'vendor-vue', test: /node_modules[\\/](vue|vue-router|pinia)[\\/]/ },
            { name: 'vendor-zod', test: /node_modules[\\/]zod[\\/]/ },
            { name: 'vendor-ui', test: /node_modules[\\/]@vueuse[\\/]core[\\/]/ },
          ],
        },
      },
    },
  },
  server: {
    port: 3000,
    open: true,
  },
}));
