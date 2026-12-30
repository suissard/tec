/**
 * Validation de formulaires via Zod.
 * Expose les schemas métier (`volunteerSchema`, `adhesionIndivSchema`,
 * `adhesionAssoSchema`) et un helper `validateForm(data, schema)` qui renvoie
 * `{ valid, errors, data }` — `errors` étant un mapping champ → 1er message.
 */
import { z } from 'zod';

import { format, forms } from '@/utils/content';

/** Messages d'erreur (`forms.validation` de `content.json`). */
const messages = forms.validation;
const subjects = messages.subjects;

/** Résultat d'une validation */
export interface ValidationResult<T = unknown> {
  valid: boolean;
  /** Message d'erreur par champ (chemins imbriqués joints par ".") */
  errors: Record<string, string>;
  /** Données parsées par Zod (uniquement si la validation passe) */
  data?: T;
}

/* ==========================================================================
   Primitives réutilisables
   ========================================================================== */

/** Chaîne obligatoire non vide (trim appliqué) */
const requiredString = (label: string, minLength = 1) =>
  z
    .string({ message: format(messages.required, { label }) })
    .trim()
    .min(minLength, format(messages.minLength, { label, min: minLength }));

/** Chaîne facultative (vide accepté) */
const optionalString = () => z.string().trim();

/** Email validé */
const emailField = (label = subjects.email) =>
  z
    .email({ message: format(messages.invalid, { label }) })
    .trim()
    .min(1, format(messages.required, { label }));

/** Date ISO facultative (AAAA-MM-JJ ou vide) */
const optionalIsoDate = (label: string) =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { message: format(messages.date, { label }) })
    .or(z.literal(''));

/** Case à cocher obligatoire */
const cguField = (message: string) => z.boolean().refine((checked) => checked, { message });

/* ==========================================================================
   Bénévolat (formulaire multi-étapes)
   ========================================================================== */

/** Étape 1 — Profil */
export const volunteerProfileSchema = z.object({
  firstName: requiredString(subjects.firstName),
  lastName: requiredString(subjects.lastName),
  email: emailField(),
  phone: optionalString(),
  birthDate: optionalIsoDate(subjects.birthDate),
  city: requiredString(subjects.city),
});

/** Étape 2 — Motivations */
export const volunteerMotivationsSchema = z.object({
  interests: z.array(z.string().min(1)).min(1, messages.interests),
  availability: z
    .array(z.enum(['jour', 'soir', 'weekend']))
    .min(1, messages.availability),
  motivations: optionalString(),
});

/** Étape 3 — Compétences */
export const volunteerSkillsSchema = z.object({
  skills: z.array(z.string().min(1)),
  languages: optionalString(),
  hasDrivingLicence: z.boolean(),
  hasVehicle: z.boolean(),
  pastExperience: optionalString(),
});

/** Étape 4 — Validation */
export const volunteerConsentSchema = z.object({
  acceptCgu: cguField(messages.terms),
});

/** Candidature bénévole complète (toutes étapes) */
export const volunteerSchema = volunteerProfileSchema
  .extend(volunteerMotivationsSchema.shape)
  .extend(volunteerSkillsSchema.shape)
  .extend(volunteerConsentSchema.shape);

/** Schemas des 4 étapes du stepper bénévole (validation pas-à-pas) */
export const volunteerStepSchemas = [
  volunteerProfileSchema,
  volunteerMotivationsSchema,
  volunteerSkillsSchema,
  volunteerConsentSchema,
] as const;

/* ==========================================================================
   Adhésion
   ========================================================================== */

/** Adhésion individuelle (particulier) */
export const adhesionIndivSchema = z.object({
  firstName: requiredString(subjects.firstName),
  lastName: requiredString(subjects.lastName),
  email: emailField(),
  phone: optionalString(),
  address: requiredString(subjects.address),
  birthDate: optionalIsoDate(subjects.birthDate),
  contribution: z.enum(['1', '5'], {
    message: messages.contribution,
  }),
  paymentMethod: z.enum(['cb', 'cheque', 'virement'], {
    message: messages.paymentMethod,
  }),
  acceptCgu: cguField(messages.terms),
});

/** Adhésion d'une structure (association, club, partenaire) */
export const adhesionAssoSchema = z.object({
  name: requiredString(subjects.structureName),
  siret: z
    .string({ message: messages.siretRequired })
    .trim()
    .regex(/^\d{14}$/, { message: messages.siretFormat }),
  repFirstName: requiredString(subjects.repFirstName),
  repLastName: requiredString(subjects.repLastName),
  repEmail: emailField(subjects.repEmail),
  address: requiredString(subjects.address),
  description: requiredString(subjects.description, 20),
  website: z
    .string()
    .trim()
    .regex(/^$|^https?:\/\/\S+$/, { message: messages.website }),
  discord: optionalString(),
  games: z.array(z.string().min(1)).min(1, messages.games),
  membersCount: z
    .number({ message: messages.membersCount })
    .int(messages.membersCountInteger)
    .min(1, messages.membersCountMin)
    .nullable(),
  logo: optionalString(),
  acceptCgu: cguField(messages.terms),
});

/* ==========================================================================
   Helper générique
   ========================================================================== */

/** Extrait un message par champ depuis une `ZodError` (1er message par champ). */
function flattenIssues(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_';
    if (!(key in errors)) {
      errors[key] = issue.message;
    }
  }
  return errors;
}

/**
 * Valide des données contre un schema Zod.
 *
 * @param data Données brutes (formulaire)
 * @param schema Schema Zod appliqué
 * @returns `{ valid, errors, data }` — `data` n'est défini que si `valid` est vrai
 */
export function validateForm<T extends z.ZodType>(
  data: unknown,
  schema: T
): ValidationResult<z.infer<T>> {
  const result = schema.safeParse(data);
  if (result.success) {
    return { valid: true, errors: {}, data: result.data };
  }
  return { valid: false, errors: flattenIssues(result.error) };
}
