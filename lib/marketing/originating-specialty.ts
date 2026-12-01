import { SERVICE_CATEGORY_CATALOGUE } from "@/lib/aftercare/service-category";

/**
 * Recent marketing attribution for this browsing context.
 * This is the specialty CTA a visitor used, not the specialty the clinic
 * selects on the registration form, and not proof of the previous page.
 *
 * The value lives in sessionStorage. Some browsers copy that store into a
 * tab opened from the current one, so this is not absolute tab isolation.
 * There is no cookie and no cross-session identifier.
 */
export const ORIGINATING_SPECIALTY_FIELD = "originatingSpecialty";
export const ORIGINATING_SPECIALTY_STORAGE_KEY = "river-originating-specialty";
export const ORIGINATING_SPECIALTY_TTL_MS = 60 * 60 * 1000;

function publicSpecialtySlugs(): Set<string> {
  return new Set(
    SERVICE_CATEGORY_CATALOGUE.flatMap((item) =>
      item.publiclyMarketed ? [item.marketingPath.slice(1)] : []
    )
  );
}

type StoredAttribution = {
  slug: string;
  setAt: number;
};

/**
 * A publicly marketed specialty slug, or null. Unavailable and unknown
 * values are discarded. The catalogue flags are the authority.
 */
export function parseOriginatingSpecialty(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const slug = value.trim().toLowerCase();
  if (!publicSpecialtySlugs().has(slug)) {
    return null;
  }
  return slug;
}

function readRawStoredAttribution(
  raw: string,
  now: number
): StoredAttribution | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") {
    return null;
  }
  const record = parsed as { slug?: unknown; setAt?: unknown };
  const slug = parseOriginatingSpecialty(record.slug);
  if (
    !slug ||
    typeof record.setAt !== "number" ||
    !Number.isFinite(record.setAt)
  ) {
    return null;
  }
  if (
    record.setAt > now ||
    now - record.setAt >= ORIGINATING_SPECIALTY_TTL_MS
  ) {
    return null;
  }
  return { slug, setAt: record.setAt };
}

/**
 * The stored specialty, or null. Reading does not refresh the timestamp.
 * Expired, malformed, and older plain-string values are removed.
 */
export function readStoredOriginatingSpecialty(
  now = Date.now()
): string | null {
  try {
    const raw = sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const stored = readRawStoredAttribution(raw, now);
    if (!stored) {
      sessionStorage.removeItem(ORIGINATING_SPECIALTY_STORAGE_KEY);
      return null;
    }
    return stored.slug;
  } catch {
    return null;
  }
}

export function storeOriginatingSpecialty(
  slug: string,
  now = Date.now()
): void {
  const payload: StoredAttribution = { slug, setAt: now };
  sessionStorage.setItem(
    ORIGINATING_SPECIALTY_STORAGE_KEY,
    JSON.stringify(payload)
  );
}

export function clearStoredOriginatingSpecialty(): void {
  try {
    sessionStorage.removeItem(ORIGINATING_SPECIALTY_STORAGE_KEY);
  } catch {
    // The next registration simply has no source.
  }
}
