import {
  isCtaTypeForEvent,
  type CtaLocation,
  type CtaType,
  type MarketingEventName,
} from "@/lib/telemetry/google-tag-manager/contract";

export const RIVER_ANALYTICS_EVENT = "data-river-analytics-event";
export const RIVER_ANALYTICS_CTA_LOCATION = "data-river-analytics-cta-location";
export const RIVER_ANALYTICS_CTA_TYPE = "data-river-analytics-cta-type";
export const RIVER_ANALYTICS_PLAN_TYPE = "data-river-analytics-plan-type";
export const RIVER_ANALYTICS_BILLING_INTERVAL =
  "data-river-analytics-billing-interval";

type AnalyticsAttributeMap = Record<string, string>;

const LABEL_EVENTS: Record<
  string,
  {
    event: Exclude<MarketingEventName, "page_view" | "generate_lead">;
    ctaType: CtaType;
  }
> = {
  "/contact|Request a demo": {
    event: "demo_cta_click",
    ctaType: "demo_request",
  },
  "/pricing|View plans": {
    event: "pricing_cta_click",
    ctaType: "view_plans",
  },
  "/pricing|View pricing": {
    event: "pricing_cta_click",
    ctaType: "view_pricing",
  },
  "/pricing|Pricing": {
    event: "pricing_cta_click",
    ctaType: "view_pricing",
  },
  "/pricing|Get started": {
    event: "pricing_cta_click",
    ctaType: "get_started",
  },
  "/pricing|Explore plans": {
    event: "pricing_cta_click",
    ctaType: "explore_plans",
  },
};

/**
 * Explicit href and label pairs. Other links, including "Tell us about your
 * clinic", are left unmeasured rather than guessed into an event.
 */
export function knownCommercialLinkAnalytics(
  href: string,
  label: string,
  ctaLocation: CtaLocation
): AnalyticsAttributeMap {
  const match = LABEL_EVENTS[`${href}|${label}`];
  if (!match || !isCtaTypeForEvent(match.event, match.ctaType)) {
    return {};
  }
  return {
    [RIVER_ANALYTICS_EVENT]: match.event,
    [RIVER_ANALYTICS_CTA_LOCATION]: ctaLocation,
    [RIVER_ANALYTICS_CTA_TYPE]: match.ctaType,
  };
}

export function demoViewAnalytics(
  ctaLocation: CtaLocation
): AnalyticsAttributeMap {
  return {
    [RIVER_ANALYTICS_EVENT]: "demo_view_click",
    [RIVER_ANALYTICS_CTA_LOCATION]: ctaLocation,
    [RIVER_ANALYTICS_CTA_TYPE]: "view_demo",
  };
}

export function selectPlanAnalytics(
  planType: "essential" | "practice",
  billingInterval: "monthly" | "yearly"
): AnalyticsAttributeMap {
  return {
    [RIVER_ANALYTICS_EVENT]: "pricing_cta_click",
    [RIVER_ANALYTICS_CTA_LOCATION]: "pricing_card",
    [RIVER_ANALYTICS_CTA_TYPE]: "select_plan",
    [RIVER_ANALYTICS_PLAN_TYPE]: planType,
    [RIVER_ANALYTICS_BILLING_INTERVAL]: billingInterval,
  };
}

export function talkToUsAnalytics(): AnalyticsAttributeMap {
  return {
    [RIVER_ANALYTICS_EVENT]: "pricing_cta_click",
    [RIVER_ANALYTICS_CTA_LOCATION]: "pricing_card",
    [RIVER_ANALYTICS_CTA_TYPE]: "talk_to_us",
    [RIVER_ANALYTICS_PLAN_TYPE]: "group",
  };
}
