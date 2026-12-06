import { normalizePathname } from "@/lib/tenancy/paths";
import {
  CAMPAIGN_QUERY_PARAMS,
  isGoogleTagManagerPagePath,
} from "@/lib/telemetry/google-tag-manager/contract";

const CAMPAIGN_VALUE = /^[A-Za-z0-9._~-]{1,80}$/;

export type PageLocationInput = {
  origin: string;
  pathname: string;
  search?: string;
};

/**
 * Origin plus allowlisted pathname, plus only well-formed campaign parameters.
 * Click ids, form fields, and every other query key are dropped.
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

  const search = new URLSearchParams();
  const source = new URLSearchParams(input.search ?? "");
  for (const key of CAMPAIGN_QUERY_PARAMS) {
    const value = source.get(key);
    if (value && CAMPAIGN_VALUE.test(value)) {
      search.set(key, value);
    }
  }

  const query = search.toString();
  return `${url.origin}${pathname}${query ? `?${query}` : ""}`;
}

/**
 * Same-site allowlisted referrers keep origin and pathname only.
 * Other hosts, including clinic and demo subdomains, become an empty string
 * so a patient guide URL is not forwarded.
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

  if (url.hostname !== currentHostname) {
    return "";
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return "";
  }

  const pathname = normalizePathname(url.pathname);
  if (!isGoogleTagManagerPagePath(pathname)) {
    return "";
  }

  return `${url.origin}${pathname}`;
}
