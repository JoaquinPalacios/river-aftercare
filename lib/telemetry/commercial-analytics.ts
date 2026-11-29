import { track } from "@vercel/analytics";

import {
  isRegistrationIntervalQuery,
  isRegistrationPlanQuery,
} from "@/lib/marketing/registration-selection";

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
