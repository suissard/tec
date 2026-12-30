<script setup lang="ts">
/**
 * Page Adhésion : les trois formules du réseau (1 € membre individuel, 5 €
 * sympathisant, 50 € entité morale). L'inscription et le paiement se font sur
 * Yapla (liens dans `pages.adhesion.yapla` de `content.json`).
 */
import AdhesionPricing from '@/components/AdhesionPricing.vue';
import HeroSection from '@/components/HeroSection.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import { pages } from '@/utils/content';
import { toLink } from '@/utils/navigation';

/** Textes de la page (`pages.adhesion` de `content.json`). */
const texts = pages.adhesion;
const helpPrimary = toLink(texts.help.primaryButton);
const helpSecondary = toLink(texts.help.secondaryButton);
</script>

<template>
  <div>
    <HeroSection v-bind="texts.hero" />
    <AdhesionPricing />

    <section class="max-w-6xl mx-auto px-4 py-10 md:py-14" aria-labelledby="adhesion-help">
      <p class="font-rajdhani text-xs font-bold uppercase tracking-[0.25em] text-brand-red-light">
        {{ texts.help.eyebrow }}
      </p>
      <h2 id="adhesion-help" class="mt-1 font-bebas text-3xl md:text-4xl text-white">
        {{ texts.help.title }}
      </h2>
      <p class="mt-3 max-w-2xl text-sm text-gray-400">{{ texts.help.text }}</p>
      <div class="mt-6 flex flex-wrap gap-4">
        <BaseButton variant="primary" :to="helpPrimary.to">{{ helpPrimary.label }}</BaseButton>
        <BaseButton variant="outline" :to="helpSecondary.to">{{ helpSecondary.label }}</BaseButton>
      </div>
    </section>
  </div>
</template>
