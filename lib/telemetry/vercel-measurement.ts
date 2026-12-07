import { parseOriginatingSpecialty } from "@/lib/marketing/originating-specialty";
import {
  isRegistrationIntervalQuery,
  isRegistrationPlanQuery,
} from "@/lib/marketing/registration-selection";
import { normalizePathname } from "@/lib/tenancy/paths";
import { GTM_PRODUCTION_HOSTNAME } from "@/lib/telemetry/google-tag-manager/contract";
import { isApprovedMeasurementHostname } from "@/lib/telemetry/google-tag-manager/hostname";

/**
 * Public marketing documents that may send Vercel Web Analytics and Speed
 * Insights. This list is intentional. A new route is not measured until it
 * is added here. Privacy and terms are included. Patient, staff, auth,
 * billing, and unknown paths are not.
 */
export const VERCEL_MEASUREMENT_PAGE_PATHS = [
  "/",
  "/about",
  "/clinics",
  "/pricing",
  "/contact",
  "/dental",
  "/oral-surgery",
  "/physiotherapy",
  "/chiropractic",
  "/podiatry",
  "/cosmetic-clinics",
  "/dermatology",
  "/ophthalmology",
  "/privacy",
  "/terms",
] as const;

export type VercelMeasurementPagePath =
  (typeof VERCEL_MEASUREMENT_PAGE_PATHS)[number];

const MEASUREMENT_PATHS = new Set<string>(VERCEL_MEASUREMENT_PAGE_PATHS);

/**
 * Catalogue events already emitted by the marketing site. Any other name
 * or field is dropped. Registration pages do not load the script; these
 * names stay listed so a stray event cannot grow new fields.
 */
const COMMERCIAL_EVENT_FIELDS = {
  "Plan selection": ["plan", "interval"],
  Registration: ["plan", "interval"],
  "Specialty interest": ["specialty"],
  "Registration submission source": ["specialty", "plan", "interval"],
} as const;

type CommercialEventName = keyof typeof COMMERCIAL_EVENT_FIELDS;

export function isVercelMeasurementPath(
  pathname: string
): pathname is VercelMeasurementPagePath {
  return MEASUREMENT_PATHS.has(normalizePathname(pathname));
}

/**
 * Production measurement is `https://riveraftercare.com.au` with no port.
 * `localhost` is the development and Playwright host only. Preview
 * hostnames, `www`, staff, demo, and clinic hosts are rejected.
 */
export function isVercelMeasurementLocation(location: {
  hostname: string;
  protocol: string;
  port: string;
}): boolean {
  if (location.hostname === GTM_PRODUCTION_HOSTNAME) {
    return isApprovedMeasurementHostname(location, GTM_PRODUCTION_HOSTNAME);
  }
  if (location.hostname === "localhost") {
    return isApprovedMeasurementHostname(location, "localhost");
  }
  return false;
}

export function sanitizedMeasurementUrl(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.username || url.password) {
    return null;
  }

  const documentUrl = currentDocumentUrl();
  if (documentUrl && url.hostname !== documentUrl.hostname) {
    return null;
  }

  if (
    !isVercelMeasurementLocation({
      hostname: url.hostname,
      protocol: url.protocol,
      port: url.port,
    })
  ) {
    return null;
  }

  let pathname: string;
  try {
    pathname = normalizePathname(url.pathname);
  } catch {
    return null;
  }
  if (!isVercelMeasurementPath(pathname)) {
    return null;
  }

  url.pathname = pathname;
  url.search = "";
  url.hash = "";
  return url.toString();
}

/**
 * The analytics script appends `document.referrer` after `beforeSend` when
 * that string does not contain the current host. A path, query, fragment,
 * or non-HTTPS referrer cannot be redacted in place, so the event is
 * dropped. An origin-only HTTPS referrer is left for the script to attach.
 */
export function crossOriginReferrerBlocksMeasurement(
  referrer: string,
  documentHost: string
): boolean {
  if (!referrer || !documentHost || referrer.includes(documentHost)) {
    return false;
  }
  try {
    const url = new URL(referrer);
    return !(
      url.protocol === "https:" &&
      url.username === "" &&
      url.password === "" &&
      url.search === "" &&
      url.hash === "" &&
      (url.pathname === "/" || url.pathname === "")
    );
  } catch {
    return true;
  }
}

export function sanitizeCommercialEventPayload(
  payload: unknown
): { name: CommercialEventName; data: Record<string, string> } | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const record = payload as { name?: unknown; data?: unknown };
  if (!isCommercialEventName(record.name)) {
    return null;
  }
  if (
    !record.data ||
    typeof record.data !== "object" ||
    Array.isArray(record.data)
  ) {
    return null;
  }

  const allowed = COMMERCIAL_EVENT_FIELDS[record.name];
  const data = record.data as Record<string, unknown>;
  const keys = Object.keys(data);
  if (keys.length !== allowed.length) {
    return null;
  }
  for (const key of keys) {
    if (!(allowed as readonly string[]).includes(key)) {
      return null;
    }
  }

  const cleaned: Record<string, string> = {};
  for (const key of allowed) {
    const value = data[key];
    if (typeof value !== "string" || !isAllowedCommercialValue(key, value)) {
      return null;
    }
    cleaned[key] = value;
  }
  return { name: record.name, data: cleaned };
}

function isCommercialEventName(value: unknown): value is CommercialEventName {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(COMMERCIAL_EVENT_FIELDS, value)
  );
}

function isAllowedCommercialValue(key: string, value: string): boolean {
  if (key === "plan") {
    return isRegistrationPlanQuery(value);
  }
  if (key === "interval") {
    return isRegistrationIntervalQuery(value);
  }
  if (key === "specialty") {
    return parseOriginatingSpecialty(value) === value;
  }
  return false;
}

function currentDocumentUrl(): URL | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return new URL(window.location.href);
  } catch {
    return null;
  }
}
