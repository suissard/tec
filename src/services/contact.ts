/**
 * Envoi des formulaires (contact, candidature bénévole) vers le programme Google
 * Apps Script de TEC (`scripts/google/formulaire-contact.gs`), qui les ajoute à un
 * Google Sheet et prévient le bureau par mail. L'adresse du programme se règle
 * dans `content.json` (`site.contactEndpoint`).
 */
import { content } from '@/utils/content';
import type { ContactFormData, VolunteerFormData } from '@/types';

/** Délai maximal d'attente d'une réponse (ms). */
const TIMEOUT = 25_000;

/**
 * Envoie un formulaire ; ne se termine sans erreur que si Google confirme la réception.
 *
 * @throws Error si l'adresse est absente, en cas d'échec réseau, de délai dépassé ou de refus
 */
async function send(payload: object): Promise<void> {
  const endpoint = content.site.contactEndpoint;
  if (!endpoint) throw new Error('site.contactEndpoint non renseigné');

  const response = await fetch(endpoint, {
    method: 'POST',
    // `text/plain` évite la requête préalable CORS, qu'Apps Script ne gère pas
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  const result: unknown = response.ok ? await response.json() : null;
  if (!(result as { ok?: boolean } | null)?.ok) throw new Error('Envoi refusé');
}

/** Envoie un message du formulaire de contact. */
export function sendContactMessage(data: ContactFormData): Promise<void> {
  return send({ type: 'contact', ...data });
}

/**
 * Envoie une candidature bénévole.
 * @param availability Disponibilités en toutes lettres (lisibles dans le tableau)
 * @param trap Champ piège invisible : rempli uniquement par les robots
 */
export function sendVolunteerApplication(
  data: VolunteerFormData,
  availability: string[],
  trap = ''
): Promise<void> {
  return send({ type: 'benevole', ...data, availability, trap });
}
