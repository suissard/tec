<script setup lang="ts">
/**
 * Fil d'Ariane des fiches (Accueil / Liste / Fiche), repris par Google dans
 * ses résultats (même contenu que le `BreadcrumbList` de `utils/pageSeo`).
 */
import type { RouteLocationRaw } from 'vue-router';

import { routeNames } from '@/router';
import { ui } from '@/utils/content';

interface Props {
  /** Page liste parente */
  parent: { label: string; to: RouteLocationRaw };
  /** Nom de la fiche affichée */
  current: string;
}
defineProps<Props>();
</script>

<template>
  <nav :aria-label="ui.common.breadcrumbNav" class="text-xs text-[#4a4a4a]">
    <ol class="flex flex-wrap items-center gap-x-2 gap-y-1">
      <li>
        <RouterLink :to="{ name: routeNames.Home }" class="hover:text-brand-red hover:underline">{{ ui.common.home }}</RouterLink>
      </li>
      <li aria-hidden="true">/</li>
      <li>
        <RouterLink :to="parent.to" class="hover:text-brand-red hover:underline">{{ parent.label }}</RouterLink>
      </li>
      <li aria-hidden="true">/</li>
      <li aria-current="page" class="font-semibold text-[#141414]">{{ current }}</li>
    </ol>
  </nav>
</template>
