/**
 * Origin-scoped analytics consent.
 *
 * localStorage is scoped to the exact origin, so a choice on
 * `https://riveraftercare.com.au` is not visible to `app.` or clinic
 * hostnames. A cookie on `.riveraftercare.com.au` would be sent to those
 * hosts. The theme cookie uses that parent domain; this record must not.
 */

export const ANALYTICS_CONSENT_STORAGE_KEY =
  "river-aftercare:analytics-consent";

export const ANALYTICS_CONSENT_VERSION = 1;

/** Six months. A returning visitor is asked again after this. */
export const ANALYTICS_CONSENT_TTL_MS = 180 * 24 * 60 * 60 * 1000;

const FUTURE_SKEW_MS = 5 * 60 * 1000;
const EXPIRY_SKEW_MS = 24 * 60 * 60 * 1000;

export type AnalyticsConsentChoice = "granted" | "denied";

export type AnalyticsConsentRecord = {
  v: typeof ANALYTICS_CONSENT_VERSION;
  analytics: AnalyticsConsentChoice;
  updatedAt: string;
  expiresAt: string;
};

export type ConsentStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
};

let memoryChoice: AnalyticsConsentChoice | null = null;

export function resetAnalyticsConsentMemory(): void {
  memoryChoice = null;
}

export function createAnalyticsConsentRecord(
  choice: AnalyticsConsentChoice,
  now = Date.now()
): AnalyticsConsentRecord {
  return {
    v: ANALYTICS_CONSENT_VERSION,
    analytics: choice,
    updatedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + ANALYTICS_CONSENT_TTL_MS).toISOString(),
  };
}

export function parseAnalyticsConsent(
  raw: string | null | undefined,
  now = Date.now()
): AnalyticsConsentRecord | null {
  if (!raw) {
    return null;
  }

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  if (record.v !== ANALYTICS_CONSENT_VERSION) {
    return null;
  }
  if (record.analytics !== "granted" && record.analytics !== "denied") {
    return null;
  }
  if (
    typeof record.updatedAt !== "string" ||
    typeof record.expiresAt !== "string"
  ) {
    return null;
  }

  const updated = Date.parse(record.updatedAt);
  const expires = Date.parse(record.expiresAt);
  if (!Number.isFinite(updated) || !Number.isFinite(expires)) {
    return null;
  }
  if (updated > now + FUTURE_SKEW_MS) {
    return null;
  }
  if (expires <= now) {
    return null;
  }
  if (expires > updated + ANALYTICS_CONSENT_TTL_MS + EXPIRY_SKEW_MS) {
    return null;
  }

  return {
    v: ANALYTICS_CONSENT_VERSION,
    analytics: record.analytics,
    updatedAt: record.updatedAt,
    expiresAt: record.expiresAt,
  };
}

export function readStoredAnalyticsConsent(
  storage: ConsentStorage | null = browserStorage(),
  now = Date.now()
): AnalyticsConsentRecord | null {
  if (!storage) {
    return null;
  }
  try {
    return parseAnalyticsConsent(
      storage.getItem(ANALYTICS_CONSENT_STORAGE_KEY),
      now
    );
  } catch {
    return null;
  }
}

export function writeAnalyticsConsent(
  choice: AnalyticsConsentChoice,
  storage: ConsentStorage | null = browserStorage(),
  now = Date.now()
): AnalyticsConsentRecord | null {
  const record = createAnalyticsConsentRecord(choice, now);
  memoryChoice = choice;
  if (!storage) {
    return record;
  }
  try {
    storage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, JSON.stringify(record));
    return record;
  } catch {
    return record;
  }
}

/**
 * Stored choice when it is valid. An explicit choice that could not be
 * written still lives in memory until reload. A stored record that is
 * expired, malformed, or the wrong version does not. That record must not
 * keep Google measurement running.
 */
export function currentAnalyticsConsent(
  storage: ConsentStorage | null = browserStorage(),
  now = Date.now()
): AnalyticsConsentChoice | null {
  if (!storage) {
    return memoryChoice;
  }

  let raw: string | null;
  try {
    raw = storage.getItem(ANALYTICS_CONSENT_STORAGE_KEY);
  } catch {
    return memoryChoice;
  }

  if (raw === null) {
    return memoryChoice;
  }

  const stored = parseAnalyticsConsent(raw, now);
  if (!stored) {
    memoryChoice = null;
    return null;
  }

  memoryChoice = stored.analytics;
  return stored.analytics;
}

function browserStorage(): ConsentStorage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
