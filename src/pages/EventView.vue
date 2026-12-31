<script setup lang="ts">
/**
 * Page d'un événement (`/evenements/<id>/`) : fil d'Ariane et fiche détaillée.
 * Identifiant inconnu : page introuvable.
 */
import { computed, onMounted } from 'vue';

import EventDetail from '@/components/EventDetail.vue';
import Breadcrumb from '@/components/ui/Breadcrumb.vue';
import NotFoundView from '@/pages/NotFoundView.vue';
import { routeNames } from '@/router';
import { useDataStore } from '@/stores/data';
import { ui } from '@/utils/content';

interface Props {
  /** Identifiant dans l'adresse */
  slug: string;
}
const props = defineProps<Props>();

const dataStore = useDataStore();
const item = computed(() => dataStore.getEventBySlug(props.slug));

onMounted(() => dataStore.loadAll());
</script>

<template>
  <section v-if="item" class="mx-auto max-w-4xl px-4 py-10 md:py-14">
    <Breadcrumb
      :parent="{ label: ui.events.breadcrumb, to: { name: routeNames.Events } }"
      :current="item.title"
    />
    <div class="glass-card mt-5 p-5 md:p-8">
      <EventDetail :event="item" />
    </div>
    <div class="mt-8 text-center">
      <RouterLink :to="{ name: routeNames.Events }" class="btn-outline-red">{{ ui.events.backToList }}</RouterLink>
    </div>
  </section>
  <NotFoundView v-else-if="dataStore.isLoaded || dataStore.error" />
</template>
