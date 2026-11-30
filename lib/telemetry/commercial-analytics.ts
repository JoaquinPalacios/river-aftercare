import { track } from "@vercel/analytics";

import {
  clearStoredOriginatingSpecialty,
  parseOriginatingSpecialty,
  storeOriginatingSpecialty,
} from "@/lib/marketing/originating-specialty";
import {
  isRegistrationIntervalQuery,
  isRegistrationPlanQuery,
} from "@/lib/marketing/registration-selection";

export function analyticsOptedOut(): boolean {
  try {
    return localStorage.getItem("va-disable") === "1";
  } catch {
    return false;
  }
}

/**
 * Catalogue choice only. Callers must not pass email, clinic name, password,
 * tokens, or any other personal information.
 *
 * "Registration" is the existing event name. It records that the browser
 * received the generic registration HTTP 200. That response is also used
 * for the honeypot and for an unexpected throw, so the event is a submission
 * acknowledgement. It is not a created account, a provisioned clinic, a
 * delivered email, an activated trial, or a paid subscription.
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
 * Remembers a public specialty CTA and records the click.
 * An unavailable specialty is ignored and does not clear a previous value.
 * Opt-out clears stored attribution and sends nothing.
 * Storage failure does not throw and does not block the link.
 */
export function rememberSpecialtyAcquisition(
  value: string,
  now = Date.now()
): string | null {
  if (analyticsOptedOut()) {
    clearStoredOriginatingSpecialty();
    return null;
  }
  const slug = parseOriginatingSpecialty(value);
  if (!slug) {
    return null;
  }
  try {
    storeOriginatingSpecialty(slug, now);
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
 * The generic registration HTTP 200 echoed a publicly marketed specialty.
 * Same acknowledgement as "Registration": not an account, a clinic, a trial,
 * or a payment. The name is new in this change, so it can say "submission".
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
    track("Registration submission source", {
      specialty: slug,
      plan,
      interval,
    });
  } catch {
    // Attribution must not block the verification message.
  }
}
