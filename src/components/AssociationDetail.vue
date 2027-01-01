<script setup lang="ts">
/**
 * Fiche d'une association, contenu de sa page (`/associations/<id>/`) ou de la
 * fenêtre ouverte depuis une carte (cf. `useAssociationWindow`) :
 * logo, présentation, jeux (lecture seule), catégorie et liens utiles.
 */
import { computed } from 'vue';

import TagInput from '@/components/ui/TagInput.vue';
import { useModal } from '@/composables/useModal';
import { LOGO_PLACEHOLDER } from '@/utils/constants';
import { format, ui } from '@/utils/content';
import { capitalize } from '@/utils/helpers';
import { publicUrl } from '@/utils/paths';
import { SOCIAL_NETWORKS } from '@/utils/socials';
import type { Association, AssociationSocial } from '@/types';

interface Props {
  /** Association détaillée */
  association: Association;
  /** Affichée en fenêtre : bouton « Fermer », et pas de second titre principal */
  inWindow?: boolean;
}

// `title` et `size` sont lus par `ModalHost` ; seule sa `class` (marges) sert ici.
defineOptions({ inheritAttrs: false });

const props = defineProps<Props>();
const { close } = useModal();

/** Jeux déclarés par l'association (chaîne CSV du JSON). */
const games = computed(() =>
  (props.association.games ?? '')
    .split(',')
    .map((game) => game.trim())
    .filter(Boolean)
);

/** URL du site web garantie non vide (rendu conditionnel). */
const websiteUrl = computed(() => props.association.website ?? '');

/** Réseaux sociaux (Discord en tête), avec leur nom et leur icône. */
const socials = computed(() => {
  const { discord, socials: others = [] } = props.association;
  const links: AssociationSocial[] = discord
    ? [{ network: 'discord', url: discord }, ...others]
    : others;
  return links.map(({ network, url }) => ({ ...SOCIAL_NETWORKS[network], url }));
});

/** Au moins un lien à afficher (sinon la section est masquée). */
const hasLinks = computed(() =>
  Boolean(websiteUrl.value || props.association.email || socials.value.length > 0)
);

/** Repli sur le placeholder si le logo du JSON est introuvable. */
function onLogoError(event: Event): void {
  const img = event.target as HTMLImageElement;
  if (img.src !== LOGO_PLACEHOLDER) {
    img.src = LOGO_PLACEHOLDER;
  }
}
</script>

<template>
  <div class="space-y-6" :class="$attrs.class">
    <!-- Identité -->
    <div class="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
      <img
        :src="publicUrl(association.logo)"
        :alt="format(ui.associations.logoAlt, { name: association.name })"
        class="h-40 w-40 sm:h-[180px] sm:w-[180px] shrink-0 rounded-2xl bg-white/5 object-contain p-2"
        :class="association.imgClass"
        @error="onLogoError"
      />
      <div class="min-w-0">
        <component :is="inWindow ? 'h3' : 'h1'" class="font-bebas text-3xl text-white leading-tight">{{ association.name }}</component>
        <p class="mt-1 text-xs uppercase tracking-wider text-brand-red-light">
          {{ capitalize(association.category) }}
        </p>
        <p
          v-if="association.member"
          class="mt-2 inline-block rounded-sm bg-brand-red px-2 py-0.5 font-rajdhani text-xs font-bold uppercase tracking-wider text-white"
        >
          {{ ui.associations.memberBadge }}
        </p>
        <p v-if="association.city" class="mt-1 text-sm text-gray-400">📍 {{ association.city }}</p>
      </div>
    </div>

    <!-- Description -->
    <section :aria-label="ui.associations.presentation">
      <h2 class="font-rajdhani text-sm font-bold uppercase tracking-wider text-gray-300">
        {{ ui.associations.presentation }}
      </h2>
      <p class="mt-2 text-sm text-gray-400 leading-relaxed">{{ association.description }}</p>
    </section>

    <!-- Jeux pratiqués (lecture seule) -->
    <section v-if="games.length > 0" :aria-label="ui.associations.games">
      <h2 class="font-rajdhani text-sm font-bold uppercase tracking-wider text-gray-300 mb-2">
        {{ ui.associations.games }}
      </h2>
      <TagInput :model-value="games" :readonly="true" placeholder="" />
    </section>

    <!-- Liens utiles -->
    <section v-if="hasLinks" :aria-label="ui.associations.links">
      <h2 class="font-rajdhani text-sm font-bold uppercase tracking-wider text-gray-300 mb-2">
        {{ ui.associations.links }}
      </h2>
      <ul v-if="websiteUrl || association.email" class="grid gap-2 sm:grid-cols-2">
        <li v-if="websiteUrl">
          <a
            :href="websiteUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center gap-3 rounded-xl border border-brand-card-border bg-white/[0.03] px-4 py-3 text-sm text-gray-200 hover:border-brand-red/60 hover:text-white transition-colors"
            :aria-label="format(ui.associations.websiteOf, { name: association.name })"
          >
            <span aria-hidden="true" class="text-brand-red-light">🌐</span>
            {{ association.websiteLabel || ui.associations.website }}
          </a>
        </li>
        <li v-if="association.email">
          <a
            :href="`mailto:${association.email}`"
            class="break-all flex items-center gap-3 rounded-xl border border-brand-card-border bg-white/[0.03] px-4 py-3 text-sm text-gray-200 hover:border-brand-red/60 hover:text-white transition-colors"
            :aria-label="format(ui.associations.emailTo, { name: association.name })"
          >
            <span aria-hidden="true" class="text-brand-red-light">✉</span>
            {{ association.email }}
          </a>
        </li>
      </ul>
      <!-- Réseaux sociaux : logo seul, nom lu par les lecteurs d'écran et au survol -->
      <ul v-if="socials.length > 0" class="mt-3 flex flex-wrap gap-3">
        <li v-for="social in socials" :key="social.url">
          <a
            :href="social.url"
            target="_blank"
            rel="noopener noreferrer"
            class="flex h-12 w-12 items-center justify-center rounded-full border border-brand-card-border bg-white/[0.03] text-gray-200 hover:border-brand-red hover:bg-brand-red hover:text-white transition-colors"
            :title="social.name"
            :aria-label="
              format(ui.associations.socialOf, { network: social.name, name: association.name })
            "
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="h-5 w-5">
              <path :d="social.path" />
            </svg>
          </a>
        </li>
      </ul>
    </section>

    <!-- Fermeture (fenêtre) -->
    <div v-if="inWindow" class="flex justify-end border-t border-brand-card-border pt-5">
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
