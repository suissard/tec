import { createApp, createSSRApp, type App as VueApp } from 'vue';
import { createPinia, type Pinia } from 'pinia';

import App from './App.vue';
import { vReveal } from './directives/reveal';
import router from './router';

/**
 * Assemble l'application (navigateur et génération des pages).
 *
 * @param prerendered Le HTML existe déjà : Vue le reprend au lieu de le recréer
 */
export function createTecApp(prerendered: boolean): { app: VueApp; pinia: Pinia } {
  const app = prerendered ? createSSRApp(App) : createApp(App);
  const pinia = createPinia();
  app.use(pinia);
  app.use(router);
  app.directive('reveal', vReveal);
  return { app, pinia };
}
