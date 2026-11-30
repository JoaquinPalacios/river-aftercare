import { track } from "@vercel/analytics";

import {
  parseOriginatingSpecialty,
  storeOriginatingSpecialty,
} from "@/lib/marketing/originating-specialty";
import {
  isRegistrationIntervalQuery,
  isRegistrationPlanQuery,
} from "@/lib/marketing/registration-selection";

function analyticsOptedOut(): boolean {
  try {
    return localStorage.getItem("va-disable") === "1";
  } catch {
    return false;
  }
}

/**
 * Catalogue choice only. Callers must not pass email, clinic name, password,
 * tokens, or any other personal information.
 */
export function trackCommercialSelection(
  name: "Plan selection" | "Registration",
  plan: string,
  interval: string
): void {
  if (
    analyticsOptedOut() ||
    !isRegistrationPlanQuery(plan) ||
    !isRegistrationIntervalQuery(interval)
  ) {
    return;
  }

  try {
    track(name, { plan, interval });
  } catch {
    // Analytics must not block plan selection or account creation.
  }
}

/**
 * Remembers the landing specialty for this tab and records the click.
 * An unavailable specialty is ignored. The link still navigates.
 */
export function rememberSpecialtyAcquisition(value: string): string | null {
  const slug = parseOriginatingSpecialty(value);
  if (!slug) {
    return null;
  }
  try {
    storeOriginatingSpecialty(slug);
  } catch {
    // Attribution is optional. Registration does not depend on storage.
  }
  trackSpecialtyInterest(slug);
  return slug;
}

/** A specialty landing CTA toward pricing. Not a registration or a trial. */
export function trackSpecialtyInterest(specialty: string): void {
  const slug = parseOriginatingSpecialty(specialty);
  if (analyticsOptedOut() || !slug) {
    return;
  }

  try {
    track("Specialty interest", { specialty: slug });
  } catch {
    // A missed click event must not block navigation.
  }
}

/**
 * The generic registration response echoed a publicly marketed specialty.
 * This is not proof of a created account, an activated trial, or a payment.
 */
export function trackRegistrationSource(
  specialty: string,
  plan: string,
  interval: string
): void {
  const slug = parseOriginatingSpecialty(specialty);
  if (
    analyticsOptedOut() ||
    !slug ||
    !isRegistrationPlanQuery(plan) ||
    !isRegistrationIntervalQuery(interval)
  ) {
    return;
  }

  try {
    track("Registration source", { specialty: slug, plan, interval });
  } catch {
    // Attribution must not block the verification message.
  }
}
