/**
 * Public copy and pure link decisions for self-service registration.
 * This module must not import `server-only`: the marketing header imports the labels.
 * The flag itself is read in `registration-offer.ts`.
 */

import {
  registrationPlanHref,
  type RegistrationIntervalQuery,
  type RegistrationPlanQuery,
} from "@/lib/marketing/registration-selection";

export const GET_STARTED_LABEL = "Get started";
export const VIEW_PLANS_LABEL = "View plans";
export const EXPLORE_PLANS_LABEL = "Explore plans";
export const SELECT_PLAN_LABEL = "Select plan";
export const REQUEST_DEMO_LABEL = "Request a demo";
export const SELF_SERVE_CLOSE_BODY =
  "Choose a plan and publish the instructions your practice approves. Patients reopen that page from a link or QR code.";
export const CREATE_ACCOUNT_LABEL = "Create account";
export const PRICING_PAGE_PATH = "/pricing";
export const REGISTRATION_PAGE_PATH = "/register";

const SELF_SERVE_PLAN_IDS = new Set<RegistrationPlanQuery>([
  "essential",
  "practice",
]);

export type MarketingRegistrationOffer =
  | { enabled: false }
  | {
      enabled: true;
      registerHref: string;
    };

export type CataloguePlanLink = {
  id: string;
  ctaLabel: string;
  ctaHref: string;
};

export type CataloguePlanCta = {
  label: string;
  href: string;
  assisted: null;
};

function isSelfServePlan(id: string): id is RegistrationPlanQuery {
  return SELF_SERVE_PLAN_IDS.has(id as RegistrationPlanQuery);
}

/**
 * Essential and Practice can point at registration with the selected plan and
 * billing interval. Group, and every plan while registration is off, keep the
 * plan's own assisted link. The href carries no price.
 */
export function cataloguePlanCta(
  plan: CataloguePlanLink,
  offer: MarketingRegistrationOffer,
  interval: RegistrationIntervalQuery = "monthly"
): CataloguePlanCta {
  if (!offer.enabled || !isSelfServePlan(plan.id)) {
    return {
      label: plan.ctaLabel,
      href: plan.ctaHref,
      assisted: null,
    };
  }

  return {
    label: SELECT_PLAN_LABEL,
    href: registrationPlanHref(offer.registerHref, plan.id, interval),
    assisted: null,
  };
}
