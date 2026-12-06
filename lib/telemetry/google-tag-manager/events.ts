import { analyticsOptedOut } from "@/lib/telemetry/commercial-analytics";
import { normalizePathname } from "@/lib/tenancy/paths";
import {
  BILLING_INTERVALS,
  CTA_LOCATIONS,
  PAGE_EVENT_FIELDS,
  PLAN_TYPES,
  googleTagManagerPage,
  isCtaTypeForEvent,
  type BillingInterval,
  type CtaLocation,
  type CtaType,
  type MarketingEventName,
  type PlanType,
} from "@/lib/telemetry/google-tag-manager/contract";
import { currentAnalyticsConsent } from "@/lib/telemetry/google-tag-manager/consent";
import {
  isGoogleTagManagerInserted,
  pushDataLayerEvent,
  type DataLayerEvent,
} from "@/lib/telemetry/google-tag-manager/loader";
import {
  sanitizePageLocation,
  sanitizePageReferrer,
} from "@/lib/telemetry/google-tag-manager/sanitize";

const LEAD_DEDUPE_MS = 1500;

let lastPageViewKey: string | null = null;
let lastLeadEmittedAt = 0;

export type ClickEventInput = {
  cta_location?: string | null;
  cta_type?: string | null;
  plan_type?: string | null;
  billing_interval?: string | null;
};

export function resetMarketingEventsForTests(): void {
  lastPageViewKey = null;
  lastLeadEmittedAt = 0;
}

export function transmissionAllowed(pathname = currentPathname()): boolean {
  if (!isGoogleTagManagerInserted() || analyticsOptedOut()) {
    return false;
  }
  if (!googleTagManagerPage(pathname)) {
    return false;
  }
  return currentAnalyticsConsent() === "granted";
}

/**
 * One pageview for a sanitized location. Calls before consent are dropped
 * and are not replayed. A repeated call for the same location is ignored
 * unless `force` is set for a restored document.
 */
export function emitPageView(options?: {
  force?: boolean;
  location?: LocationSnapshot;
}): boolean {
  const snapshot = options?.location ?? readLocation();
  if (!snapshot || !transmissionAllowed(snapshot.pathname)) {
    return false;
  }
  const fields = pageFields(snapshot);
  if (!fields) {
    return false;
  }
  const key = fields.page_location;
  if (!options?.force && lastPageViewKey === key) {
    return false;
  }
  lastPageViewKey = key;
  pushDataLayerEvent({ event: "page_view", ...fields });
  return true;
}

export function trackMarketingClick(
  name: string,
  input: ClickEventInput,
  location: LocationSnapshot | null = readLocation()
): boolean {
  if (
    name !== "demo_cta_click" &&
    name !== "demo_view_click" &&
    name !== "pricing_cta_click"
  ) {
    return false;
  }
  if (!location || !transmissionAllowed(location.pathname)) {
    return false;
  }

  const params = clickParams(name, input);
  if (!params) {
    return false;
  }
  const fields = pageFields(location);
  if (!fields) {
    return false;
  }
  pushDataLayerEvent({ event: name, ...fields, ...params });
  return true;
}

/**
 * Successful commercial enquiry only. Pre-consent calls are not stored.
 * A second call inside the dedupe window is ignored so a duplicate success
 * render does not increment the conversion. A later enquiry can still count.
 * Analytics failures return false and must not affect enquiry delivery.
 */
export function trackAcceptedCommercialEnquiry(
  now = Date.now(),
  location: LocationSnapshot | null = readLocation()
): boolean {
  if (now - lastLeadEmittedAt < LEAD_DEDUPE_MS) {
    return false;
  }
  if (!location || !transmissionAllowed(location.pathname)) {
    return false;
  }
  if (location.pathname !== "/contact") {
    return false;
  }
  const fields = pageFields(location);
  if (!fields) {
    return false;
  }
  const event: DataLayerEvent = { event: "generate_lead", ...fields };
  assertKnownFields("generate_lead", event);
  pushDataLayerEvent(event);
  lastLeadEmittedAt = now;
  return true;
}

export type LocationSnapshot = {
  origin: string;
  hostname: string;
  pathname: string;
  search: string;
  referrer: string;
};

function clickParams(
  name: Exclude<MarketingEventName, "page_view" | "generate_lead">,
  input: ClickEventInput
): Record<string, string> | null {
  const ctaLocation = input.cta_location ?? "";
  const ctaType = input.cta_type ?? "";
  if (
    !isEnum(CTA_LOCATIONS, ctaLocation) ||
    !isCtaTypeForEvent(name, ctaType)
  ) {
    return null;
  }

  const params: Record<string, string> = {
    cta_location: ctaLocation,
    cta_type: ctaType,
  };

  const plan = input.plan_type ?? "";
  const interval = input.billing_interval ?? "";
  if (plan || interval) {
    if (name !== "pricing_cta_click") {
      return null;
    }
  }
  if (plan) {
    if (!isEnum(PLAN_TYPES, plan)) {
      return null;
    }
    params.plan_type = plan;
  }
  if (interval) {
    if (!isEnum(BILLING_INTERVALS, interval)) {
      return null;
    }
    params.billing_interval = interval;
  }
  if (
    ctaType === "select_plan" &&
    (!params.plan_type || !params.billing_interval)
  ) {
    return null;
  }
  if (
    ctaType === "talk_to_us" &&
    params.plan_type &&
    params.plan_type !== "group"
  ) {
    return null;
  }
  if (ctaType !== "select_plan" && ctaType !== "talk_to_us") {
    if (params.plan_type || params.billing_interval) {
      return null;
    }
  }

  return params;
}

function pageFields(location: LocationSnapshot): Record<string, string> | null {
  const page = googleTagManagerPage(location.pathname);
  if (!page) {
    return null;
  }
  const pageLocation = sanitizePageLocation({
    origin: location.origin,
    pathname: location.pathname,
    search: location.search,
  });
  if (!pageLocation) {
    return null;
  }
  const fields: Record<string, string> = {
    page_category: page.page_category,
    practice_specialty: page.practice_specialty,
    page_location: pageLocation,
    page_path: location.pathname,
    page_title: page.page_title,
    page_referrer: sanitizePageReferrer(location.referrer, location.hostname),
  };
  for (const key of Object.keys(fields)) {
    if (!(PAGE_EVENT_FIELDS as readonly string[]).includes(key)) {
      return null;
    }
  }
  return fields;
}

function assertKnownFields(
  name: MarketingEventName,
  event: DataLayerEvent
): void {
  if (event.event !== name) {
    throw new Error("Unexpected analytics event");
  }
}

function currentPathname(): string {
  if (typeof window === "undefined") {
    return "";
  }
  return normalizePathname(window.location.pathname);
}

function readLocation(): LocationSnapshot | null {
  if (typeof window === "undefined") {
    return null;
  }
  return {
    origin: window.location.origin,
    hostname: window.location.hostname,
    pathname: normalizePathname(window.location.pathname),
    search: window.location.search,
    referrer: document.referrer,
  };
}

function isEnum<T extends string>(
  values: readonly T[],
  value: string
): value is T {
  return (values as readonly string[]).includes(value);
}

export type { CtaLocation, CtaType, PlanType, BillingInterval };
