#!/usr/bin/env node
/**
 * Dernière étape de `npm run build` : écrit un fichier HTML complet par page
 * (`dist/evenements/index.html`…), la page 404, `sitemap.xml` et `robots.txt`.
 *
 * GitHub Pages ne sait servir que des fichiers existants : c'est ce qui permet
 * d'avoir de vraies adresses, lisibles par Google sans JavaScript.
 *
 * Avec `VITE_HASH_ROUTER=true` ou un sous-dossier (`VITE_BASE_PATH`), les
 * adresses restent en `/#/…` : seul un plan du site à une page est écrit.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const readData = (name) => JSON.parse(readFileSync(join(ROOT, 'src', 'data', name), 'utf8'));

const base = (process.env.VITE_BASE_PATH ?? '/').trim() || '/';
const hashRouter =
  process.env.VITE_HASH_ROUTER === 'true' ||
  (process.env.VITE_HASH_ROUTER !== 'false' && base !== '/');

/** Anciennes adresses `/#/evenements` (favoris, liens partagés) → `/evenements/`. */
const LEGACY_REDIRECT =
  '<script>if(/^#\\/[a-z]/i.test(location.hash))location.replace(location.hash.slice(1))</script>';

const data = {
  associations: readData('associations.json'),
  events: readData('evenements.json'),
  news: readData('news.json'),
};
const { listPaths, render, SITE_URL } = await import(
  pathToFileURL(join(ROOT, 'node_modules', '.tec-ssr', 'entry-server.mjs')).href
);

const template = readFileSync(join(DIST, 'index.html'), 'utf8');
const SEO_BLOCK = /<!--seo-->[\s\S]*?<!--\/seo-->/;
const APP_ROOT = '<div id="app"></div>';
if (!SEO_BLOCK.test(template) || !template.includes(APP_ROOT)) {
  throw new Error('[prerender] index.html : repères <!--seo--> ou <div id="app"> introuvables');
}

function write(file, text) {
  const target = join(DIST, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text);
}

async function writePage(path, file) {
  const { html, head, state } = await render(path, data);
  // Fonctions de remplacement : un « $& » dans un texte ne doit pas être interprété.
  write(
    file,
    template
      .replace(SEO_BLOCK, () => (path === '/' ? `${LEGACY_REDIRECT}\n    ${head}` : head))
      .replace(
        APP_ROOT,
        () =>
          `<div id="app">${html}</div>\n    <script type="application/json" id="tec-state">${state}</script>`
      )
  );
}

const paths = hashRouter ? ['/'] : listPaths(data);
if (!hashRouter) {
  for (const path of paths) await writePage(path, join(path, 'index.html'));
  await writePage('/404/', '404.html');
}

const siteRoot = hashRouter ? `${SITE_URL}${base.replace(/\/+$/, '')}` : SITE_URL;
const today = new Date().toISOString().slice(0, 10);
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url><loc>${siteRoot}${path}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`
);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${siteRoot}/sitemap.xml\n`);

console.log(
  hashRouter
    ? '[prerender] adresses en /#/ : pages non générées'
    : `[prerender] ${paths.length} pages + 404.html`
);
