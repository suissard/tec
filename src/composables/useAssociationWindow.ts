import { shallowRef, watch, type ShallowRef } from 'vue';
import type { RouteLocationNormalizedLoaded } from 'vue-router';

import AssociationDetail from '@/components/AssociationDetail.vue';
import { useModal } from '@/composables/useModal';
import router, { routeNames, scrollLock } from '@/router';
import { useDataStore } from '@/stores/data';

/**
 * Fiche association en fenêtre : au clic depuis le site, l'adresse devient
 * celle de la fiche mais la page de départ reste affichée derrière. Ouverte
 * directement (Google, lien partagé, rechargement), la même adresse montre la
 * page complète.
 */

/** Page affichée derrière la fenêtre (`null` = pas de fenêtre). */
const background = shallowRef<RouteLocationNormalizedLoaded | null>(null);
/** La navigation en cours vient d'un clic « en fenêtre ». */
let requested = false;

/** À appeler juste après la navigation d'un `RouterLink` vers une fiche. */
export function requestAssociationWindow(): void {
  requested = true;
}

/** Relie fenêtre et adresse. À appeler une seule fois, dans `App.vue`. */
export function useAssociationWindow(): ShallowRef<RouteLocationNormalizedLoaded | null> {
  if (typeof window === 'undefined') return background;

  const dataStore = useDataStore();
  const { isOpen, open, close } = useModal();

  router.afterEach((to, from, failure) => {
    const asWindow = requested && !failure;
    requested = false;
    if (failure) return;

    const association =
      asWindow && to.name === routeNames.AssociationDetail
        ? dataStore.getAssociationBySlug(String(to.params.slug))
        : undefined;
    if (association) {
      background.value = from;
      scrollLock.active = true;
      open(AssociationDetail, {
        title: association.name,
        association,
        size: 'xl',
        inWindow: true,
      });
    } else if (background.value) {
      // Bouton « Précédent » du navigateur : la fenêtre se ferme avec l'adresse.
      scrollLock.active = to.fullPath === background.value.fullPath;
      background.value = null;
      close();
    }
  });

  // Fermeture (croix, Échap, bouton) : on revient à l'adresse de départ.
  watch(isOpen, (opened) => {
    if (!opened && background.value) router.back();
  });

  return background;
}
