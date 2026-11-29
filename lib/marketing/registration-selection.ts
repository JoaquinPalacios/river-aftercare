/**
 * Public plan and billing-interval selection for the existing registration form.
 * The query only names a catalogue choice. Prices, discounts, entitlements,
 * and trial eligibility stay on the server and are never read from the URL.
 */

export const REGISTRATION_PLAN_QUERY = {
  essential: "ESSENTIAL",
  practice: "PRACTICE",
} as const;

export const REGISTRATION_INTERVAL_QUERY = {
  monthly: "MONTHLY",
  yearly: "YEARLY",
} as const;

export type RegistrationPlanQuery = keyof typeof REGISTRATION_PLAN_QUERY;
export type RegistrationIntervalQuery =
  keyof typeof REGISTRATION_INTERVAL_QUERY;
export type RegistrationPlanCode =
  (typeof REGISTRATION_PLAN_QUERY)[RegistrationPlanQuery];
export type RegistrationIntervalCode =
  (typeof REGISTRATION_INTERVAL_QUERY)[RegistrationIntervalQuery];

export const DEFAULT_REGISTRATION_PLAN_QUERY: RegistrationPlanQuery =
  "essential";
export const DEFAULT_REGISTRATION_INTERVAL_QUERY: RegistrationIntervalQuery =
  "monthly";

export type RegistrationSelection = {
  plan: RegistrationPlanCode;
  interval: RegistrationIntervalCode;
  planQuery: RegistrationPlanQuery;
  intervalQuery: RegistrationIntervalQuery;
};

function singleQueryValue(
  value: string | string[] | undefined
): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export function isRegistrationPlanQuery(
  value: string | undefined
): value is RegistrationPlanQuery {
  return value === "essential" || value === "practice";
}

export function isRegistrationIntervalQuery(
  value: string | undefined
): value is RegistrationIntervalQuery {
  return value === "monthly" || value === "yearly";
}

/**
 * Invalid, missing, repeated, or unsupported values use the catalogue defaults.
 * Group and any other plan are unsupported. Each parameter is validated on its own.
 */
export function registrationSelectionFromSearch(search: {
  plan?: string | string[] | undefined;
  interval?: string | string[] | undefined;
}): RegistrationSelection {
  const planValue = singleQueryValue(search.plan);
  const intervalValue = singleQueryValue(search.interval);
  const planQuery = isRegistrationPlanQuery(planValue)
    ? planValue
    : DEFAULT_REGISTRATION_PLAN_QUERY;
  const intervalQuery = isRegistrationIntervalQuery(intervalValue)
    ? intervalValue
    : DEFAULT_REGISTRATION_INTERVAL_QUERY;

  return {
    plan: REGISTRATION_PLAN_QUERY[planQuery],
    interval: REGISTRATION_INTERVAL_QUERY[intervalQuery],
    planQuery,
    intervalQuery,
  };
}

/** Absolute staff registration URL plus the validated plan and interval. */
export function registrationPlanHref(
  registerHref: string,
  plan: RegistrationPlanQuery,
  interval: RegistrationIntervalQuery
): string {
  const url = new URL(registerHref);
  url.search = "";
  url.hash = "";
  url.searchParams.set("plan", plan);
  url.searchParams.set("interval", interval);
  return url.toString();
}
