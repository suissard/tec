/**
 * Référencement de chaque page : titre, description, adresse canonique et
 * données structurées (JSON-LD). Fonctions pures, partagées entre le navigateur
 * (`composables/usePageSeo`) et la génération des pages HTML
 * (`entry-server.ts`), pour que Google et les visiteurs voient la même chose.
 */
import { routeNames } from '@/router';
import type { Association, EventItem } from '@/types';
import { content, format, pages, ui } from '@/utils/content';
import { formatDateLong, truncate } from '@/utils/helpers';

/** Adresse publique du site, sans barre finale. */
export const SITE_URL = (
  import.meta.env.VITE_SITE_URL || 'https://toulouse-esport-connect.fr'
).replace(/\/+$/, '');

/** Image affichée quand une page est partagée (1200 × 630). */
const SHARE_IMAGE = '/media/partage.jpg';

/** Longueur au-delà de laquelle Google coupe une description. */
const DESCRIPTION_MAX = 155;

type JsonLd = Record<string, unknown>;

/** Informations de référencement d'une page. */
export interface PageSeo {
  /** Titre complet de l'onglet */
  title: string;
  description: string;
  /** Adresse canonique absolue */
  url: string;
  /** Image de partage absolue */
  image: string;
  /** Page à ne pas référencer (404) */
  noindex: boolean;
  /** Données structurées (vide = aucune) */
  jsonLd: JsonLd[];
}

/** Données nécessaires aux fiches. */
export interface SeoData {
  associations: readonly Association[];
  events: readonly EventItem[];
}

/** Partie de la route utile au référencement. */
export interface SeoRoute {
  name?: unknown;
  path: string;
  params: Record<string, unknown>;
  meta: { title?: string; description?: string };
}

const absolute = (path: string): string => new URL(path, `${SITE_URL}/`).href;

const ORGANIZATION_ID = `${SITE_URL}/#organisation`;

function organization(): JsonLd {
  return {
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: content.site.name,
    alternateName: 'TEC',
    url: `${SITE_URL}/`,
    logo: absolute('/media/logo-carre.png'),
    description: content.site.defaultDescription,
    email: content.layout.footer.email,
    areaServed: ['Toulouse', 'Occitanie'],
    sameAs: content.site.socials
      .map(({ url }) => url)
      // Un lien d'invitation Discord n'est pas un profil public.
      .filter((url) => !url.includes('discord.gg')),
  };
}

function breadcrumb(steps: [name: string, path: string][]): JsonLd {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: steps.map(([name, path], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: absolute(path),
    })),
  };
}

/** Décalage horaire de Paris à une date donnée (`+01:00` ou `+02:00`). */
function parisOffset(isoDate: string): string {
  const name = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Paris',
    timeZoneName: 'longOffset',
  })
    .formatToParts(new Date(`${isoDate}T12:00:00Z`))
    .find(({ type }) => type === 'timeZoneName')?.value;
  return name?.replace('GMT', '') || '+01:00';
}

/**
 * Date de début ou de fin pour Google. L'heure n'est ajoutée que si elle est
 * écrite clairement (ex. « 19h – 22h ») ; sinon la date seule est donnée.
 */
function eventDate(isoDate: string, time: string | undefined, part: 0 | 1): string | undefined {
  const match = /^(\d{1,2})h(\d{2})?$/.exec((time ?? '').split('–')[part]?.trim() ?? '');
  if (!match) return undefined;
  return `${isoDate}T${match[1].padStart(2, '0')}:${match[2] ?? '00'}:00${parisOffset(isoDate)}`;
}

/** Lieu : le nom de la salle, s'il est donné, est séparé de l'adresse. */
function eventPlace(location: string | undefined): JsonLd {
  const full = location ?? ui.events.defaultCity;
  const [first, ...rest] = full.split(', ');
  const hasVenueName = rest.length > 0 && !/^\d/.test(first);
  const street = (hasVenueName ? rest : [first, ...rest]).filter(
    (item) => item !== ui.events.defaultCity
  );
  return {
    '@type': 'Place',
    name: hasVenueName ? first : full,
    address: {
      '@type': 'PostalAddress',
      ...(street.length > 0 && { streetAddress: street.join(', ') }),
      addressLocality: ui.events.defaultCity,
      addressCountry: 'FR',
    },
  };
}

function eventJsonLd(event: EventItem, url: string, data: SeoData): JsonLd {
  const organizer = data.associations.find(({ name }) => event.organizer.includes(name));
  const lastDay = event.endDate ?? event.date;
  const endDate = eventDate(lastDay, event.time, 1) ?? event.endDate;
  return {
    '@type': 'Event',
    name: event.title,
    description: event.description,
    startDate: eventDate(event.date, event.time, 0) ?? event.date,
    ...(endDate && { endDate }),
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: `https://schema.org/${event.status === 'cancelled' ? 'EventCancelled' : 'EventScheduled'}`,
    location: eventPlace(event.location),
    image: [absolute(event.image ?? SHARE_IMAGE)],
    organizer: {
      '@type': 'Organization',
      name: event.organizer,
      ...(organizer && { url: organizer.website ?? absolute(`/associations/${organizer.id}/`) }),
    },
    url,
  };
}

/**
 * Construit les informations de référencement d'une page.
 *
 * @param route Route affichée
 * @param data Associations et événements (pour les fiches)
 */
export function pageSeo(route: SeoRoute, data: SeoData): PageSeo {
  const url = absolute(route.path.endsWith('/') ? route.path : `${route.path}/`);
  const base = { url, image: absolute(SHARE_IMAGE), noindex: false };
  const fullTitle = (title: string): string => format(ui.common.documentTitle, { title });
  const home: [string, string] = [ui.common.home, '/'];

  if (route.name === routeNames.AssociationDetail) {
    const association = data.associations.find(({ id }) => id === route.params.slug);
    if (association) {
      return {
        ...base,
        title: fullTitle(
          format(ui.seo.associationTitle, {
            name: association.name,
            place: association.titlePlace ? ` ${association.titlePlace}` : '',
          })
        ),
        description: truncate(
          format(ui.seo.associationDescription, {
            name: association.name,
            description: association.description,
          }),
          DESCRIPTION_MAX
        ),
        jsonLd: [
          breadcrumb([
            home,
            [ui.associations.breadcrumb, '/associations/'],
            [association.name, route.path],
          ]),
        ],
      };
    }
  }

  if (route.name === routeNames.EventDetail) {
    const event = data.events.find(({ id }) => id === route.params.slug);
    if (event) {
      const values = { title: event.title, date: formatDateLong(event.date) };
      return {
        ...base,
        title: fullTitle(format(ui.seo.eventTitle, values)),
        description: truncate(
          format(ui.seo.eventDescription, { ...values, description: event.description }),
          DESCRIPTION_MAX
        ),
        jsonLd: [
          eventJsonLd(event, url, data),
          breadcrumb([home, [ui.events.breadcrumb, '/evenements/'], [event.title, route.path]]),
        ],
      };
    }
  }

  const isDetail =
    route.name === routeNames.AssociationDetail || route.name === routeNames.EventDetail;
  if (isDetail || route.name === routeNames.NotFound) {
    const { title, description } = pages.notFound.meta;
    return { ...base, title: fullTitle(title), description, noindex: true, jsonLd: [] };
  }

  return {
    ...base,
    title: fullTitle(route.meta.title ?? content.site.name),
    description: route.meta.description ?? content.site.defaultDescription,
    jsonLd:
      route.name === routeNames.Home
        ? [
            organization(),
            {
              '@type': 'WebSite',
              name: content.site.name,
              url: `${SITE_URL}/`,
              inLanguage: content.site.locale,
              publisher: { '@id': ORGANIZATION_ID },
            },
          ]
        : [],
  };
}

/** Balises `<meta>` d'une page : `[attribut, clé, valeur]`. */
export function metaTags(seo: PageSeo): ['name' | 'property', string, string][] {
  return [
    ['name', 'description', seo.description],
    ['name', 'robots', seo.noindex ? 'noindex' : 'index, follow, max-image-preview:large'],
    ['property', 'og:type', 'website'],
    ['property', 'og:site_name', content.site.name],
    ['property', 'og:locale', content.site.locale.replace('-', '_')],
    ['property', 'og:title', seo.title],
    ['property', 'og:description', seo.description],
    ['property', 'og:url', seo.url],
    ['property', 'og:image', seo.image],
    ['property', 'og:image:width', '1200'],
    ['property', 'og:image:height', '630'],
    ['property', 'og:image:alt', content.site.name],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:title', seo.title],
    ['name', 'twitter:description', seo.description],
    ['name', 'twitter:image', seo.image],
  ];
}

/** Bloc JSON-LD complet, ou `null` si la page n'en a pas. */
export function jsonLdGraph(seo: PageSeo): JsonLd | null {
  return seo.jsonLd.length > 0 ? { '@context': 'https://schema.org', '@graph': seo.jsonLd } : null;
}

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Sérialise un objet dans une balise `<script>` sans risque de la refermer. */
export const scriptJson = (value: unknown): string =>
  JSON.stringify(value).replace(/</g, '\\u003c');

/** Rend les balises de référencement à placer dans le `<head>` du fichier HTML. */
export function renderHead(seo: PageSeo): string {
  const graph = jsonLdGraph(seo);
  return [
    `<title>${escapeHtml(seo.title)}</title>`,
    ...metaTags(seo).map(
      ([attribute, key, value]) => `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`
    ),
    ...(seo.noindex ? [] : [`<link rel="canonical" href="${escapeHtml(seo.url)}" />`]),
    ...(graph
      ? [`<script type="application/ld+json" data-tec-jsonld="page">${scriptJson(graph)}</script>`]
      : []),
  ].join('\n    ');
}
