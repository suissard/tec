/**
 * Statistiques de visite et de clics (GoatCounter, sans cookie).
 *
 * Rien n'est chargé ni envoyé sans l'accord du visiteur (cf. `useCookieConsent`),
 * ni tant que `site.statsCode` est vide dans `content.json`.
 *
 * Un lien est suivi s'il porte `data-stat="clic/…"`. Les autres liens vers
 * l'extérieur sont comptés par nom de domaine, pour n'en oublier aucun.
 */
import { content } from '@/utils/content';

const SCRIPT_ID = 'goatcounter-script';
const SCRIPT_URL = 'https://gc.zgo.at/count.js';

/** Mesure envoyée : page vue, ou clic si `event` est vrai. */
interface Hit {
  path: string;
  title?: string;
  event?: boolean;
}

interface GoatCounter {
  no_onload?: boolean;
  no_events?: boolean;
  count?: (hit: Hit) => void;
}

declare global {
  interface Window {
    goatcounter?: GoatCounter;
  }
}

/** Accord du visiteur pour cette visite. */
let allowed = false;
/** Mesures faites pendant le chargement du script. */
let queue: Hit[] = [];
/** Dernière page comptée : évite un doublon quand l'accord arrive après coup. */
let lastPage = '';

function send(hit: Hit): void {
  if (!allowed) return;
  if (window.goatcounter?.count) window.goatcounter.count(hit);
  else queue.push(hit);
}

/**
 * Démarre les statistiques, une fois l'accord donné.
 *
 * @param code Code du compte GoatCounter (`<code>.goatcounter.com`)
 */
export function startStats(code: string = content.site.statsCode): void {
  if (!code || typeof document === 'undefined') return;
  allowed = true;
  if (document.getElementById(SCRIPT_ID)) return;

  // Les pages et les clics sont comptés ici, pas par le script.
  window.goatcounter = { no_onload: true, no_events: true };
  const script = document.createElement('script');
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = SCRIPT_URL;
  script.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
  script.addEventListener('load', () => {
    const waiting = queue;
    queue = [];
    waiting.forEach(send);
  });
  document.head.appendChild(script);
  if (lastPage) send({ path: lastPage });
}

/** Arrête toute mesure (refus ou accord retiré). */
export function stopStats(): void {
  allowed = false;
  queue = [];
}

/** Compte une page vue. */
export function countPage(path: string): void {
  if (path === lastPage) return;
  lastPage = path;
  send({ path });
}

/**
 * Nom du clic à compter pour un lien.
 *
 * @returns Nom (`clic/association/osv-esport/instagram`), ou `null` si le lien
 * reste sur le site
 */
export function clickName(link: HTMLAnchorElement): string | null {
  if (link.dataset.stat) return link.dataset.stat;
  if (!/^https?:$/.test(link.protocol) || link.host === window.location.host) return null;
  return `clic/autre/${link.hostname.replace(/^www\./, '')}`;
}

function onClick(event: MouseEvent): void {
  // Clic gauche ou molette (nouvel onglet) ; le clic droit n'ouvre pas le lien.
  if (event.button > 1) return;
  const link = event.target instanceof Element ? event.target.closest('a') : null;
  const path = link && clickName(link);
  if (!path) return;
  send({
    path,
    title: link.getAttribute('aria-label') ?? link.textContent?.trim() ?? path,
    event: true,
  });
}

/** Écoute les clics sur tous les liens du site. À appeler une fois, au démarrage. */
export function watchClicks(): void {
  document.addEventListener('click', onClick, { capture: true });
  document.addEventListener('auxclick', onClick, { capture: true });
}
