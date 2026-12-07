import { normalizePathname } from "@/lib/tenancy/paths";
import { isGoogleTagManagerPagePath } from "@/lib/telemetry/google-tag-manager/contract";

export type PageLocationInput = {
  origin: string;
  pathname: string;
  search?: string;
};

/**
 * HTTPS origins whose path, query, and fragment are never sent.
 * Only the origin is retained, and only for these hosts.
 * Other Google country domains are omitted on purpose: a wildcard would
 * also match hosts that are not search pages.
 */
export const EXTERNAL_REFERRER_ORIGINS = [
  "https://www.google.com",
  "https://www.google.com.au",
  "https://www.bing.com",
  "https://duckduckgo.com",
  "https://www.duckduckgo.com",
  "https://search.yahoo.com",
  "https://au.search.yahoo.com",
  "https://www.linkedin.com",
] as const;

const EXTERNAL_REFERRER_ORIGIN_SET = new Set<string>(EXTERNAL_REFERRER_ORIGINS);

/**
 * Origin plus allowlisted pathname. The query string is never copied.
 * Campaign parameters can carry names, email addresses, or clinic
 * identifiers, and a character allowlist does not detect that.
 */
export function sanitizePageLocation(input: PageLocationInput): string | null {
  let url: URL;
  try {
    url = new URL(input.origin);
  } catch {
    return null;
  }
  if (url.username || url.password || url.search || url.hash) {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return null;
  }

  const pathname = normalizePathname(input.pathname);
  if (!isGoogleTagManagerPagePath(pathname)) {
    return null;
  }

  return `${url.origin}${pathname}`;
}

/**
 * Same-site allowlisted referrers keep origin and pathname only.
 * Approved external referrers keep the HTTPS origin only.
 * Clinic, demo, staff, and every other host become an empty string.
 */
export function sanitizePageReferrer(
  referrer: string,
  currentHostname: string
): string {
  if (!referrer || !currentHostname) {
    return "";
  }

  let url: URL;
  try {
    url = new URL(referrer);
  } catch {
    return "";
  }
  if (url.username || url.password) {
    return "";
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return "";
  }

  if (url.hostname === currentHostname) {
    const pathname = normalizePathname(url.pathname);
    if (!isGoogleTagManagerPagePath(pathname)) {
      return "";
    }
    return `${url.origin}${pathname}`;
  }

  if (url.protocol !== "https:") {
    return "";
  }
  if (!EXTERNAL_REFERRER_ORIGIN_SET.has(url.origin)) {
    return "";
  }
  return url.origin;
}
