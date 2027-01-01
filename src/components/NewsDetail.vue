<script setup lang="ts">
/**
 * Article complet d'une actualité, affiché dans la fenêtre globale depuis
 * l'espace actualités de l'accueil (cf. `HomeNews`).
 */
import { watch } from 'vue';
import { useRoute } from 'vue-router';

import RichText from '@/components/ui/RichText.vue';
import { useModal } from '@/composables/useModal';
import type { NewsItem } from '@/types';
import { ui } from '@/utils/content';
import { formatDateLong } from '@/utils/helpers';
import { publicUrl } from '@/utils/paths';

interface Props {
  /** Actualité affichée */
  news: NewsItem;
}
defineProps<Props>();
// `title` et `size` sont lus par `ModalHost` ; seule sa `class` (marges) sert ici.
defineOptions({ inheritAttrs: false });

const { close } = useModal();

// Un lien de l'article mène à une autre page : la fenêtre ne doit pas rester dessus.
const route = useRoute();
watch(() => route.path, close);
</script>

<template>
  <article class="space-y-5" :class="$attrs.class">
    <img
      :src="publicUrl(news.image)"
      :alt="news.imageAlt"
      class="aspect-video w-full rounded-2xl object-cover"
      width="1200"
      height="675"
    />
    <header>
      <h3 class="font-bebas text-2xl leading-tight text-white sm:text-3xl">{{ news.title }}</h3>
      <time class="mt-1 block text-sm text-gray-400" :datetime="news.date">
        {{ formatDateLong(news.date) }}
      </time>
    </header>
    <p
      v-for="(paragraph, index) in news.content"
      :key="index"
      class="max-w-prose text-base leading-relaxed text-gray-300"
    >
      <RichText :text="paragraph" />
    </p>
    <div class="flex justify-end border-t border-brand-card-border pt-5">
      <button
        type="button"
        class="rounded-xl border border-brand-card-border px-6 py-2.5 text-sm font-rajdhani font-bold uppercase tracking-wider text-gray-300 hover:text-white hover:border-brand-red/60 transition-colors focus-visible:outline-none"
        @click="close()"
      >
        {{ ui.common.close }}
      </button>
    </div>
  </article>
</template>
