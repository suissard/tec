import {
  createMemoryHistory,
  createRouter,
  createWebHashHistory,
  createWebHistory,
  type RouteRecordRaw,
  type RouterHistory,
} from 'vue-router';

import { pages } from '@/utils/content';

/**
 * Routage par vraies adresses (`/evenements/`), chacune ayant son fichier HTML
 * généré à la construction (cf. `scripts/prerender.mjs`). La barre finale
 * correspond à l'adresse servie par GitHub Pages, donc à l'adresse canonique.
 * Titres et descriptions : cf. `utils/pageSeo`.
 *
 * Deux replis hash (`/#/…`) :
 * - `VITE_HASH_ROUTER === 'true'` (hébergeur sans rewrite SPA) ;
 * - ou `base !== '/'` (GitHub Pages « project site », ex. `/tec/`, qui ne
 *   sait pas réécrire les URL profondes vers `index.html`).
 * `VITE_HASH_ROUTER === 'false'` force l'History API (ex. domaine dédié).
 * Les chemins sont alignés sur `VALID_PAGES` du site vanilla + une route 404.
 */

/** Noms de routes typés (usage dans stores / composables). */
export enum routeNames {
  Home = 'home',
  Associations = 'associations',
  AssociationDetail = 'association-detail',
  Events = 'events',
  EventDetail = 'event-detail',
  About = 'about',
  Services = 'services',
  Contact = 'contact',
  Legal = 'legal',
  Privacy = 'privacy',
  Volunteer = 'volunteer',
  Adhesion = 'adhesion',
  NotFound = 'not-found',
}

declare module 'vue-router' {
  interface RouteMeta {
    /** Titre affiché dans l'onglet (complété par `ui.common.documentTitle`) */
    title: string;
    /** Meta description (SEO + Open Graph) */
    description?: string;
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: routeNames.Home,
    component: () => import('@/pages/HomeView.vue'),
    meta: { ...pages.home.meta },
  },
  {
    path: '/associations/',
    name: routeNames.Associations,
    component: () => import('@/pages/AssociationsView.vue'),
    meta: { ...pages.associations.meta },
  },
  {
    path: '/associations/:slug/',
    name: routeNames.AssociationDetail,
    component: () => import('@/pages/AssociationView.vue'),
    props: true,
    meta: { ...pages.associations.meta },
  },
  {
    path: '/evenements/',
    name: routeNames.Events,
    component: () => import('@/pages/EventsView.vue'),
    meta: { ...pages.events.meta },
  },
  {
    path: '/evenements/:slug/',
    name: routeNames.EventDetail,
    component: () => import('@/pages/EventView.vue'),
    props: true,
    meta: { ...pages.events.meta },
  },
  {
    path: '/qui-sommes-nous/',
    name: routeNames.About,
    component: () => import('@/pages/AboutView.vue'),
    meta: { ...pages.about.meta },
  },
  {
    path: '/services/',
    name: routeNames.Services,
    component: () => import('@/pages/ServicesView.vue'),
    meta: { ...pages.services.meta },
  },
  {
    path: '/contact/',
    name: routeNames.Contact,
    component: () => import('@/pages/ContactView.vue'),
    meta: { ...pages.contact.meta },
  },
  {
    path: '/mentions-legales/',
    name: routeNames.Legal,
    component: () => import('@/pages/LegalView.vue'),
    meta: { ...pages.legal.meta },
  },
  {
    path: '/confidentialite/',
    name: routeNames.Privacy,
    component: () => import('@/pages/LegalView.vue'),
    props: { page: 'privacy' },
    meta: { ...pages.privacy.meta },
  },
  {
    path: '/benevolat/',
    name: routeNames.Volunteer,
    component: () => import('@/pages/VolunteerView.vue'),
    meta: { ...pages.volunteer.meta },
  },
  {
    path: '/adhesion/',
    name: routeNames.Adhesion,
    component: () => import('@/pages/AdhesionView.vue'),
    meta: { ...pages.adhesion.meta },
  },
  {
    path: '/:pathMatch(.*)*',
    name: routeNames.NotFound,
    component: () => import('@/pages/NotFoundView.vue'),
    meta: { ...pages.notFound.meta },
  },
];

export const useHashHistory =
  import.meta.env.VITE_HASH_ROUTER === 'true' ||
  (import.meta.env.VITE_HASH_ROUTER !== 'false' && import.meta.env.BASE_URL !== '/');

/** Historique du navigateur, ou en mémoire pendant la génération des pages. */
function createHistory(): RouterHistory {
  if (typeof window === 'undefined') return createMemoryHistory();
  return useHashHistory
    ? createWebHashHistory(import.meta.env.BASE_URL)
    : createWebHistory(import.meta.env.BASE_URL);
}

/** Demande de ne pas défiler à la prochaine navigation. */
export const scrollLock = { active: false };

const router = createRouter({
  history: createHistory(),
  routes,
  scrollBehavior(to, _from, savedPosition) {
    // Fiche association en fenêtre : la page derrière ne doit pas bouger.
    if (scrollLock.active) {
      scrollLock.active = false;
      return false;
    }
    // Ancre interne : on scroll vers la cible (avec un décalage sous le header sticky)
    if (to.hash) {
      return { el: to.hash, top: 96, behavior: 'smooth' };
    }
    return savedPosition ?? { top: 0 };
  },
});

export { router };
export default router;
