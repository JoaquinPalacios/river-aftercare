import type { ServiceCategory } from "@/lib/aftercare/service-category";

/**
 * Specialties that launch as practitioner-authored publishing.
 *
 * This list is explicit. Commercial selection does not imply a canonical
 * template library, and it does not imply the absence of one. Add a specialty
 * here only when that release has no ready-made template. Revisit this list
 * when an approved canonical template becomes available, and remove the
 * specialty before the product describes that library as ready-made.
 */
export const PRACTITIONER_AUTHORED_SPECIALTIES = [
  "ORAL_SURGERY",
  "PODIATRY",
  "DERMATOLOGY",
  "OPHTHALMOLOGY",
] as const satisfies readonly ServiceCategory[];

export type PractitionerAuthoredSpecialty =
  (typeof PRACTITIONER_AUTHORED_SPECIALTIES)[number];

export const ORAL_SURGERY_POSITIONING =
  "Your expertise. Your aftercare instructions.";

export const ORAL_SURGERY_TEMPLATE_DISCLOSURE =
  "Ready-made oral surgery templates are not currently available. Create and publish digital aftercare guides using your practice's own approved instructions. River Aftercare provides the publishing, branding and sharing tools.";

export const DERMATOLOGY_TEMPLATE_DISCLOSURE =
  "Ready-made dermatology templates are not currently available. Create and publish digital aftercare guides using your practice's own approved instructions. River Aftercare provides the publishing, branding and sharing tools.";

export const PODIATRY_TEMPLATE_DISCLOSURE =
  "Ready-made podiatry templates are not currently available. Create and publish digital aftercare guides using your practice's own approved instructions. River Aftercare provides the publishing, branding and sharing tools.";

export const ORAL_SURGERY_EMPTY_LIBRARY =
  "Ready-made oral surgery templates are not currently available. Create a custom guide using your practice's own approved instructions.";

export const DERMATOLOGY_EMPTY_LIBRARY =
  "Ready-made dermatology templates are not currently available. Create a custom guide using your practice's own approved instructions.";

export const PODIATRY_EMPTY_LIBRARY =
  "Ready-made podiatry templates are not currently available. Create a custom guide using your practice's own approved instructions.";

export const OPHTHALMOLOGY_TEMPLATE_DISCLOSURE =
  "Ready-made ophthalmology templates are not currently available. Create and publish digital aftercare guides using your practice's own approved instructions. River Aftercare provides the publishing, branding and sharing tools.";

export const OPHTHALMOLOGY_EMPTY_LIBRARY =
  "Ready-made ophthalmology templates are not currently available. Create a custom guide using your practice's own approved instructions.";

const TEMPLATE_DISCLOSURE: Record<PractitionerAuthoredSpecialty, string> = {
  ORAL_SURGERY: ORAL_SURGERY_TEMPLATE_DISCLOSURE,
  PODIATRY: PODIATRY_TEMPLATE_DISCLOSURE,
  DERMATOLOGY: DERMATOLOGY_TEMPLATE_DISCLOSURE,
  OPHTHALMOLOGY: OPHTHALMOLOGY_TEMPLATE_DISCLOSURE,
};

const EMPTY_LIBRARY: Record<PractitionerAuthoredSpecialty, string> = {
  ORAL_SURGERY: ORAL_SURGERY_EMPTY_LIBRARY,
  PODIATRY: PODIATRY_EMPTY_LIBRARY,
  DERMATOLOGY: DERMATOLOGY_EMPTY_LIBRARY,
  OPHTHALMOLOGY: OPHTHALMOLOGY_EMPTY_LIBRARY,
};

export function isPractitionerAuthoredSpecialty(
  category: ServiceCategory
): category is PractitionerAuthoredSpecialty {
  return (PRACTITIONER_AUTHORED_SPECIALTIES as readonly string[]).includes(
    category
  );
}

/** Catalogue order. Only selected specialties that have no ready-made templates. */
export function practitionerAuthoredSelection(
  categories: readonly ServiceCategory[]
): PractitionerAuthoredSpecialty[] {
  return PRACTITIONER_AUTHORED_SPECIALTIES.filter((category) =>
    categories.includes(category)
  );
}

export function templateAvailabilityDisclosure(
  category: PractitionerAuthoredSpecialty
): string {
  return TEMPLATE_DISCLOSURE[category];
}

export function templateAvailabilityDisclosures(
  categories: readonly ServiceCategory[]
): string[] {
  return practitionerAuthoredSelection(categories).map(
    (category) => TEMPLATE_DISCLOSURE[category]
  );
}

export function emptyLibraryNotice(category: ServiceCategory): string | null {
  return isPractitionerAuthoredSpecialty(category)
    ? EMPTY_LIBRARY[category]
    : null;
}

/**
 * Joined empty-library sentences when every selected specialty is
 * practitioner-authored. A clinic that also includes a specialty which can
 * have templates returns null, so the caller keeps a category-scoped sentence
 * and does not describe the whole canonical library as empty.
 */
export function practitionerAuthoredLibraryDetail(
  categories: readonly ServiceCategory[]
): string | null {
  const unique = categories.filter(
    (category, index) => categories.indexOf(category) === index
  );
  if (unique.length === 0) {
    return null;
  }
  const selected = practitionerAuthoredSelection(unique);
  if (selected.length !== unique.length) {
    return null;
  }
  return selected.map((category) => EMPTY_LIBRARY[category]).join(" ");
}
