<script setup lang="ts">
/**
 * Page « Nos services » — prestations proposées par TEC
 * (animation, tournoi, sensibilisation) et invitation à prendre contact.
 */
import HeroSection from '@/components/HeroSection.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import { pages } from '@/utils/content';
import { toLink } from '@/utils/navigation';

/** Textes de la page (`pages.services` de `content.json`). */
const texts = pages.services;
const contactButton = toLink(texts.contact.button);
</script>

<template>
  <div>
    <HeroSection v-bind="texts.hero" />

    <!-- Prestations -->
    <section class="max-w-6xl mx-auto px-4 py-10 md:py-14 grid gap-6 lg:grid-cols-2">
      <article
        v-for="service in texts.items"
        :id="service.id"
        :key="service.id"
        class="glass-card flex flex-col rounded-3xl p-8"
        :class="{ 'lg:col-span-2': service.themes }"
        :aria-labelledby="`service-${service.id}`"
      >
        <svg
          class="h-10 w-10 text-brand-red"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <template v-if="service.icon === 'gamepad'">
            <rect x="2" y="7" width="20" height="11" rx="5" />
            <path d="M7 10.5v4M5 12.5h4" />
            <circle cx="15.5" cy="11.5" r=".8" />
            <circle cx="17.5" cy="13.5" r=".8" />
          </template>
          <template v-else-if="service.icon === 'trophy'">
            <path d="M8 4h8v6a4 4 0 0 1-8 0V4zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4" />
            <path d="M12 14v4M8 20h8M10 18h4" />
          </template>
          <template v-else>
            <path d="M4 5h16v11H11l-5 4v-4H4z" />
            <path d="M8 9h8M8 12h5" />
          </template>
        </svg>
        <h2 :id="`service-${service.id}`" class="mt-4 font-bebas text-3xl text-white">
          {{ service.title }}
        </h2>
        <p v-if="service.text" class="mt-3 text-sm md:text-base text-gray-400 leading-relaxed">
          {{ service.text }}
        </p>
        <ul
          v-if="service.points"
          class="mt-4 mb-6 space-y-2 text-sm md:text-base text-gray-400 leading-relaxed"
        >
          <li v-for="point in service.points" :key="point" class="flex gap-3">
            <span class="font-bold text-brand-red-light" aria-hidden="true">–</span>
            <span>{{ point }}</span>
          </li>
        </ul>
        <div v-if="service.themes" class="mt-6 mb-8 grid gap-x-10 gap-y-8 md:grid-cols-2">
          <section v-for="(theme, index) in service.themes" :key="theme.title">
            <h3 class="font-rajdhani text-lg font-bold text-white">
              <span class="text-brand-red-light">{{ index + 1 }}.</span> {{ theme.title }}
            </h3>
            <ul class="mt-3 space-y-3 text-sm text-gray-400 leading-relaxed">
              <li v-for="point in theme.points" :key="point.text" class="flex gap-3">
                <span class="font-bold text-brand-red-light" aria-hidden="true">–</span>
                <span>
                  <strong class="text-gray-200">{{ point.title }} : </strong>{{ point.text }}
                </span>
              </li>
            </ul>
          </section>
        </div>
        <p class="mt-auto border-t border-brand-card-border pt-4 text-sm text-gray-400">
          <strong class="text-gray-200">{{ texts.audienceLabel }}</strong> {{ service.audience }}
        </p>
      </article>
    </section>

    <!-- Prise de contact -->
    <section class="max-w-6xl mx-auto px-4 pb-14 text-center">
      <h2 class="font-bebas text-3xl md:text-4xl text-white">{{ texts.contact.title }}</h2>
      <p class="mx-auto mt-3 max-w-2xl text-sm md:text-base text-gray-400 leading-relaxed">
        {{ texts.contact.text }}
      </p>
      <BaseButton class="mt-6" variant="primary" size="lg" :to="contactButton.to">
        {{ contactButton.label }}
      </BaseButton>
    </section>
  </div>
</template>
