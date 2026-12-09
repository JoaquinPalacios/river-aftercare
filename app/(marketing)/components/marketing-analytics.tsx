"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { analyticsOptedOut } from "@/lib/telemetry/commercial-analytics";
import { normalizePathname } from "@/lib/tenancy/paths";
import {
  OPEN_PRIVACY_PREFERENCES_EVENT,
  googleTagManagerPage,
  type GoogleTagManagerPublicConfig,
} from "@/lib/telemetry/google-tag-manager/contract";
import {
  ANALYTICS_CONSENT_STORAGE_KEY,
  currentAnalyticsConsent,
  parseAnalyticsConsent,
  writeAnalyticsConsent,
  type AnalyticsConsentChoice,
} from "@/lib/telemetry/google-tag-manager/consent";
import { clearFirstPartyGoogleAnalyticsCookies } from "@/lib/telemetry/google-tag-manager/cookies";
import {
  emitPageView,
  trackMarketingClick,
} from "@/lib/telemetry/google-tag-manager/events";
import { isApprovedMeasurementHostname } from "@/lib/telemetry/google-tag-manager/hostname";
import { installMarketingDocumentIsolation } from "@/lib/telemetry/google-tag-manager/isolation";
import {
  applyDeniedConsent,
  disableGoogleAnalyticsCollection,
  isGoogleTagManagerInserted,
  loadGoogleTagManager,
} from "@/lib/telemetry/google-tag-manager/loader";
import { reconcileGoogleTagManager } from "@/lib/telemetry/google-tag-manager/reconcile";
import { analyticsWithdrawalEffect } from "@/lib/telemetry/google-tag-manager/withdrawal";
import {
  RIVER_ANALYTICS_BILLING_INTERVAL,
  RIVER_ANALYTICS_CTA_LOCATION,
  RIVER_ANALYTICS_CTA_TYPE,
  RIVER_ANALYTICS_EVENT,
  RIVER_ANALYTICS_PLAN_TYPE,
} from "@/lib/telemetry/google-tag-manager/attributes";

import consentStyles from "./consent-notice.module.css";
import styles from "../marketing.module.css";

export function MarketingAnalytics({
  config,
}: {
  config: GoogleTagManagerPublicConfig | null;
}) {
  const pathname = usePathname();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [ready, setReady] = useState(false);
  const [choice, setChoice] = useState<AnalyticsConsentChoice | null>(null);
  const [optedOut, setOptedOut] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const configRef = useRef(config);
  configRef.current = config;

  useEffect(() => installMarketingDocumentIsolation(), []);

  useEffect(() => {
    function sync() {
      setChoice(currentAnalyticsConsent());
      setOptedOut(analyticsOptedOut());
      setReady(true);
    }

    function blockLoadedCollection() {
      if (!isGoogleTagManagerInserted()) {
        return;
      }
      if (analyticsOptedOut() || currentAnalyticsConsent() !== "granted") {
        disableGoogleAnalyticsCollection(configRef.current?.measurementId);
      }
    }

    sync();

    const onStorage = (event: StorageEvent) => {
      if (
        event.key !== ANALYTICS_CONSENT_STORAGE_KEY &&
        event.key !== "va-disable"
      ) {
        return;
      }
      const founderOptOut =
        event.key === "va-disable" && event.newValue === "1";
      const denied =
        event.key === ANALYTICS_CONSENT_STORAGE_KEY &&
        parseAnalyticsConsent(event.newValue)?.analytics === "denied";
      if ((founderOptOut || denied) && isGoogleTagManagerInserted()) {
        disableGoogleAnalyticsCollection(configRef.current?.measurementId);
      }
      sync();
    };
    const onVisibility = () => {
      blockLoadedCollection();
      if (document.visibilityState === "visible") {
        sync();
      }
    };
    const onPageHide = () => {
      blockLoadedCollection();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        blockLoadedCollection();
      }
      sync();
      if (event.persisted) {
        emitPageView({ force: true });
      }
    };
    const onOpenPreferences = () => {
      returnFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      setPreferencesOpen(true);
    };

    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener(OPEN_PRIVACY_PREFERENCES_EVENT, onOpenPreferences);
    return () => {
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener(
        OPEN_PRIVACY_PREFERENCES_EVENT,
        onOpenPreferences
      );
    };
  }, []);

  useEffect(() => {
    if (!ready || typeof window === "undefined") {
      return;
    }
    const path = normalizePathname(pathname || window.location.pathname);
    const consent = currentAnalyticsConsent();
    const founderOptOut = analyticsOptedOut();
    const decision = reconcileGoogleTagManager({
      configured: config !== null,
      hostnameApproved: config
        ? isApprovedMeasurementHostname(window.location, config.hostname)
        : false,
      pathAllowed: googleTagManagerPage(path) !== null,
      consent,
      founderOptOut,
      scriptInserted: isGoogleTagManagerInserted(),
    });
    const withdrawal = analyticsWithdrawalEffect({
      decision,
      consent,
      founderOptOut,
    });

    if (withdrawal.clearCookies) {
      clearFirstPartyGoogleAnalyticsCookies();
    }
    if (withdrawal.denyLoadedContainer) {
      applyDeniedConsent(config?.measurementId);
    }
    if (withdrawal.reload) {
      window.location.reload();
      return;
    }
    if (decision === "load" && config) {
      if (loadGoogleTagManager(config)) {
        emitPageView();
      }
      return;
    }
    if (decision === "idle" && isGoogleTagManagerInserted()) {
      emitPageView();
    }
  }, [ready, config, pathname, choice, optedOut]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (!(event.target instanceof Element)) {
        return;
      }
      const source = event.target.closest(`[${RIVER_ANALYTICS_EVENT}]`);
      if (!(source instanceof HTMLElement)) {
        return;
      }
      const name = source.getAttribute(RIVER_ANALYTICS_EVENT);
      if (!name) {
        return;
      }
      try {
        trackMarketingClick(name, {
          cta_location: source.getAttribute(RIVER_ANALYTICS_CTA_LOCATION),
          cta_type: source.getAttribute(RIVER_ANALYTICS_CTA_TYPE),
          plan_type: source.getAttribute(RIVER_ANALYTICS_PLAN_TYPE),
          billing_interval: source.getAttribute(
            RIVER_ANALYTICS_BILLING_INTERVAL
          ),
        });
      } catch {
        // A measurement failure must not stop the click.
      }
    }

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!preferencesOpen || !dialog) {
      return;
    }
    if (!dialog.open) {
      dialog.showModal();
    }
    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [preferencesOpen]);

  function closePreferences() {
    setPreferencesOpen(false);
    returnFocus.current?.focus();
  }

  function choose(next: AnalyticsConsentChoice) {
    if (next === "granted" && analyticsOptedOut()) {
      return;
    }
    writeAnalyticsConsent(next);
    setChoice(next);
    setOptedOut(analyticsOptedOut());
    if (next === "denied") {
      clearFirstPartyGoogleAnalyticsCookies();
      if (isGoogleTagManagerInserted()) {
        applyDeniedConsent(config?.measurementId);
        window.location.reload();
        return;
      }
    }
    closePreferences();
  }

  if (!ready || !config) {
    return null;
  }
  if (!isApprovedMeasurementHostname(window.location, config.hostname)) {
    return null;
  }

  const path = normalizePathname(pathname || window.location.pathname);
  const showBanner =
    googleTagManagerPage(path) !== null && !optedOut && choice === null;

  return (
    <>
      {showBanner ? (
        <section
          className={consentStyles.banner}
          aria-labelledby={titleId}
          data-consent-banner=""
        >
          <ConsentCopy titleId={titleId} />
          <ConsentActions onChoose={choose} />
        </section>
      ) : null}
      {preferencesOpen ? (
        <dialog
          ref={dialogRef}
          className={consentStyles.dialog}
          aria-labelledby={`${titleId}-dialog`}
          onCancel={(event) => {
            event.preventDefault();
            closePreferences();
          }}
        >
          <ConsentCopy titleId={`${titleId}-dialog`} />
          {optedOut ? (
            <p className={consentStyles.copy}>
              A device opt-out is already active in this browser, so optional
              analytics stay off.
            </p>
          ) : choice ? (
            <p className={consentStyles.copy}>
              {choice === "granted"
                ? "Optional analytics are currently allowed on this browser."
                : "Optional analytics are currently off on this browser."}
            </p>
          ) : null}
          {optedOut ? null : <ConsentActions onChoose={choose} />}
          <div className={consentStyles.closeRow}>
            <button
              type="button"
              className={`${styles.button} ${styles.secondary}`}
              onClick={closePreferences}
            >
              Close
            </button>
          </div>
        </dialog>
      ) : null}
    </>
  );
}

function ConsentCopy({ titleId }: { titleId: string }) {
  return (
    <>
      <h2 id={titleId} className={consentStyles.title}>
        Your privacy choices
      </h2>
      <p className={consentStyles.copy}>
        River Aftercare uses optional analytics to understand how its website is
        used and improve the experience for clinics and practices. You can
        choose whether to allow these analytics.
      </p>
    </>
  );
}

function ConsentActions({
  onChoose,
}: {
  onChoose: (choice: AnalyticsConsentChoice) => void;
}) {
  return (
    <>
      <div className={consentStyles.actions}>
        <button
          type="button"
          className={`${styles.button} ${styles.primary}`}
          onClick={() => onChoose("granted")}
        >
          Accept analytics
        </button>
        <button
          type="button"
          className={`${styles.button} ${styles.secondary}`}
          onClick={() => onChoose("denied")}
        >
          Decline optional analytics
        </button>
      </div>
      <Link
        className={`${styles.textLink} ${consentStyles.policy}`}
        href="/privacy"
      >
        Privacy policy
      </Link>
    </>
  );
}
