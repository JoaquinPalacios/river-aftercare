import { SERVICE_CATEGORY_CATALOGUE } from "@/lib/aftercare/service-category";

/**
 * Session-only marketing attribution. This is the landing page a visitor
 * left, not the specialty the clinic selects on the registration form.
 */
export const ORIGINATING_SPECIALTY_FIELD = "originatingSpecialty";
export const ORIGINATING_SPECIALTY_STORAGE_KEY = "river-originating-specialty";

const PUBLIC_SPECIALTY_SLUGS = new Set(
  SERVICE_CATEGORY_CATALOGUE.flatMap((item) =>
    item.publiclyMarketed ? [item.marketingPath.slice(1)] : []
  )
);

/**
 * A publicly marketed specialty slug, or null. Unavailable and unknown
 * values are discarded. The catalogue flags are the authority.
 */
export function parseOriginatingSpecialty(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const slug = value.trim().toLowerCase();
  if (!PUBLIC_SPECIALTY_SLUGS.has(slug)) {
    return null;
  }
  return slug;
}

export function readStoredOriginatingSpecialty(): string | null {
  try {
    return parseOriginatingSpecialty(
      sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

export function storeOriginatingSpecialty(slug: string): void {
  sessionStorage.setItem(ORIGINATING_SPECIALTY_STORAGE_KEY, slug);
}

export function clearStoredOriginatingSpecialty(): void {
  try {
    sessionStorage.removeItem(ORIGINATING_SPECIALTY_STORAGE_KEY);
  } catch {
    // The next registration simply has no source.
  }
}
