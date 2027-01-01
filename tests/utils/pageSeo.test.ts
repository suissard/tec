import { afterEach, describe, expect, it } from 'vitest';

import { applyPageSeo } from '@/composables/usePageSeo';
import rawAssociations from '@/data/associations.json';
import rawEvents from '@/data/evenements.json';
import router from '@/router';
import type { Association, EventItem } from '@/types';
import { metaTags, pageSeo, renderHead, SITE_URL } from '@/utils/pageSeo';

const event: EventItem = {
  id: 'tournoi',
  title: 'Tournoi <test>',
  date: '2027-07-05',
  time: '19h – 22h30',
  category: 'Tournoi',
  organizer: 'Club Test',
  description: 'Une soirée.',
  location: 'La Salle, 1 rue du Test, Toulouse',
};
const association: Association = {
  id: 'club-test',
  name: 'Club Test',
  category: 'esport',
  description: 'Un club. '.repeat(40),
  logo: '/media/x.webp',
};
const data = { associations: [association], events: [event] };
const seoOf = (path: string, source = data) => pageSeo(router.resolve(path), source);
const eventLd = (item: EventItem) =>
  seoOf('/evenements/tournoi/', { ...data, events: [item] }).jsonLd[0];

describe('pageSeo', () => {
  afterEach(() => {
    document.head.innerHTML = '';
  });

  it('donne à chaque page un titre, une description et une adresse uniques', () => {
    const associations = rawAssociations as Association[];
    const events = rawEvents as EventItem[];
    const paths = [
      ...router
        .getRoutes()
        .map(({ path }) => path)
        .filter((path) => !path.includes(':')),
      ...associations.map(({ id }) => `/associations/${id}/`),
      ...events.map(({ id }) => `/evenements/${id}/`),
    ];
    const seos = paths.map((path) => pageSeo(router.resolve(path), { associations, events }));
    for (const key of ['title', 'description', 'url'] as const) {
      expect(new Set(seos.map((seo) => seo[key])).size).toBe(paths.length);
    }
    expect(seos.every(({ noindex }) => !noindex)).toBe(true);
    expect(seos.every(({ description }) => description.length <= 160)).toBe(true);
  });

  it('ignore les filtres et l’absence de barre finale dans l’adresse canonique', () => {
    expect(seoOf('/associations?q=osv').url).toBe(`${SITE_URL}/associations/`);
  });

  it('décrit un événement pour Google (horaires de Paris, lieu, organisateur)', () => {
    expect(eventLd(event)).toMatchObject({
      '@type': 'Event',
      startDate: '2027-07-05T19:00:00+02:00',
      endDate: '2027-07-05T22:30:00+02:00',
      location: { name: 'La Salle', address: { streetAddress: '1 rue du Test' } },
      organizer: { url: `${SITE_URL}/associations/club-test/` },
      eventStatus: 'https://schema.org/EventScheduled',
    });
  });

  it('ajoute le lieu au titre d’une association seulement s’il est confirmé', () => {
    expect(seoOf('/associations/club-test/').title).toMatch(/^Club Test, association esport \|/);
    const located = { ...data, associations: [{ ...association, titlePlace: 'à Toulouse' }] };
    expect(seoOf('/associations/club-test/', located).title).toMatch(
      /^Club Test, association esport à Toulouse \|/
    );
  });

  it('garde une page complète et référencée pour un événement passé', () => {
    const past = { ...event, date: '2020-01-05' };
    const seo = seoOf('/evenements/tournoi/', { ...data, events: [past] });
    expect(seo.noindex).toBe(false);
    expect(seo.jsonLd[0]).toMatchObject({
      '@type': 'Event',
      startDate: '2020-01-05T19:00:00+01:00',
    });
  });

  it('n’invente ni heure ni adresse', () => {
    const ld = eventLd({ ...event, time: 'en soirée', location: undefined, status: 'cancelled' });
    expect(ld).toMatchObject({
      startDate: '2027-07-05',
      eventStatus: 'https://schema.org/EventCancelled',
    });
    expect(ld).not.toHaveProperty('endDate');
    expect((ld.location as { address: object }).address).not.toHaveProperty('streetAddress');
  });

  it('exclut de Google les adresses inconnues', () => {
    for (const path of ['/nexiste-pas/', '/evenements/inconnu/', '/associations/inconnue/']) {
      const seo = seoOf(path);
      expect(seo.noindex).toBe(true);
      expect(renderHead(seo)).not.toContain('canonical');
    }
  });

  it('échappe les textes dans le HTML généré', () => {
    const head = renderHead(seoOf('/evenements/tournoi/'));
    expect(head).toContain('<title>Tournoi &lt;test&gt;');
    expect(head).not.toContain('<test>');
  });

  it('met à jour le document sans doublon au fil de la navigation', () => {
    applyPageSeo(seoOf('/evenements/tournoi/'));
    applyPageSeo(seoOf('/'));
    expect(document.title).toBe(seoOf('/').title);
    expect(document.querySelectorAll('meta')).toHaveLength(metaTags(seoOf('/')).length);
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
    applyPageSeo(seoOf('/nexiste-pas/'));
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.querySelector('script[type="application/ld+json"]')).toBeNull();
  });
});
