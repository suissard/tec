import { watchEffect } from 'vue';
import { useRoute } from 'vue-router';

import { useDataStore } from '@/stores/data';
import { jsonLdGraph, metaTags, pageSeo, type PageSeo } from '@/utils/pageSeo';
import { injectJsonLd, removeJsonLd } from '@/utils/seo';

/** Crée ou met à jour une balise `<meta>` dans le `<head>`. */
function upsertMeta(attribute: 'name' | 'property', key: string, value: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', value);
}

/** Applique le référencement d'une page au document affiché. */
export function applyPageSeo(seo: PageSeo): void {
  document.title = seo.title;
  metaTags(seo).forEach((tag) => upsertMeta(...tag));

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (seo.noindex) {
    canonical?.remove();
  } else {
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = seo.url;
  }

  const graph = jsonLdGraph(seo);
  if (graph) injectJsonLd('page', graph);
  else removeJsonLd('page');
}

/** Tient à jour titre, description et données structurées au fil de la navigation. */
export function usePageSeo(): void {
  if (typeof document === 'undefined') return;
  const route = useRoute();
  const dataStore = useDataStore();
  watchEffect(() => {
    // Route pas encore résolue au tout premier rendu
    if (route.matched.length === 0) return;
    applyPageSeo(pageSeo(route, dataStore));
  });
}
