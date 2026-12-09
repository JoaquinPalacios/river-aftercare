/**
 * Application contract for the privacy-first Google Tag Manager loader.
 * This module is safe to import from client components. It does not read
 * environment variables and it does not contain a container id.
 */

export const GTM_CONTAINER_ID_PATTERN = /^GTM-[A-Z0-9]{6,12}$/;

/**
 * GA4 web-stream measurement ids are `G-` plus 10 uppercase letters or digits.
 * A shorter, longer, lowercase, or non-string value fails closed.
 */
export const GA4_MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]{10}$/;

/** Canonical production apex. Tenant and staff hosts are never accepted. */
export const GTM_PRODUCTION_HOSTNAME = "riveraftercare.com.au";

export const GTM_SCRIPT_ORIGIN = "https://www.googletagmanager.com";

/** Same-origin stand-in used only by the local harness. It is not a Google host. */
export const GTM_HARNESS_SCRIPT_PATH = "/__river/gtm-test.js";

export const GTM_SCRIPT_ELEMENT_ID = "river-aftercare-gtm";

export const OPEN_PRIVACY_PREFERENCES_EVENT = "river:open-privacy-preferences";

/**
 * Commercial marketing routes that may load Google Tag Manager.
 * Public legal pages are intentionally absent.
 */
export const GOOGLE_TAG_MANAGER_PAGE_PATHS = [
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
] as const;

export type GoogleTagManagerPagePath =
  (typeof GOOGLE_TAG_MANAGER_PAGE_PATHS)[number];

export const PAGE_CATEGORIES = [
  "home",
  "about",
  "clinics",
  "pricing",
  "contact",
  "specialty",
] as const;

export type PageCategory = (typeof PAGE_CATEGORIES)[number];

export const PRACTICE_SPECIALTIES = [
  "none",
  "dental",
  "oral-surgery",
  "physiotherapy",
  "chiropractic",
  "podiatry",
  "cosmetic-clinics",
  "dermatology",
  "ophthalmology",
] as const;

export type PracticeSpecialty = (typeof PRACTICE_SPECIALTIES)[number];

export type GoogleTagManagerPageDescriptor = {
  page_category: PageCategory;
  practice_specialty: PracticeSpecialty;
  /** Fixed label. Never the document title or an operator SEO override. */
  page_title: string;
};

export const GOOGLE_TAG_MANAGER_PAGES: Record<
  GoogleTagManagerPagePath,
  GoogleTagManagerPageDescriptor
> = {
  "/": {
    page_category: "home",
    practice_specialty: "none",
    page_title: "Home",
  },
  "/about": {
    page_category: "about",
    practice_specialty: "none",
    page_title: "About",
  },
  "/clinics": {
    page_category: "clinics",
    practice_specialty: "none",
    page_title: "Clinics",
  },
  "/pricing": {
    page_category: "pricing",
    practice_specialty: "none",
    page_title: "Pricing",
  },
  "/contact": {
    page_category: "contact",
    practice_specialty: "none",
    page_title: "Contact",
  },
  "/dental": {
    page_category: "specialty",
    practice_specialty: "dental",
    page_title: "Dental",
  },
  "/oral-surgery": {
    page_category: "specialty",
    practice_specialty: "oral-surgery",
    page_title: "Oral surgery",
  },
  "/physiotherapy": {
    page_category: "specialty",
    practice_specialty: "physiotherapy",
    page_title: "Physiotherapy",
  },
  "/chiropractic": {
    page_category: "specialty",
    practice_specialty: "chiropractic",
    page_title: "Chiropractic",
  },
  "/podiatry": {
    page_category: "specialty",
    practice_specialty: "podiatry",
    page_title: "Podiatry",
  },
  "/cosmetic-clinics": {
    page_category: "specialty",
    practice_specialty: "cosmetic-clinics",
    page_title: "Cosmetic clinics",
  },
  "/dermatology": {
    page_category: "specialty",
    practice_specialty: "dermatology",
    page_title: "Dermatology",
  },
  "/ophthalmology": {
    page_category: "specialty",
    practice_specialty: "ophthalmology",
    page_title: "Ophthalmology",
  },
};

export const MARKETING_EVENT_NAMES = [
  "page_view",
  "demo_cta_click",
  "demo_view_click",
  "pricing_cta_click",
  "generate_lead",
] as const;

export type MarketingEventName = (typeof MARKETING_EVENT_NAMES)[number];

export const CTA_LOCATIONS = [
  "header",
  "mobile_nav",
  "hero",
  "close",
  "pricing_card",
  "contact_success",
  "inline",
] as const;

export type CtaLocation = (typeof CTA_LOCATIONS)[number];

export const CTA_TYPES = [
  "demo_request",
  "view_demo",
  "view_plans",
  "view_pricing",
  "select_plan",
  "get_started",
  "explore_plans",
  "talk_to_us",
] as const;

export type CtaType = (typeof CTA_TYPES)[number];

export const PLAN_TYPES = ["essential", "practice", "group"] as const;

export type PlanType = (typeof PLAN_TYPES)[number];

export const BILLING_INTERVALS = ["monthly", "yearly"] as const;

export type BillingInterval = (typeof BILLING_INTERVALS)[number];

/**
 * Campaign query names are recognised so they can be stripped.
 * Free-form values are not forwarded. A length and character check cannot
 * show that a value is free of names, email addresses, or clinic identifiers.
 */
export const STRIPPED_CAMPAIGN_QUERY_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;

/** Page fields attached to every transmitted event. */
export const PAGE_EVENT_FIELDS = [
  "page_category",
  "practice_specialty",
  "page_location",
  "page_path",
  "page_title",
  "page_referrer",
] as const;

export type PageEventField = (typeof PAGE_EVENT_FIELDS)[number];

/**
 * Optional click parameters. Every transmitted event names each of these
 * keys. An absent value is JavaScript `undefined`, which clears that key in
 * GTM's abstract model. The string "undefined", null, and "" are not used.
 */
export const OPTIONAL_EVENT_PARAMETERS = [
  "cta_location",
  "cta_type",
  "plan_type",
  "billing_interval",
] as const;

export type OptionalEventParameter = (typeof OPTIONAL_EVENT_PARAMETERS)[number];

export type GoogleTagManagerPublicConfig = {
  containerId: string;
  measurementId: string;
  mode: "production" | "harness";
  hostname: string;
};

/**
 * Rejects non-strings before the pattern runs. `RegExp.test` would coerce
 * numbers and objects, and a coerced value must not pass.
 */
export function isGoogleTagManagerContainerId(value: unknown): value is string {
  return typeof value === "string" && GTM_CONTAINER_ID_PATTERN.test(value);
}

export function isGa4MeasurementId(value: unknown): value is string {
  return typeof value === "string" && GA4_MEASUREMENT_ID_PATTERN.test(value);
}

export function isGoogleTagManagerPagePath(
  pathname: string
): pathname is GoogleTagManagerPagePath {
  return (GOOGLE_TAG_MANAGER_PAGE_PATHS as readonly string[]).includes(
    pathname
  );
}

export function googleTagManagerPage(
  pathname: string
): GoogleTagManagerPageDescriptor | null {
  if (!isGoogleTagManagerPagePath(pathname)) {
    return null;
  }
  return GOOGLE_TAG_MANAGER_PAGES[pathname];
}

const CTA_TYPES_BY_EVENT: Record<
  Exclude<MarketingEventName, "page_view" | "generate_lead">,
  readonly CtaType[]
> = {
  demo_cta_click: ["demo_request"],
  demo_view_click: ["view_demo"],
  pricing_cta_click: [
    "view_plans",
    "view_pricing",
    "select_plan",
    "get_started",
    "explore_plans",
    "talk_to_us",
  ],
};

export function isCtaTypeForEvent(
  event: MarketingEventName,
  ctaType: string
): ctaType is CtaType {
  if (
    event !== "demo_cta_click" &&
    event !== "demo_view_click" &&
    event !== "pricing_cta_click"
  ) {
    return false;
  }
  return (CTA_TYPES_BY_EVENT[event] as readonly string[]).includes(ctaType);
}
