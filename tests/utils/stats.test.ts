import { beforeEach, describe, expect, it, vi } from 'vitest';

type Stats = typeof import('@/utils/stats');

/** L'état (accord, file d'attente) est propre au module : on le réimporte à chaque test. */
async function freshStats(): Promise<Stats> {
  vi.resetModules();
  return import('@/utils/stats');
}

const scripts = () => document.querySelectorAll<HTMLScriptElement>('#goatcounter-script');

/** Simule la fin du chargement du script GoatCounter. */
function scriptLoaded() {
  const count = vi.fn();
  window.goatcounter = { ...window.goatcounter, count };
  scripts()[0].dispatchEvent(new Event('load'));
  return count;
}

function link(html: string): HTMLAnchorElement {
  document.body.innerHTML = html;
  const element = document.querySelector('a');
  if (!element) throw new Error('lien absent');
  element.addEventListener('click', (event) => event.preventDefault());
  return element;
}

describe('stats', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    delete window.goatcounter;
  });

  it('ne charge rien sans code de compte', async () => {
    (await freshStats()).startStats('');
    expect(scripts()).toHaveLength(0);
  });

  it('ne compte rien avant l’accord, puis compte la page affichée', async () => {
    const stats = await freshStats();
    stats.countPage('/associations/');
    expect(scripts()).toHaveLength(0);
    stats.startStats('tec');
    expect(scripts()[0].dataset.goatcounter).toBe('https://tec.goatcounter.com/count');
    const count = scriptLoaded();
    expect(count.mock.calls).toEqual([[{ path: '/associations/' }]]);
  });

  it('n’envoie plus rien après un refus', async () => {
    const stats = await freshStats();
    stats.startStats('tec');
    const count = scriptLoaded();
    stats.stopStats();
    stats.countPage('/contact/');
    expect(count).not.toHaveBeenCalled();
  });

  it('compte le clic sur un lien suivi, y compris sur son icône', async () => {
    const stats = await freshStats();
    stats.startStats('tec');
    const count = scriptLoaded();
    stats.watchClicks();
    link('<a href="https://x.com/osv" data-stat="clic/association/osv/x" aria-label="X d’OSV"><b>x</b></a>');
    document.querySelector('b')?.click();
    expect(count.mock.calls).toEqual([
      [{ path: 'clic/association/osv/x', title: 'X d’OSV', event: true }],
    ]);
  });

  it('nomme les liens sortants non étiquetés et ignore les liens internes', async () => {
    const { clickName } = await freshStats();
    expect(clickName(link('<a href="https://www.exemple.fr/page">a</a>'))).toBe('clic/autre/exemple.fr');
    expect(clickName(link('<a href="/contact/">a</a>'))).toBeNull();
    expect(clickName(link('<a href="mailto:a@b.fr">a</a>'))).toBeNull();
  });
});
