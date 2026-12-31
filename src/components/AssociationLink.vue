<script setup lang="ts">
/**
 * Lien vers une fiche association : s'ouvre en fenêtre au clic, reste un vrai
 * lien pour Google, le partage et l'ouverture dans un nouvel onglet.
 */
import { requestAssociationWindow } from '@/composables/useAssociationWindow';
import { routeNames } from '@/router';

interface Props {
  /** Identifiant de l'association */
  slug: string;
}
defineProps<Props>();

function onClick(event: MouseEvent, navigate: (event: MouseEvent) => unknown): void {
  navigate(event);
  // Ctrl + clic, clic molette… : le navigateur ouvre la page complète.
  if (event.defaultPrevented) requestAssociationWindow();
}
</script>

<template>
  <RouterLink
    v-slot="{ href, navigate }"
    :to="{ name: routeNames.AssociationDetail, params: { slug } }"
    custom
  >
    <a :href="href" @click="onClick($event, navigate)"><slot /></a>
  </RouterLink>
</template>
