<script setup lang="ts">
/**
 * Panneau tarifs d'adhésion (maquette 2026) : membres individuels (1 €),
 * membres sympathisants (5 €) et entités morales (50 €) avec leurs avantages.
 * L'inscription et le paiement se font sur Yapla, via un bouton unique sous les formules.
 */
import { pages } from '@/utils/content';
import { toLink } from '@/utils/navigation';
import { publicUrl } from '@/utils/paths';

/** Formules et avantages (`pages.adhesion.pricing` de `content.json`). */
const pricing = pages.adhesion.pricing;

/** Liens et textes Yapla (`pages.adhesion.yapla`). */
const yapla = pages.adhesion.yapla;
</script>

<template>
  <section class="max-w-6xl mx-auto px-4 pt-6" aria-labelledby="pricing-title">
    <div class="pricing tec-panel">
      <img :src="publicUrl('/media/tec-bandeau.svg')" alt="" class="pricing__bandeau" aria-hidden="true" />
      <img :src="publicUrl('/media/tec-logo-only-croix.svg')" alt="" class="pricing__croix" aria-hidden="true" />
      <h2 id="pricing-title" class="relative font-bebas text-5xl text-center text-[#141414]">{{ pricing.title }}</h2>

      <div class="relative mt-6 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
        <article v-for="offer in pricing.offers" :key="offer.price" class="offer">
          <header class="text-center">
            <p class="font-bebas text-5xl text-brand-red">{{ offer.price }}</p>
            <h3 class="font-bebas text-2xl leading-tight text-[#141414]"><template v-for="(line, index) in offer.title" :key="index"><br v-if="index > 0" />{{ line }}</template></h3>
          </header>
          <p v-if="offer.note" class="mt-4 border-l-4 border-brand-red bg-white/40 px-3 py-2 text-sm text-[#1d1d1d]">
            {{ offer.note.text }}
            <RouterLink
              :to="toLink(offer.note.link).to"
              class="font-bold underline underline-offset-4 hover:text-brand-red"
              >{{ offer.note.link.label }}</RouterLink
            >
          </p>
          <ul class="mt-6 space-y-4 text-xs uppercase text-[#1d1d1d]">
            <li v-for="group in offer.groups" :key="group.title">
              <p class="font-bold">▪ {{ group.title }}</p>
              <ul class="mt-1 ml-6 list-disc space-y-0.5">
                <li v-for="item in group.items" :key="item">{{ item }}</li>
              </ul>
            </li>
          </ul>
        </article>
      </div>

      <div class="relative mt-10 border-t border-black/15 pt-6 text-center text-sm text-[#1d1d1d]">
        <a
          :href="yapla.joinUrl"
          data-stat="clic/adhesion/adherer"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-red mb-6 px-10! py-4! text-xl! md:px-16! md:py-5! md:text-2xl!"
          :aria-label="yapla.joinLabel"
          >{{ yapla.joinButton }}</a
        >
        <p class="font-bold">{{ yapla.period }}</p>
        <p class="mt-1">{{ yapla.notice }}</p>
        <p class="mt-3">
          {{ yapla.memberQuestion }}
          <a
            :href="yapla.memberUrl"
            data-stat="clic/adhesion/espace-membre"
            target="_blank"
            rel="noopener noreferrer"
            class="font-bold underline underline-offset-4 hover:text-brand-red"
            >{{ yapla.memberLink }}</a
          >
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.pricing {
  position: relative;
  overflow: hidden;
  padding: 2.5rem 2rem 2.5rem;
  background: rgba(190, 190, 190, 0.55);
}
/* Bandeau rouge + croix TEC en haut à gauche (maquette) */
.pricing__bandeau {
  position: absolute;
  top: 0;
  left: 0;
  width: 215px;
  height: auto;
  pointer-events: none;
}
.pricing__croix {
  position: absolute;
  top: 14px;
  left: 14px;
  width: 92px;
  height: auto;
  pointer-events: none;
  animation: croix-in 0.8s ease-out both;
}
@keyframes croix-in {
  from {
    opacity: 0;
    transform: rotate(-20deg) scale(0.8);
  }
}
.offer {
  transition: transform 0.25s;
}
.offer:hover {
  transform: translateY(-3px);
}
@media (max-width: 767px) {
  .pricing__bandeau {
    width: 160px;
    opacity: 0.5;
  }
  .pricing__croix {
    width: 70px;
    opacity: 0.6;
  }
}
</style>
