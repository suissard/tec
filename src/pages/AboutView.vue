<script setup lang="ts">
/**
 * Page « Qui sommes-nous ? » — présentation du collectif :
 * mission, bureau, partenaires et chiffres clés.
 */
import { computed, onMounted } from 'vue';

import HeroSection from '@/components/HeroSection.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import type { CarouselItem } from '@/components/ui/ImageCarousel.vue';
import StatsCounter, { type StatItem } from '@/components/StatsCounter.vue';
import { useAppStore } from '@/stores/app';
import { useDataStore } from '@/stores/data';
import { LOGO_PLACEHOLDER } from '@/utils/constants';
import { format, pages, ui } from '@/utils/content';
import { toLink } from '@/utils/navigation';
import { publicUrl } from '@/utils/paths';

/** Textes de la page (`pages.about` de `content.json`) : équipe, partenaires… */
const texts = pages.about;
const TEAM = texts.team.members;
const joinButton = toLink(texts.team.join.button);
const PARTNERS: CarouselItem[] = texts.partners.logos;

const dataStore = useDataStore();
const appStore = useAppStore();

/** Chiffres clés du réseau (compteurs animés). */
const stats = computed<StatItem[]>(() => [
  { value: dataStore.associations.length, label: texts.stats.associations },
  { value: dataStore.getUpcomingEvents().length, label: texts.stats.upcomingEvents },
  { value: texts.stats.volunteersCount, label: texts.stats.volunteers },
]);

/** Repli visuel si la photo de l'équipe est absente (404). */
function onPhotoError(event: Event): void {
  const img = event.target as HTMLImageElement;
  if (img.src !== LOGO_PLACEHOLDER) {
    img.src = LOGO_PLACEHOLDER;
  }
}

onMounted(async () => {
  appStore.setLoading(true);
  try {
    await dataStore.loadAll();
    if (dataStore.error) {
      appStore.showToast(ui.common.loadError, 'error');
    }
  } catch {
    appStore.showToast(ui.common.loadError, 'error');
  } finally {
    appStore.setLoading(false);
  }
});
</script>

<template>
  <div>
    <HeroSection v-bind="texts.hero" />

    <!-- Mission -->
    <section class="max-w-6xl mx-auto px-4 py-10 md:py-14" aria-labelledby="about-mission">
      <div class="glass-card rounded-3xl p-8 md:p-12">
        <p class="font-rajdhani text-xs font-bold uppercase tracking-[0.25em] text-brand-red-light">
          {{ texts.mission.eyebrow }}
        </p>
        <h2 id="about-mission" class="mt-2 font-bebas text-3xl md:text-4xl text-white">
          {{ texts.mission.title }}
        </h2>
        <p class="mt-4 max-w-3xl text-sm md:text-base text-gray-400 leading-relaxed">
          {{ texts.mission.text }}
        </p>
        <ul class="mt-3 max-w-3xl space-y-2 text-sm md:text-base text-gray-400 leading-relaxed">
          <li v-for="goal in texts.mission.goals" :key="goal" class="flex gap-3">
            <span class="font-bold text-brand-red-light" aria-hidden="true">–</span>
            <span>{{ goal }}</span>
          </li>
        </ul>
        <p class="mt-4 max-w-3xl text-sm md:text-base text-gray-400 leading-relaxed">
          {{ texts.mission.closing }}
        </p>
      </div>
    </section>

    <!-- Équipe -->
    <section class="max-w-6xl mx-auto px-4 py-10 md:py-14" aria-labelledby="about-team">
      <p class="font-rajdhani text-xs font-bold uppercase tracking-[0.25em] text-brand-red-light">
        {{ texts.team.eyebrow }}
      </p>
      <h2 id="about-team" class="mt-1 font-bebas text-3xl md:text-4xl text-white">{{ texts.team.title }}</h2>

      <div class="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="member in TEAM"
          :key="member.name"
          class="glass-card rounded-2xl p-6 text-center"
        >
          <img
            :src="publicUrl(member.photo)"
            :alt="format(ui.about.portraitAlt, { name: member.name })"
            loading="lazy"
            class="mx-auto h-28 w-28 rounded-full bg-white/5 object-cover"
            @error="onPhotoError"
          />
          <h3 class="mt-4 font-bebas text-xl text-white">{{ member.name }}</h3>
          <p class="text-xs uppercase tracking-wider text-brand-red-light">{{ member.role }}</p>
          <p class="mt-3 text-sm font-semibold text-gray-200">{{ member.bio }}</p>
          <blockquote v-if="member.quote" class="mt-3 text-sm italic leading-relaxed text-gray-400">
            «&nbsp;{{ member.quote }}&nbsp;»
          </blockquote>
        </article>
      </div>

      <div class="mt-8 text-center">
        <p class="text-sm md:text-base text-gray-400">{{ texts.team.join.text }}</p>
        <BaseButton class="mt-4" variant="primary" size="lg" :to="joinButton.to">{{
          joinButton.label
        }}</BaseButton>
      </div>
    </section>

    <!-- Partenaires -->
    <section
      class="bg-brand-card-bg/40 border-y border-brand-card-border"
      aria-labelledby="about-partners"
    >
      <div class="max-w-6xl mx-auto px-4 py-10 md:py-14">
        <p class="font-rajdhani text-xs font-bold uppercase tracking-[0.25em] text-brand-red-light">
          {{ texts.partners.eyebrow }}
        </p>
        <h2 id="about-partners" class="mt-1 font-bebas text-3xl md:text-4xl text-white">
          {{ texts.partners.title }}
        </h2>
        <ul class="mt-6 grid gap-6 sm:grid-cols-2" :aria-label="ui.about.partnersCarousel">
          <li v-for="partner in PARTNERS" :key="partner.alt">
            <component
              :is="partner.href ? 'a' : 'div'"
              :href="partner.href"
              :target="partner.href ? '_blank' : undefined"
              :rel="partner.href ? 'noopener' : undefined"
              :data-stat="`clic/partenaire/${partner.alt.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`"
              class="glass-card flex h-full flex-col items-center justify-center gap-4 rounded-2xl p-6"
            >
              <img
                :src="publicUrl(partner.src)"
                :alt="partner.alt"
                class="h-28 max-w-[75%] object-contain"
                loading="lazy"
              />
              <span v-if="partner.label" class="text-center text-sm text-gray-400">
                {{ partner.label }}
              </span>
            </component>
          </li>
        </ul>
      </div>
    </section>

    <!-- Chiffres clés -->
    <StatsCounter :stats="stats" />
  </div>
</template>
