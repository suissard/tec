<script setup lang="ts">
/**
 * Pied de page (maquette 2026) : logo + mission, liens rapides, réseaux sociaux,
 * contact, puis barre rouge copyright / mentions légales.
 */
import { computed } from 'vue';

import { useDataStore } from '@/stores/data';
import { content, layout, ui } from '@/utils/content';
import { toLink } from '@/utils/navigation';
import { publicUrl } from '@/utils/paths';
import { SOCIAL_NETWORKS } from '@/utils/socials';

const dataStore = useDataStore();
const currentYear = computed(() => dataStore.today.slice(0, 4));

/** Textes et liens du pied de page (`layout.footer` de `content.json`). */
const footer = layout.footer;

/** Réseaux sociaux (`site.socials`) ; icônes communes avec les fiches des associations. */
const socialLinks = content.site.socials;

const quickLinks = footer.quickLinks.map(toLink);
const legalLinks = footer.legalLinks.map(toLink);
</script>

<template>
  <footer class="bg-[#232323] text-white text-sm">
    <div class="max-w-6xl mx-auto px-4 py-10 grid gap-8 md:grid-cols-[1fr_auto_1.2fr_auto] md:divide-x md:divide-white/70">
      <!-- Identité -->
      <div class="flex items-center gap-5 md:pr-8">
        <RouterLink to="/" :aria-label="ui.common.homeLink" class="shrink-0 transition-transform hover:scale-105">
          <img :src="publicUrl('/media/logo-clair.svg')" :alt="ui.common.logoAlt" class="h-16 w-auto" width="120" height="64" loading="lazy" />
        </RouterLink>
        <p class="text-xs leading-relaxed text-white/85 max-w-[220px]">
          {{ footer.mission }}
        </p>
      </div>

      <!-- Liens rapides -->
      <nav :aria-label="ui.footer.quickLinksNav" class="md:px-8">
        <p class="footer-title">{{ footer.quickLinksTitle }}</p>
        <ul class="space-y-1 text-xs">
          <li v-for="link in quickLinks" :key="link.label">
            <RouterLink :to="link.to" class="text-white/85 hover:text-brand-red-light transition-colors">{{ link.label }}</RouterLink>
          </li>
        </ul>
      </nav>

      <!-- Réseaux -->
      <div class="md:px-8">
        <p class="footer-title">{{ footer.socialsTitle }}</p>
        <ul class="flex flex-wrap gap-2">
          <li v-for="social in socialLinks" :key="social.url">
            <a :href="social.url" :data-stat="`clic/tec/${social.icon}`" target="_blank" rel="noopener noreferrer" :aria-label="social.label" class="social">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path :d="SOCIAL_NETWORKS[social.icon].path" /></svg>
            </a>
          </li>
        </ul>
      </div>

      <!-- Contact -->
      <div class="md:pl-8">
        <p class="footer-title">{{ footer.contactTitle }}</p>
        <a :href="`mailto:${footer.email}`" data-stat="clic/tec/email" class="block text-xs text-white/85 hover:text-brand-red-light break-all">
          {{ footer.email }}
        </a>
        <p class="mt-3 font-semibold">{{ footer.location }}</p>
      </div>
    </div>

    <div class="bg-[#9e1c1f]">
      <div class="max-w-6xl mx-auto px-4 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
        <p class="sm:flex-1 sm:text-center">© {{ currentYear }} {{ footer.copyright }}</p>
        <div class="flex gap-3">
          <template v-for="(link, index) in legalLinks" :key="link.label">
            <span v-if="index > 0" aria-hidden="true">|</span>
            <RouterLink :to="link.to" class="hover:underline">{{ link.label }}</RouterLink>
          </template>
        </div>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer-title {
  margin-bottom: 0.9rem;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.social {
  display: grid;
  place-items: center;
  width: 2.4rem;
  height: 2.4rem;
  border-radius: 9999px;
  background: #fff;
  color: #141414;
  transition:
    transform 0.2s,
    background-color 0.2s,
    color 0.2s;
}
.social svg {
  width: 1.2rem;
  height: 1.2rem;
}
.social:hover {
  background: var(--color-brand-red);
  color: #fff;
  transform: translateY(-3px);
}
</style>
