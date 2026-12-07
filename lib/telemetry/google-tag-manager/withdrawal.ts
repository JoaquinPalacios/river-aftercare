import type { AnalyticsConsentChoice } from "@/lib/telemetry/google-tag-manager/consent";
import type { ReconcileDecision } from "@/lib/telemetry/google-tag-manager/reconcile";

export type AnalyticsWithdrawalEffect = {
  /** Expire visible Google analytics cookies. Theme and auth cookies stay. */
  clearCookies: boolean;
  /** Push a denied consent update. Only when this document already loaded GTM. */
  denyLoadedContainer: boolean;
  /** Reload only when a Google script is already in this document. */
  reload: boolean;
};

/**
 * Withdrawal, refusal, expiry, and the founder opt-out stop Google
 * measurement. Cookie deletion does not depend on `gtm.js` being in the
 * document. A document that never loaded the container is not reloaded.
 */
export function analyticsWithdrawalEffect(input: {
  decision: ReconcileDecision;
  consent: AnalyticsConsentChoice | null;
  founderOptOut: boolean;
}): AnalyticsWithdrawalEffect {
  const blocked = input.founderOptOut || input.consent !== "granted";
  if (input.decision === "reload") {
    return {
      clearCookies: blocked,
      denyLoadedContainer: blocked,
      reload: true,
    };
  }
  return {
    clearCookies: blocked,
    denyLoadedContainer: false,
    reload: false,
  };
}
