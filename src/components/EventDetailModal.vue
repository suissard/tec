<script setup lang="ts">
/**
 * Fiche détaillée d'un événement (contenu de la modale globale, size `xl`).
 * Statut, dates, lieu, jauge de places et inscription externe.
 */
import { computed } from 'vue';

import { useModal } from '@/composables/useModal';
import { useDataStore } from '@/stores/data';
import { IMAGE_PLACEHOLDER } from '@/utils/constants';
import { format, plural, ui } from '@/utils/content';
import { formatDateLong, resolveEventStatus } from '@/utils/helpers';
import { publicUrl } from '@/utils/paths';
import type { EventItem, EventStatus } from '@/types';

interface Props {
  /** Événement détaillé */
  event: EventItem;
  /** Titre affiché dans l'en-tête de `ModalHost` (prop absorbée) */
  title?: string;
  /** Taille de la modale (pilotée par `ModalHost`, absorbée ici) */
  size?: 'md' | 'xl';
}

const props = withDefaults(defineProps<Props>(), {
  title: undefined,
  size: 'xl',
});

const dataStore = useDataStore();
const { close } = useModal();

const STATUS_CLASSES: Record<EventStatus, string> = {
  open: 'bg-[#0b2a20] text-emerald-400 border-emerald-500/40',
  full: 'bg-[#33260c] text-amber-400 border-amber-500/40',
  cancelled: 'bg-[#351019] text-rose-400 border-rose-500/40',
  past: 'bg-[#26262b] text-gray-300 border-white/20',
};

const status = computed<EventStatus>(() => resolveEventStatus(props.event));

/** Logo de l'organisateur, utilisé quand l'événement n'a pas d'image. */
const organizerLogo = computed(() =>
  props.event.image ? undefined : dataStore.getOrganizerLogo(props.event)
);

/** Image de couverture avec repli sur le placeholder TEC. */
const imageUrl = computed(() =>
  publicUrl(props.event.image ?? organizerLogo.value?.src ?? IMAGE_PLACEHOLDER)
);

/** Date (ou période) complète de l'événement. */
const dateLabel = computed(() =>
  props.event.endDate
    ? format(ui.events.period, {
        start: formatDateLong(props.event.date),
        end: formatDateLong(props.event.endDate),
      })
    : formatDateLong(props.event.date)
);

/** Durée en jours (mémorisée entre les dates de début et de fin). */
const durationLabel = computed(() => {
  if (!props.event.endDate) return '';
  const start = new Date(props.event.date).getTime();
  const end = new Date(props.event.endDate).getTime();
  const days = Math.round((end - start) / 86_400_000) + 1;
  return plural(Math.max(1, days), ui.events.durationDays);
});

/** Places restantes — `null` si la jauge n'est pas renseignée. */
const remainingSeats = computed<number | null>(() => {
  const { maxParticipants, currentParticipants } = props.event;
  if (typeof maxParticipants !== 'number' || typeof currentParticipants !== 'number') {
    return null;
  }
  return Math.max(0, maxParticipants - currentParticipants);
});

/** URL d'inscription (repli sur `url` de l'événement). */
const registrationUrl = computed(() => props.event.registrationUrl ?? props.event.url ?? '');

/** L'inscription est ouverte : lien renseigné, places disponibles, événement actif. */
const canRegister = computed(
  () =>
    registrationUrl.value.length > 0 &&
    status.value !== 'cancelled' &&
    status.value !== 'past' &&
    (remainingSeats.value === null || remainingSeats.value > 0)
);

/** Repli sur le placeholder si le visuel du JSON est introuvable. */
function onImageError(event: Event): void {
  const img = event.target as HTMLImageElement;
  if (img.src !== IMAGE_PLACEHOLDER) {
    img.src = IMAGE_PLACEHOLDER;
  }
}

/** Ouvre le formulaire d'inscription externe dans un nouvel onglet. */
function register(): void {
  if (!canRegister.value) return;
  window.open(registrationUrl.value, '_blank', 'noopener,noreferrer');
}
</script>

<template>
  <div class="space-y-5">
    <!-- Visuel + badge statut -->
    <div class="relative aspect-video overflow-hidden rounded-2xl">
      <img
        :src="imageUrl"
        :alt="format(ui.events.imageAlt, { title: event.title })"
        class="h-full w-full"
        :class="
          organizerLogo
            ? [
                'object-contain p-8 bg-gradient-to-br',
                organizerLogo.onDark ? 'from-[#1b2236] to-[#0e1322]' : 'from-white to-[#dcdcdc]',
              ]
            : 'object-cover'
        "
        @error="onImageError"
      />
      <span
        class="absolute left-4 top-4 rounded-full border px-3 py-1 text-[11px] font-rajdhani font-bold uppercase tracking-wider"
        :class="STATUS_CLASSES[status]"
      >
        {{ ui.events.status[status] }}
      </span>
    </div>

    <div>
      <h3 class="font-bebas text-2xl sm:text-3xl text-white leading-tight">{{ event.title }}</h3>
      <p class="mt-1 text-xs uppercase tracking-wider text-brand-red-light">
        {{ event.category }}
      </p>
    </div>

    <!-- Informations pratiques -->
    <dl class="grid gap-3 sm:grid-cols-2">
      <div class="rounded-xl border border-brand-card-border bg-white/[0.03] p-4">
        <dt class="text-[11px] uppercase tracking-wider text-gray-500">{{ ui.events.date }}</dt>
        <dd class="mt-1 text-sm text-gray-100">
          🗓 {{ dateLabel }}
          <span v-if="event.time" class="block">🕒 {{ event.time }}</span>
          <span v-if="durationLabel" class="block text-xs text-gray-400">
            {{ format(ui.events.duration, { duration: durationLabel }) }}
          </span>
        </dd>
      </div>
      <div class="rounded-xl border border-brand-card-border bg-white/[0.03] p-4">
        <dt class="text-[11px] uppercase tracking-wider text-gray-500">{{ ui.events.location }}</dt>
        <dd class="mt-1 text-sm text-gray-100">
          📍 {{ event.location ?? ui.events.defaultLocation }}
        </dd>
      </div>
      <div class="rounded-xl border border-brand-card-border bg-white/[0.03] p-4">
        <dt class="text-[11px] uppercase tracking-wider text-gray-500">{{ ui.events.organizer }}</dt>
        <dd class="mt-1 text-sm text-gray-100">🎯 {{ event.organizer }}</dd>
      </div>
      <div class="rounded-xl border border-brand-card-border bg-white/[0.03] p-4">
        <dt class="text-[11px] uppercase tracking-wider text-gray-500">{{ ui.events.seats }}</dt>
        <dd class="mt-1 text-sm text-gray-100">
          <template v-if="remainingSeats !== null">
            {{
              format(ui.events.registered, {
                current: event.currentParticipants ?? 0,
                max: event.maxParticipants ?? 0,
              })
            }}
            <span class="block text-xs text-gray-400">
              {{
                remainingSeats > 0
                  ? format(ui.events.seatsLeft, { count: remainingSeats })
                  : ui.events.noSeats
              }}
            </span>
          </template>
          <template v-else-if="event.maxParticipants">
            {{ format(ui.events.seatsTotal, { max: event.maxParticipants }) }}
          </template>
          <template v-else>{{ ui.events.unlimitedSeats }}</template>
        </dd>
      </div>
    </dl>

    <!-- Description -->
    <section :aria-label="ui.events.descriptionLabel">
      <h4 class="font-rajdhani text-sm font-bold uppercase tracking-wider text-gray-300">
        {{ ui.events.programTitle }}
      </h4>
      <p class="mt-2 text-sm text-gray-400 leading-relaxed">{{ event.description }}</p>
    </section>

    <!-- Actions -->
    <div class="flex flex-wrap gap-3 border-t border-brand-card-border pt-5">
      <button
        v-if="canRegister"
        type="button"
        class="inline-flex items-center justify-center rounded-xl bg-brand-red px-6 py-2.5 text-sm font-rajdhani font-bold uppercase tracking-wider text-white glow-red-sm hover:bg-brand-red-hover transition-colors focus-visible:outline-none"
        :aria-label="format(ui.events.registerTo, { title: event.title })"
        @click="register()"
      >
        {{ ui.events.register }}
      </button>
      <RouterLink
        v-else
        to="/contact"
        class="inline-flex items-center justify-center rounded-xl border border-brand-red/60 px-6 py-2.5 text-sm font-rajdhani font-bold uppercase tracking-wider text-brand-red-light hover:bg-brand-red/10 transition-colors focus-visible:outline-none"
        @click="close()"
      >
        {{ ui.events.askInfo }}
      </RouterLink>
      <button
        type="button"
        class="rounded-xl border border-brand-card-border px-6 py-2.5 text-sm font-rajdhani font-bold uppercase tracking-wider text-gray-300 hover:text-white hover:border-brand-red/60 transition-colors focus-visible:outline-none"
        @click="close()"
      >
        {{ ui.common.close }}
      </button>
    </div>
  </div>
</template>
