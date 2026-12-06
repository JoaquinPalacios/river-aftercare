import type { AnalyticsConsentChoice } from "@/lib/telemetry/google-tag-manager/consent";

export type ReconcileDecision = "load" | "idle" | "reload";

/**
 * Fail closed. A loaded container is removed by reloading into a document
 * that will not request it. Deleting the script node is not treated as
 * isolation.
 */
export function reconcileGoogleTagManager(input: {
  configured: boolean;
  hostnameApproved: boolean;
  pathAllowed: boolean;
  consent: AnalyticsConsentChoice | null;
  founderOptOut: boolean;
  scriptInserted: boolean;
}): ReconcileDecision {
  const allowed =
    input.configured &&
    input.hostnameApproved &&
    input.pathAllowed &&
    input.consent === "granted" &&
    !input.founderOptOut;

  if (!allowed) {
    return input.scriptInserted ? "reload" : "idle";
  }
  return input.scriptInserted ? "idle" : "load";
}
