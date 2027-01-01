import { computed, type ComputedRef, type Ref } from 'vue';

import { useLocalStorage } from '@/composables/useLocalStorage';
import { COOKIE_CONSENT_STORAGE_KEY } from '@/utils/constants';
import type { CookieConsentStatus } from '@/types';
import { startStats, stopStats } from '@/utils/stats';

/** Contrôleur retourné par {@link useCookieConsent}. */
export interface CookieConsentController {
  /** Consentement actuel ('pending' tant que l'utilisateur n'a pas choisi) */
  status: Ref<CookieConsentStatus>;
  /** Vrai tant que la bannière doit être affichée */
  needsConsent: ComputedRef<boolean>;
  /** Vrai si l'utilisateur a accepté (autorise les statistiques) */
  hasAccepted: ComputedRef<boolean>;
  /** Accepte, persiste le consentement et démarre les statistiques */
  accept: () => void;
  /** Refuse, persiste le choix et arrête les statistiques */
  decline: () => void;
  /** Lit le consentement stocké et démarre les statistiques si déjà accordé */
  init: () => void;
}

/**
 * État partagé (singleton) du consentement cookies.
 */
const { value: status } = useLocalStorage<CookieConsentStatus>(
  COOKIE_CONSENT_STORAGE_KEY,
  'pending'
);

const needsConsent = computed(() => status.value === 'pending');
const hasAccepted = computed(() => status.value === 'granted');

/**
 * Gère le consentement cookies (bannière RGPD + persistance localStorage).
 * Les statistiques ne sont chargées que si le consentement est `granted`.
 *
 * Usage : `cookieConsent.init()` au montage de l'app (App.vue).
 *
 * @returns `{ status, needsConsent, hasAccepted, accept, decline, init }`
 * @example
 * const { init, needsConsent } = useCookieConsent();
 * onMounted(init); // démarre les statistiques si déjà accordé
 */
export function useCookieConsent(): CookieConsentController {
  function accept(): void {
    status.value = 'granted';
    startStats();
  }

  function decline(): void {
    status.value = 'denied';
    stopStats();
  }

  function init(): void {
    if (typeof document === 'undefined') return;
    if (status.value === 'granted') startStats();
  }

  return { status, needsConsent, hasAccepted, accept, decline, init };
}
