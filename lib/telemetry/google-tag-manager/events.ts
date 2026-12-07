import { analyticsOptedOut } from "@/lib/telemetry/commercial-analytics";
import { normalizePathname } from "@/lib/tenancy/paths";
import {
  BILLING_INTERVALS,
  CTA_LOCATIONS,
  OPTIONAL_EVENT_PARAMETERS,
  PAGE_EVENT_FIELDS,
  PLAN_TYPES,
  googleTagManagerPage,
  isCtaTypeForEvent,
  type BillingInterval,
  type CtaLocation,
  type CtaType,
  type MarketingEventName,
  type OptionalEventParameter,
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

let lastPageViewKey: string | null = null;
let enquirySerial = 0;
let activeEnquiryId: string | null = null;
const settledEnquiryIds = new Set<string>();

export type ClickEventInput = {
  cta_location?: string | null;
  cta_type?: string | null;
  plan_type?: string | null;
  billing_interval?: string | null;
};

export function resetMarketingEventsForTests(): void {
  lastPageViewKey = null;
  enquirySerial = 0;
  activeEnquiryId = null;
  settledEnquiryIds.clear();
}

/**
 * Starts one submission lifecycle. Call this only after client validation
 * has passed and the contact action is about to run. The id stays in the
 * module so a strict-mode remount cannot mint a second event, and it is not
 * sent to Google or stored in the database.
 */
export function beginCommercialEnquirySubmission(): string {
  enquirySerial += 1;
  activeEnquiryId = `enquiry-${enquirySerial}`;
  return activeEnquiryId;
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
  pushDataLayerEvent(isolatedEvent("page_view", fields));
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
  pushDataLayerEvent(isolatedEvent(name, fields, params));
  return true;
}

/**
 * One event for the submission started by `beginCommercialEnquirySubmission`.
 * The id is settled on the first call, including when consent or the route
 * blocks transmission, so a later consent grant cannot replay it. A new
 * `beginCommercialEnquirySubmission` is required before another enquiry can
 * count. The id is not included in the payload.
 */
export function trackAcceptedCommercialEnquiry(
  location: LocationSnapshot | null = readLocation()
): boolean {
  const submissionId = activeEnquiryId;
  if (!submissionId || settledEnquiryIds.has(submissionId)) {
    return false;
  }
  settledEnquiryIds.add(submissionId);
  activeEnquiryId = null;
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
  const event = isolatedEvent("generate_lead", fields);
  assertKnownFields("generate_lead", event);
  pushDataLayerEvent(event);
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
  if (ctaType === "select_plan") {
    if (plan !== "essential" && plan !== "practice") {
      return null;
    }
    if (interval !== "monthly" && interval !== "yearly") {
      return null;
    }
  }
  if (ctaType === "talk_to_us" && interval) {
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

/**
 * One message for GTM. Page fields stay populated. Every optional parameter
 * is present on the message: a string when it belongs to this event, and
 * `undefined` when it does not. GTM removes a key set to `undefined` from
 * its abstract model before the event's tags run, so a later event cannot
 * inherit `plan_type` or `billing_interval`. The array itself is only
 * appended to; it is never replaced, and consent messages are left alone.
 */
function isolatedEvent(
  event: MarketingEventName,
  fields: Record<string, string>,
  present: Partial<Record<OptionalEventParameter, string>> = {}
): DataLayerEvent {
  const payload: DataLayerEvent = { event, ...fields };
  for (const key of OPTIONAL_EVENT_PARAMETERS) {
    payload[key] = present[key];
  }
  return payload;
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
