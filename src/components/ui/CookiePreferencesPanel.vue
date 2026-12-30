<script setup lang="ts">
/**
 * Stub des préférences cookies (rendu dans la modale globale).
 * Aucun backend : le choix est persisté via `useCookieConsent` (localStorage).
 */
import { ref } from 'vue';

import BaseButton from '@/components/ui/BaseButton.vue';
import RichText from '@/components/ui/RichText.vue';
import { useCookieConsent } from '@/composables/useCookieConsent';
import { useModal } from '@/composables/useModal';
import { useAppStore } from '@/stores/app';
import { ui } from '@/utils/content';

const appStore = useAppStore();
const { status, accept, decline } = useCookieConsent();
const { close } = useModal();

const analyticsEnabled = ref(status.value === 'granted');

function acceptAll(): void {
  accept();
  close();
  appStore.showToast(ui.cookies.acceptedToast, 'success');
}

function declineAll(): void {
  decline();
  close();
  appStore.showToast(ui.cookies.declinedToast, 'info');
}

function savePreferences(): void {
  if (analyticsEnabled.value) {
    accept();
    appStore.showToast(ui.cookies.savedGrantedToast, 'success');
  } else {
    decline();
    appStore.showToast(ui.cookies.savedDeniedToast, 'info');
  }
  close();
}
</script>

<template>
  <div class="space-y-4">
    <p class="text-sm text-gray-300">
      {{ ui.cookies.intro }}
    </p>

    <ul class="space-y-3">
      <li class="flex items-start justify-between gap-4 rounded-xl border border-white/10 p-3">
        <div>
          <p class="text-sm font-medium text-white">{{ ui.cookies.technicalTitle }}</p>
          <p class="text-xs text-gray-400">
            {{ ui.cookies.technicalText }}
          </p>
        </div>
        <span class="text-xs text-gray-500 uppercase shrink-0">{{ ui.cookies.required }}</span>
      </li>

      <li class="flex items-start justify-between gap-4 rounded-xl border border-white/10 p-3">
        <div>
          <label for="cookie-analytics" class="text-sm font-medium text-white cursor-pointer"
            >{{ ui.cookies.analyticsTitle }}</label
          >
          <p class="text-xs text-gray-400">
            {{ ui.cookies.analyticsText }}
          </p>
        </div>
        <input
          id="cookie-analytics"
          v-model="analyticsEnabled"
          type="checkbox"
          class="mt-1 h-4 w-4 accent-brand-red shrink-0 cursor-pointer"
        />
      </li>
    </ul>

    <p class="text-xs text-gray-500">
      <RichText :text="ui.cookies.details" />
    </p>

    <div class="flex flex-wrap gap-3 pt-2 border-t border-white/10">
      <BaseButton variant="primary" size="sm" @click="acceptAll">{{ ui.cookies.acceptAll }}</BaseButton>
      <BaseButton variant="outline" size="sm" @click="declineAll">{{ ui.cookies.declineAll }}</BaseButton>
      <BaseButton variant="ghost" size="sm" @click="savePreferences">{{ ui.cookies.save }}</BaseButton>
    </div>
  </div>
</template>
