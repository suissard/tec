import { nextTick } from 'vue';

import { createTecApp } from './createTecApp';
import router from './router';
import { hydration } from './utils/hydration';

import './assets/css/main.css';

// En ligne, chaque page est livrée déjà remplie (cf. `scripts/prerender.mjs`) ;
// en développement, `#app` est vide et l'application part de zéro.
const prerendered = Boolean(document.querySelector('#app')?.firstElementChild);
const { app, pinia } = createTecApp(prerendered);

if (prerendered) {
  const state = document.getElementById('tec-state')?.textContent;
  if (state) pinia.state.value = JSON.parse(state);
  hydration.active = true;
  void router.isReady().then(async () => {
    app.mount('#app');
    await nextTick();
    hydration.active = false;
  });
} else {
  app.mount('#app');
}
