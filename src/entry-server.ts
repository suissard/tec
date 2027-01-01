/**
 * Point d'entrée utilisé à la construction du site pour générer une page HTML
 * complète par adresse (cf. `scripts/prerender.mjs`). Ne part pas en ligne.
 */
import { renderToString } from 'vue/server-renderer';

import { createTecApp } from './createTecApp';
import router from './router';
import { useDataStore } from './stores/data';
import type { NewsItem } from './types';
import type { SeoData } from './utils/pageSeo';
import { pageSeo, renderHead, scriptJson } from './utils/pageSeo';

export { SITE_URL } from './utils/pageSeo';

/** Page générée. */
export interface RenderedPage {
  /** Contenu de `#app` */
  html: string;
  /** Balises de référencement */
  head: string;
  /** Données reprises par l'application au chargement */
  state: string;
}

/** Adresses à générer : pages du site, puis une fiche par association et événement. */
export function listPaths({ associations, events }: SeoData): string[] {
  const pages = router
    .getRoutes()
    .map(({ path }) => path)
    .filter((path) => !path.includes(':'));
  return [
    ...pages,
    ...associations.map(({ id }) => `/associations/${id}/`),
    ...events.map(({ id }) => `/evenements/${id}/`),
  ];
}

/** Données des pages générées. */
export interface RenderData extends SeoData {
  news: readonly NewsItem[];
}

export async function render(path: string, data: RenderData): Promise<RenderedPage> {
  const { app, pinia } = createTecApp(true);
  const store = useDataStore(pinia);
  store.associations = [...data.associations];
  store.events = [...data.events];
  store.news = [...data.news];
  // Seules les actualités affichées sur l'accueil partent dans la page.
  store.news = store.getLatestNews(3);

  await router.push(path);
  await router.isReady();

  return {
    html: await renderToString(app),
    head: renderHead(pageSeo(router.currentRoute.value, data)),
    state: scriptJson({ data: pinia.state.value.data }),
  };
}
