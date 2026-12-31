import { vi } from 'vitest';

// jsdom n'implémente ni ResizeObserver ni IntersectionObserver :
// on fournit des mocks minimaux (observe/unobserve/disconnect).
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
})) as unknown as typeof ResizeObserver;

global.IntersectionObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
})) as unknown as typeof IntersectionObserver;

/**
 * Aucun test ne doit joindre un vrai serveur (ex. le formulaire Google de
 * production) : un `fetch` non simulé échoue tout de suite.
 */
globalThis.fetch = (input) =>
  Promise.reject(new Error(`Appel réseau non simulé dans un test : ${String(input)}`));
