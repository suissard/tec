<script setup lang="ts">
/**
 * Espace actualités de l'accueil, dans un encadré : la dernière « à la une » à
 * gauche, les deux précédentes dans une petite colonne à droite. L'article
 * complet s'ouvre en fenêtre. Sans actualité, l'espace entier disparaît.
 */
import { computed } from 'vue';

import NewsDetail from '@/components/NewsDetail.vue';
import { useModal } from '@/composables/useModal';
import { useDataStore } from '@/stores/data';
import type { NewsItem } from '@/types';
import { format, pages, splitHighlight, ui } from '@/utils/content';
import { formatDateLong } from '@/utils/helpers';
import { publicUrl } from '@/utils/paths';

const texts = pages.home.news;
const title = splitHighlight(texts.title, texts.highlight);

const dataStore = useDataStore();
const { open } = useModal();

const latest = computed<NewsItem | undefined>(() => dataStore.getLatestNews(1)[0]);
const previous = computed<NewsItem[]>(() => dataStore.getLatestNews(3).slice(1));

function openNews(news: NewsItem): void {
  open(NewsDetail, { title: texts.title, news, size: 'xl' });
}
</script>

<template>
  <section v-if="latest" class="mx-auto max-w-6xl px-4 pt-14" aria-labelledby="home-news">
    <h2 id="home-news" v-reveal class="section-title">
      {{ title.start }}<span>{{ title.red }}</span>
    </h2>

    <div class="news-box" :class="previous.length ? 'news-box--split' : 'news-box--single'">
      <!-- À la une -->
      <article class="news-lead">
        <div class="relative">
          <img
            :src="publicUrl(latest.image)"
            :alt="latest.imageAlt"
            class="aspect-video w-full object-cover"
            width="1200"
            height="675"
          />
          <p class="news-lead__flag">{{ texts.leadLabel }}</p>
        </div>
        <div class="news-lead__body">
          <time class="news-date" :datetime="latest.date">{{ formatDateLong(latest.date) }}</time>
          <h3>{{ latest.title }}</h3>
          <p class="max-w-prose leading-relaxed text-[#333]">{{ latest.excerpt }}</p>
          <button
            type="button"
            class="btn-red mt-3 self-start"
            :aria-label="format(ui.news.readMoreOf, { title: latest.title })"
            @click="openNews(latest)"
          >
            {{ ui.news.readMore }}
          </button>
        </div>
      </article>

      <!-- Actualités précédentes -->
      <div v-if="previous.length" class="news-previous">
        <h3>{{ texts.previousLabel }}</h3>
        <ul>
          <li v-for="item in previous" :key="item.id">
            <button type="button" class="news-item" @click="openNews(item)">
              <img
                :src="publicUrl(item.image)"
                alt=""
                class="aspect-video w-full object-cover"
                width="1200"
                height="675"
                loading="lazy"
              />
              <span class="news-item__text">
                <time class="news-date" :datetime="item.date">{{ formatDateLong(item.date) }}</time>
                <span class="news-item__title">{{ item.title }}</span>
              </span>
            </button>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.news-box {
  display: grid;
  margin-top: 2.5rem;
  overflow: hidden;
  background: #fff;
  border: 2px solid #1c1c1c;
}
.news-date {
  display: block;
  font-size: 0.85rem;
  color: #5a5a5a;
}

.news-lead {
  display: flex;
  min-width: 0;
  flex-direction: column;
}
.news-lead__flag {
  position: absolute;
  left: 0;
  bottom: 0;
  padding: 0.5rem 1.25rem 0.35rem;
  background: var(--color-brand-red);
  font-family: var(--font-bebas);
  font-size: clamp(1.75rem, 4vw, 2.75rem);
  line-height: 1;
  color: #fff;
}
.news-lead__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.6rem;
  padding: 1.25rem;
}
.news-lead__body h3 {
  font-family: var(--font-bebas);
  font-size: clamp(1.9rem, 4vw, 2.5rem);
  line-height: 1;
  color: #141414;
}

.news-previous {
  padding: 1.25rem;
  background: #f1f1f1;
  border-top: 2px solid #1c1c1c;
}
.news-previous > h3 {
  margin-bottom: 1rem;
  font-family: var(--font-bebas);
  font-size: 1.5rem;
  line-height: 1;
  color: #141414;
}
.news-previous ul {
  display: grid;
  gap: 1.25rem;
}
.news-item {
  display: grid;
  width: 100%;
  grid-template-columns: 7.5rem 1fr;
  gap: 0.9rem;
  text-align: left;
  cursor: pointer;
}
.news-item__title {
  display: block;
  margin-top: 0.15rem;
  font-weight: 700;
  line-height: 1.35;
  color: #141414;
}
.news-item:hover .news-item__title {
  color: var(--color-brand-red);
  text-decoration: underline;
  text-underline-offset: 3px;
}

@media (min-width: 768px) {
  .news-lead__body {
    padding: 1.75rem 2rem 2rem;
  }
}
@media (min-width: 1024px) {
  /* Un seul article : image à gauche, texte à droite */
  .news-box--single .news-lead {
    display: grid;
    grid-template-columns: 3fr 2fr;
  }
  .news-box--single .news-lead__body {
    justify-content: center;
  }
  .news-box--split {
    grid-template-columns: 1fr 19rem;
  }
  .news-previous {
    border-top: 0;
    border-left: 2px solid #1c1c1c;
  }
  /* Petite colonne : image au-dessus du texte */
  .news-item {
    grid-template-columns: 1fr;
    gap: 0.6rem;
  }
}
</style>
