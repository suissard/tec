<script setup lang="ts">
import { onMounted, ref } from 'vue';

import CookieBanner from '@/components/ui/CookieBanner.vue';
import ModalHost from '@/components/ui/ModalHost.vue';
import ToastHost from '@/components/ui/ToastHost.vue';
import { useAssociationWindow } from '@/composables/useAssociationWindow';
import { useCookieConsent } from '@/composables/useCookieConsent';
import { usePageSeo } from '@/composables/usePageSeo';
import DefaultLayout from '@/layouts/DefaultLayout.vue';
import { useDataStore } from '@/stores/data';

const { init } = useCookieConsent();
const dataStore = useDataStore();

/** Fenêtres et bannières : absentes du HTML généré, ajoutées dans le navigateur. */
const isMounted = ref(false);

usePageSeo();

/** Page gardée derrière une fiche association ouverte en fenêtre. */
const background = useAssociationWindow();

onMounted(() => {
  init();
  // Les pages sont générées à l'avance : la date du jour est celle du visiteur.
  dataStore.refreshToday();
  isMounted.value = true;
});
</script>

<template>
  <DefaultLayout>
    <RouterView v-slot="{ Component, route }" :route="background ?? undefined">
      <Transition name="fade" mode="out-in">
        <component :is="Component" :key="route.path" />
      </Transition>
    </RouterView>
  </DefaultLayout>

  <Teleport v-if="isMounted" to="body">
    <ModalHost />
    <ToastHost />
    <CookieBanner />
  </Teleport>
</template>
