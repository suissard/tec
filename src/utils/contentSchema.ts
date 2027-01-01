/**
 * Schéma du contenu éditorial du site (`src/data/content.json`).
 *
 * Le JSON est édité par des humains : ce schéma est vérifié **au build** (plugin
 * `tec:content-validation` de `vite.config.ts`) afin qu'une clé manquante, mal
 * orthographiée ou un lien vers une route inexistante bloque le build avec un
 * message lisible, au lieu de casser une page en production.
 *
 * ⚠️ Ce fichier est aussi importé par `vite.config.ts` : il ne doit dépendre que
 * de `zod` (pas d'alias `@/`, pas de Vue).
 *
 * Texte enrichi : les champs `text` / `content` / `subtitle` / `value` acceptent
 * des liens au format Markdown `[libellé](/chemin)` et des retours à la ligne
 * (`\n`), rendus par le composant `RichText`.
 */
import { z } from 'zod';

/** Clés de routes utilisables dans le JSON (miroir de l'enum `routeNames`). */
export const ROUTE_KEYS = [
  'Home',
  'Associations',
  'Events',
  'About',
  'Services',
  'Contact',
  'Legal',
  'Privacy',
  'Volunteer',
  'Adhesion',
  'NotFound',
] as const;

export type RouteKey = (typeof ROUTE_KEYS)[number];

const text = z.string().trim().min(1, 'Texte vide');

/**
 * Texte à trous : chaque `{variable}` attendue doit être présente (elle est
 * remplacée à l'affichage par `format()`), y compris dans une traduction.
 */
const template = (...variables: string[]) =>
  text.superRefine((value, context) => {
    for (const variable of variables) {
      if (!value.includes(`{${variable}}`)) {
        context.addIssue({ code: 'custom', message: `Variable {${variable}} manquante` });
      }
    }
  });

/** Texte au singulier / pluriel, choisi par `plural()` selon `{count}`. */
const pluralText = z.strictObject({ one: text, other: template('count') });

/** Lien interne vers une page du site (route nommée + ancre facultative). */
const link = z.strictObject({
  label: text,
  route: z.enum(ROUTE_KEYS),
  /** Ancre sans `#` (ex. `rgpd`) */
  hash: z
    .string()
    .regex(/^[\w-]+$/, 'Ancre sans « # » (ex. rgpd)')
    .optional(),
});

/** Titre d'onglet + meta description (SEO). */
const meta = z.strictObject({ title: text, description: text });

/** En-tête de page (`HeroSection`) : le dernier mot du titre passe en rouge. */
const hero = z.strictObject({
  eyebrow: text.optional(),
  title: text,
  /** Partie du titre en rouge (défaut : dernier mot) */
  highlight: text.optional(),
  subtitle: text.optional(),
});

/** Bloc de section : sur-titre, titre, paragraphe facultatif. */
const section = z.strictObject({ eyebrow: text, title: text, text: text.optional() });

/** Entrée d'accordéon (FAQ, jalons). */
const accordionItem = z.strictObject({ id: text, title: text, content: text });

/** Ligne terme / valeur (listes de définitions). */
const detail = z.strictObject({ term: text, value: text, href: text.optional() });

const homePage = z.strictObject({
  meta,
  hero: z.strictObject({
    titleLines: z.array(text).min(1),
    subtitle: text,
    primaryButton: link,
    secondaryButton: link,
  }),
  events: z.strictObject({ title: text, highlight: text.optional(), empty: text, button: link }),
  associations: z.strictObject({ title: text, highlight: text.optional(), button: link }),
});

const aboutPage = z.strictObject({
  meta,
  hero,
  /** `goals` : objectifs affichés en liste sous le texte ; `closing` : phrase après la liste */
  mission: section.extend({ goals: z.array(text).min(1), closing: text }),
  team: z.strictObject({
    eyebrow: text,
    title: text,
    join: z.strictObject({ text, button: link }),
    /** `bio` : domaine en une ligne ; `quote` : citation (guillemets ajoutés à l'affichage) */
    members: z.array(
      z.strictObject({ name: text, role: text, photo: text, bio: text, quote: text.optional() })
    ),
  }),
  partners: z.strictObject({
    eyebrow: text,
    title: text,
    logos: z.array(
      z.strictObject({ src: text, alt: text, label: text.optional(), href: z.url().optional() })
    ),
  }),
  stats: z.strictObject({
    associations: text,
    upcomingEvents: text,
    volunteers: text,
    volunteersCount: z.number().int().nonnegative(),
  }),
});

const servicesPage = z.strictObject({
  meta,
  hero,
  /** Libellé devant le public visé de chaque prestation */
  audienceLabel: text,
  items: z.array(
    z.strictObject({
      /** Ancre de la prestation (ex. `/services#tournoi`) */
      id: z.string().regex(/^[\w-]+$/, 'Identifiant sans espace ni accent'),
      icon: z.enum(['gamepad', 'trophy', 'message']),
      title: text,
      /** Carte courte : une phrase et une liste */
      text: text.optional(),
      points: z.array(text).min(1).optional(),
      /** Carte détaillée, sur toute la largeur : thèmes et sujets abordés */
      themes: z
        .array(
          z.strictObject({
            title: text,
            points: z.array(z.strictObject({ title: text, text })).min(1),
          })
        )
        .min(1)
        .optional(),
      audience: text,
    })
  ),
  contact: z.strictObject({ title: text, text, button: link }),
});

const eventsPage = z.strictObject({
  meta,
  hero,
  tabs: z.strictObject({ upcoming: text, past: text, byCategory: text }),
  filters: z.strictObject({
    searchLabel: text,
    searchPlaceholder: text,
    categoryLabel: text,
    allCategories: text,
    dateStartLabel: text,
    dateEndLabel: text,
    reset: text,
  }),
  empty: z.strictObject({
    title: text,
    byCategoryTitle: text,
    upcoming: text,
    past: text,
    byCategory: text,
    reset: text,
  }),
});

const newsPage = z.strictObject({
  meta,
  hero,
  empty: z.strictObject({ title: text, text, reset: text }),
  sidebar: z.strictObject({
    categoriesTitle: text,
    authorsTitle: text,
    authorLabel: text,
    allAuthors: text,
    archivesTitle: text,
    archivesEmpty: text,
  }),
  newsletter: z.strictObject({
    title: text,
    text,
    emailLabel: text,
    emailPlaceholder: text,
    button: text,
    success: text,
    invalidEmail: text,
  }),
});

const associationsPage = z.strictObject({
  meta,
  hero,
  filters: z.strictObject({
    searchLabel: text,
    searchPlaceholder: text,
    gamesTitle: text,
    gamesEmpty: text,
    citiesTitle: text,
    reset: text,
  }),
  /** Titres des deux groupes : membres de TEC, puis les autres */
  groups: z.strictObject({ members: text, others: text }),
  empty: z.strictObject({ title: text, text, textWithFilters: text, reset: text }),
});

const contactPage = z.strictObject({
  meta,
  hero,
  details: z.strictObject({
    eyebrow: text,
    title: text,
    items: z.array(detail),
  }),
  form: section,
  faq: z.strictObject({ eyebrow: text, title: text, items: z.array(accordionItem) }),
});

const legalPage = z.strictObject({
  meta,
  hero,
  summaryTitle: text,
  printButton: text,
  sections: z
    .array(
      z.strictObject({
        /** Ancre de la section (`/mentions-legales/#<id>`) */
        id: z.string().regex(/^[\w-]+$/, 'Identifiant sans espace ni accent'),
        title: text,
        intro: text.optional(),
        details: z.array(detail).optional(),
        blocks: z.array(z.strictObject({ title: text, text })).optional(),
        /** Affiche le tableau des cookies (`legal.cookies`) dans cette section */
        cookieTable: z.boolean().optional(),
      })
    )
    .min(1),
  cookies: z.strictObject({
    caption: text,
    columns: z.strictObject({ name: text, purpose: text, duration: text, type: text }),
    rows: z.array(z.strictObject({ name: text, purpose: text, duration: text, type: text })),
    manageButton: text,
    note: text,
  }),
});

const privacyPage = z.strictObject({
  meta,
  hero,
  /** Sections de `legal.sections` affichées sur cette page plutôt que dans les mentions légales */
  sectionIds: z.array(text).min(1),
});

const volunteerPage = z.strictObject({
  meta,
  hero,
  intro: section,
  /** Libellés des 4 étapes du formulaire (l'ordre des champs est fixé dans le code) */
  steps: z.array(text).length(4, 'Le formulaire bénévole comporte exactement 4 étapes'),
  reviewText: text,
  success: z.strictObject({ eyebrow: text, title: text, text, button: link }),
});

const adhesionPage = z.strictObject({
  meta,
  hero,
  pricing: z.strictObject({
    title: text,
    offers: z.array(
      z.strictObject({
        price: text,
        title: z.array(text).min(1),
        /** Condition particulière, avec un lien interne */
        note: z.strictObject({ text, link }).optional(),
        groups: z.array(z.strictObject({ title: text, items: z.array(text) })),
      })
    ),
  }),
  /** Adhésion et paiement délégués à Yapla */
  yapla: z.strictObject({
    joinUrl: z.url(),
    memberUrl: z.url(),
    joinButton: text,
    joinLabel: text,
    period: text,
    notice: text,
    memberQuestion: text,
    memberLink: text,
  }),
  help: z.strictObject({
    eyebrow: text,
    title: text,
    text,
    primaryButton: link,
    secondaryButton: link,
  }),
});

const notFoundPage = z.strictObject({ meta, title: text, text, button: link });

/** Textes des composants : boutons, messages, libellés d'accessibilité. */
const uiTexts = z.strictObject({
  common: z.strictObject({
    close: text,
    menuTitle: text,
    homeLink: text,
    logoAlt: text,
    skipLink: text,
    loadError: text,
    dialog: text,
    notifications: text,
    dismissNotification: template('message'),
    documentTitle: template('title'),
    home: text,
    breadcrumbNav: text,
  }),
  header: z.strictObject({
    mainNav: text,
    mobileNav: text,
    mobileMenu: text,
    openMenu: text,
    closeMenu: text,
  }),
  footer: z.strictObject({ quickLinksNav: text }),
  stats: z.strictObject({ band: text, network: text }),
  cookies: z.strictObject({
    bannerLabel: text,
    title: text,
    intro: text,
    technicalTitle: text,
    technicalText: text,
    required: text,
    analyticsTitle: text,
    analyticsText: text,
    details: text,
    acceptAll: text,
    declineAll: text,
    save: text,
    acceptedToast: text,
    declinedToast: text,
    savedGrantedToast: text,
    savedDeniedToast: text,
  }),
  pagination: z.strictObject({
    label: text,
    previous: template('page'),
    page: template('page'),
    next: template('page'),
  }),
  search: z.strictObject({ label: text, placeholder: text, clear: template('query') }),
  carousel: z.strictObject({
    label: text,
    previous: template('label'),
    next: template('label'),
    show: template('label'),
    paused: text,
  }),
  stepper: z.strictObject({
    label: text,
    step: template('step', 'label'),
    progress: template('step', 'total', 'label'),
  }),
  tagInput: z.strictObject({
    placeholder: text,
    remove: template('tag'),
    max: template('count', 'max'),
  }),
  fileInput: z.strictObject({
    browse: text,
    dropLabel: template('label'),
    previewAlt: text,
    dropHint: text,
    remove: text,
  }),
  about: z.strictObject({ portraitAlt: template('name'), partnersCarousel: text }),
  home: z.strictObject({ discoverAssociation: template('name') }),
  legal: z.strictObject({ summaryNav: text }),
  /** Titres et descriptions des fiches pour Google */
  seo: z.strictObject({
    associationTitle: template('name', 'place'),
    associationDescription: template('name', 'description'),
    eventTitle: template('title', 'date'),
    eventDescription: template('title', 'date', 'description'),
  }),
  associations: z.strictObject({
    breadcrumb: text,
    backToList: text,
    logoAlt: template('name'),
    games: text,
    viewDetails: text,
    viewDetailsOf: template('name'),
    presentation: text,
    links: text,
    website: text,
    websiteOf: template('name'),
    discord: text,
    discordOf: template('name'),
    socialOf: template('network', 'name'),
    emailTo: template('name'),
    join: text,
    filtersLabel: text,
    filterByGame: text,
    filterByCity: text,
    resultsCount: pluralText,
    /** Repère posé sur les associations membres (carte et fiche) */
    memberBadge: text,
    pagination: text,
  }),
  events: z.strictObject({
    breadcrumb: text,
    backToList: text,
    months: z.array(text).length(12),
    status: z.strictObject({ open: text, full: text, cancelled: text, past: text }),
    view: text,
    viewOf: template('title'),
    defaultCity: text,
    defaultLocation: text,
    imageAlt: template('title'),
    period: template('start', 'end'),
    durationDays: pluralText,
    date: text,
    duration: template('duration'),
    location: text,
    organizer: text,
    seats: text,
    registered: template('current', 'max'),
    seatsTotal: template('max'),
    seatsLeft: template('count'),
    noSeats: text,
    unlimitedSeats: text,
    descriptionLabel: text,
    programTitle: text,
    register: text,
    registerTo: template('title'),
    askInfo: text,
    tabsLabel: text,
    count: template('count'),
    countWithPage: template('count', 'page', 'total'),
    pastTitle: text,
    upcomingTitle: text,
    byCategoryTitle: text,
    pagination: text,
  }),
  news: z.strictObject({
    imageAlt: template('title'),
    read: template('title'),
    author: text,
    readTime: template('minutes'),
    readMore: text,
    readMoreArrow: text,
    readMoreOf: template('title'),
    contentLabel: text,
    shareLabel: text,
    share: text,
    shareX: text,
    shareFacebook: text,
    shareLinkedin: text,
    shareOn: template('title', 'network'),
    copyLink: text,
    copyLinkOf: template('title'),
    linkCopied: text,
    copyFailed: text,
    allTitle: text,
    pagination: text,
    sidebarLabel: text,
    filterByCategory: text,
  }),
});

/** Textes des formulaires : champs, aides, options et messages d'erreur. */
const formTexts = z.strictObject({
  messages: z.strictObject({
    incomplete: template('message'),
    incompleteDefault: text,
    invalid: text,
    sendFailed: text,
    sendFailedRetry: text,
    storageUnavailable: text,
  }),
  fields: z.strictObject({
    firstName: z.strictObject({ label: text }),
    lastName: z.strictObject({ label: text }),
    email: z.strictObject({ label: text }),
    phone: z.strictObject({ label: text, hint: text }),
    address: z.strictObject({ label: text }),
    birthDate: z.strictObject({ label: text, hint: text }),
  }),
  terms: z.strictObject({ label: text, details: text }),
  contact: z.strictObject({
    formLabel: text,
    name: z.strictObject({ label: text, placeholder: text, error: text }),
    email: z.strictObject({ label: text, placeholder: text, error: text, invalid: text }),
    subject: z.strictObject({ label: text, placeholder: text, error: text }),
    message: z.strictObject({ label: text, placeholder: text, error: text }),
    submit: text,
    fixErrors: text,
    incomplete: text,
    sendFailed: text,
    success: text,
    successToast: text,
  }),
  volunteer: z.strictObject({
    formLabel: text,
    stepTitle: template('step', 'label'),
    city: z.strictObject({ label: text }),
    interests: z.strictObject({
      label: text,
      placeholder: text,
      hint: text,
      options: z.array(text).min(1),
    }),
    availability: z.strictObject({
      label: text,
      options: z.strictObject({ jour: text, soir: text, weekend: text }),
    }),
    motivations: z.strictObject({ label: text, placeholder: text, hint: text }),
    skills: z.strictObject({ label: text, placeholder: text, hint: text }),
    drivingLicence: z.strictObject({ label: text }),
    vehicle: z.strictObject({ label: text }),
    pastExperience: z.strictObject({ label: text, placeholder: text, hint: text }),
    recap: z.strictObject({
      email: text,
      motivations: text,
      pastExperience: text,
      yes: text,
      empty: text,
    }),
    previous: text,
    next: text,
    completeRequired: text,
    submit: text,
    sendFailed: text,
    successToast: text,
  }),
  adhesion: z.strictObject({
    tabsLabel: text,
    formLabel: text,
    successToast: text,
    contribution: z.strictObject({
      label: text,
      hint: text,
      options: z.strictObject({ 1: text, 5: text }),
    }),
    paymentMethod: z.strictObject({
      label: text,
      options: z.strictObject({ cb: text, cheque: text, virement: text }),
    }),
    structureName: z.strictObject({ label: text }),
    siret: z.strictObject({ label: text, hint: text }),
    repFirstName: z.strictObject({ label: text }),
    repLastName: z.strictObject({ label: text }),
    repEmail: z.strictObject({ label: text }),
    description: z.strictObject({ label: text, placeholder: text, hint: text }),
    website: z.strictObject({ label: text, placeholder: text, hint: text }),
    discord: z.strictObject({ label: text, placeholder: text, hint: text }),
    games: z.strictObject({ label: text, placeholder: text, hint: text }),
    membersCount: z.strictObject({ label: text, placeholder: text, hint: text }),
    logo: z.strictObject({ label: text, hint: text }),
  }),
  validation: z.strictObject({
    required: template('label'),
    minLength: template('label', 'min'),
    invalid: template('label'),
    date: template('label'),
    subjects: z.strictObject({
      firstName: text,
      lastName: text,
      email: text,
      birthDate: text,
      city: text,
      address: text,
      structureName: text,
      repFirstName: text,
      repLastName: text,
      repEmail: text,
      description: text,
    }),
    interests: text,
    availability: text,
    terms: text,
    contribution: text,
    paymentMethod: text,
    siretRequired: text,
    siretFormat: text,
    website: text,
    games: text,
    membersCount: text,
    membersCountInteger: text,
    membersCountMin: text,
  }),
});

export const contentSchema = z.strictObject({
  site: z.strictObject({
    /** Langue des dates, nombres et tris (ex. `fr-FR`, `en-GB`) */
    locale: z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/, 'Langue au format fr-FR'),
    name: text,
    /** Titre de l'onglet avant le chargement de l'application */
    homeDocumentTitle: text,
    defaultDescription: text,
    socials: z.array(
      z.strictObject({
        icon: z.enum([
          'x',
          'discord',
          'twitch',
          'instagram',
          'facebook',
          'linkedin',
          'youtube',
          'tiktok',
        ]),
        url: z.url(),
        label: text,
      })
    ),
    /** Programme Google qui reçoit le formulaire de contact (vide = non activé) */
    contactEndpoint: z.union([z.literal(''), z.url()]),
  }),
  navigation: z.strictObject({
    primary: z.array(link),
    contact: link,
    desktopCta: link,
    mobileActions: z.array(link.extend({ variant: z.enum(['primary', 'outline']) })),
    discordLabel: text,
  }),
  layout: z.strictObject({
    statsBand: z.array(
      z.strictObject({
        icon: z.enum(['users', 'calendar', 'gamepad']),
        value: z.number().int().nonnegative(),
        /** Remplace `value` par le nombre réel d'associations (si > 0) */
        useAssociationCount: z.boolean().optional(),
        label: z.array(text).min(1).max(2),
      })
    ),
    joinCta: z.strictObject({ title: text, text, button: link }),
    footer: z.strictObject({
      mission: text,
      quickLinksTitle: text,
      quickLinks: z.array(link),
      socialsTitle: text,
      contactTitle: text,
      email: z.email(),
      location: text,
      copyright: text,
      legalLinks: z.array(link),
    }),
    cookieBanner: z.strictObject({
      title: text,
      text,
      customize: text,
      decline: text,
      accept: text,
    }),
  }),
  ui: uiTexts,
  forms: formTexts,
  pages: z.strictObject({
    home: homePage,
    about: aboutPage,
    services: servicesPage,
    events: eventsPage,
    news: newsPage,
    associations: associationsPage,
    contact: contactPage,
    legal: legalPage,
    privacy: privacyPage,
    volunteer: volunteerPage,
    adhesion: adhesionPage,
    notFound: notFoundPage,
  }),
});

/** Contenu éditorial typé du site. */
export type SiteContent = z.infer<typeof contentSchema>;

/** Texte au singulier / pluriel tel que déclaré dans le JSON. */
export type PluralText = z.infer<typeof pluralText>;

/** Lien interne tel que déclaré dans le JSON. */
export type ContentLink = z.infer<typeof link>;

/** Messages d'erreur Zod en français (sans modifier la config globale de Zod). */
const frenchErrors = z.locales.fr().localeError;

/**
 * Valide un contenu brut (JSON déjà parsé) contre le schéma.
 *
 * @param data Contenu à vérifier
 * @returns Liste des erreurs lisibles — vide si le contenu est valide
 */
export function validateContent(data: unknown): string[] {
  const result = contentSchema.safeParse(data, { error: frenchErrors });
  return result.success ? [] : formatContentErrors(result.error);
}

/**
 * Formate les erreurs de validation en liste lisible par un éditeur :
 * `pages.home.hero.title : Texte vide`.
 *
 * @param error Erreur Zod issue de `contentSchema.safeParse`
 * @returns Une ligne par problème
 */
export function formatContentErrors(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join('.') : '(racine)';
    return `${path} : ${issue.message}`;
  });
}
