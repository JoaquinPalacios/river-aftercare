/** @vitest-environment jsdom */

import { readFileSync } from "node:fs";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MARKETING_PAGE_PATHS } from "@/lib/tenancy/paths";
import {
  demoViewAnalytics,
  knownCommercialLinkAnalytics,
  selectPlanAnalytics,
} from "@/lib/telemetry/google-tag-manager/attributes";
import {
  ANALYTICS_CONSENT_STORAGE_KEY,
  ANALYTICS_CONSENT_TTL_MS,
  createAnalyticsConsentRecord,
  currentAnalyticsConsent,
  parseAnalyticsConsent,
  resetAnalyticsConsentMemory,
  writeAnalyticsConsent,
} from "@/lib/telemetry/google-tag-manager/consent";
import {
  GOOGLE_TAG_MANAGER_PAGE_PATHS,
  GTM_PRODUCTION_HOSTNAME,
} from "@/lib/telemetry/google-tag-manager/contract";
import {
  googleAnalyticsCookieClearLines,
  isGoogleAnalyticsCookieName,
} from "@/lib/telemetry/google-tag-manager/cookies";
import {
  emitPageView,
  beginCommercialEnquirySubmission,
  resetMarketingEventsForTests,
  trackAcceptedCommercialEnquiry,
  trackMarketingClick,
  type LocationSnapshot,
} from "@/lib/telemetry/google-tag-manager/events";
import { isApprovedMeasurementHostname } from "@/lib/telemetry/google-tag-manager/hostname";
import { marketingNavigationRequiresNewDocument } from "@/lib/telemetry/google-tag-manager/isolation";
import {
  applyDeniedConsent,
  disableGoogleAnalyticsCollection,
  ga4DisablePropertyName,
  isGoogleTagManagerInserted,
  loadGoogleTagManager,
  readDataLayerForTests,
  resetGoogleTagManagerLoaderForTests,
} from "@/lib/telemetry/google-tag-manager/loader";
import { reconcileGoogleTagManager } from "@/lib/telemetry/google-tag-manager/reconcile";
import { analyticsWithdrawalEffect } from "@/lib/telemetry/google-tag-manager/withdrawal";
import {
  sanitizePageLocation,
  sanitizePageReferrer,
} from "@/lib/telemetry/google-tag-manager/sanitize";

const MEASUREMENT_ID = "G-TEST123456";

const PRODUCTION_CONFIG = {
  containerId: "GTM-MDXNQVGB",
  measurementId: MEASUREMENT_ID,
  mode: "production" as const,
  hostname: GTM_PRODUCTION_HOSTNAME,
};

function location(pathname: string, search = ""): LocationSnapshot {
  return {
    origin: "https://riveraftercare.com.au",
    hostname: "riveraftercare.com.au",
    pathname,
    search,
    referrer: "",
  };
}

function grantConsent() {
  writeAnalyticsConsent("granted", window.localStorage);
}

/**
 * Fold plain event messages the way GTM's abstract model does.
 * A key set to `undefined` is removed. A key omitted from a later message
 * would keep its previous value. Consent `arguments` objects are ignored.
 * This is not Google's container runtime.
 */
function simulatedGtmModel(
  messages: Record<string, unknown>[]
): Record<string, unknown> {
  const model: Record<string, unknown> = {};
  for (const message of messages) {
    for (const key of Object.keys(message)) {
      if (message[key] === undefined) {
        delete model[key];
      } else {
        model[key] = message[key];
      }
    }
  }
  return model;
}

function applicationMessages(): Record<string, unknown>[] {
  return readDataLayerForTests().filter(
    (entry): entry is Record<string, unknown> => {
      if (!entry || typeof entry !== "object" || !("event" in entry)) {
        return false;
      }
      const name = (entry as { event?: unknown }).event;
      return (
        name === "page_view" ||
        name === "demo_cta_click" ||
        name === "demo_view_click" ||
        name === "pricing_cta_click" ||
        name === "generate_lead"
      );
    }
  );
}

describe("measurement hostname", () => {
  it("accepts only the exact production apex over HTTPS", () => {
    expect(
      isApprovedMeasurementHostname(
        { hostname: "riveraftercare.com.au", protocol: "https:", port: "" },
        "riveraftercare.com.au"
      )
    ).toBe(true);
    for (const hostname of [
      "www.riveraftercare.com.au",
      "app.riveraftercare.com.au",
      "demo.riveraftercare.com.au",
      "clinic.riveraftercare.com.au",
      "localhost",
      "river-aftercare.vercel.app",
    ]) {
      expect(
        isApprovedMeasurementHostname(
          { hostname, protocol: "https:", port: "" },
          "riveraftercare.com.au"
        ),
        hostname
      ).toBe(false);
    }
    expect(
      isApprovedMeasurementHostname(
        {
          hostname: "riveraftercare.com.au",
          protocol: "http:",
          port: "",
        },
        "riveraftercare.com.au"
      )
    ).toBe(false);
    expect(
      isApprovedMeasurementHostname(
        { hostname: "localhost", protocol: "http:", port: "3000" },
        "localhost"
      )
    ).toBe(true);
  });
});

describe("marketing route allowlist", () => {
  it("is the commercial subset of the public marketing paths", () => {
    expect(GOOGLE_TAG_MANAGER_PAGE_PATHS).toHaveLength(13);
    expect(new Set(MARKETING_PAGE_PATHS)).toEqual(
      new Set([...GOOGLE_TAG_MANAGER_PAGE_PATHS, "/privacy", "/terms"])
    );
    expect(GOOGLE_TAG_MANAGER_PAGE_PATHS).not.toContain("/privacy");
    expect(GOOGLE_TAG_MANAGER_PAGE_PATHS).not.toContain("/terms");
  });
});

describe("document isolation", () => {
  it("requires a new document only when leaving an allowlisted page on the same origin", () => {
    const origin = "https://riveraftercare.com.au";
    expect(
      marketingNavigationRequiresNewDocument(
        "/",
        new URL("/privacy", origin),
        origin
      )
    ).toBe(true);
    expect(
      marketingNavigationRequiresNewDocument(
        "/dental",
        new URL("/terms", origin),
        origin
      )
    ).toBe(true);
    expect(
      marketingNavigationRequiresNewDocument(
        "/pricing",
        new URL("/not-a-page", origin),
        origin
      )
    ).toBe(true);
    expect(
      marketingNavigationRequiresNewDocument(
        "/",
        new URL("/about", origin),
        origin
      )
    ).toBe(false);
    expect(
      marketingNavigationRequiresNewDocument(
        "/privacy",
        new URL("/", origin),
        origin
      )
    ).toBe(false);
    expect(
      marketingNavigationRequiresNewDocument(
        "/",
        new URL("/#how-it-works", origin),
        origin
      )
    ).toBe(false);
    expect(
      marketingNavigationRequiresNewDocument(
        "/",
        new URL("https://app.riveraftercare.com.au/login"),
        origin
      )
    ).toBe(false);
    expect(
      marketingNavigationRequiresNewDocument(
        "/",
        new URL("https://demo.riveraftercare.com.au/extraction"),
        origin
      )
    ).toBe(false);
  });
});

describe("analytics consent", () => {
  const now = Date.parse("2026-06-01T00:00:00.000Z");

  beforeEach(() => {
    window.localStorage.clear();
    resetAnalyticsConsentMemory();
  });

  it("stores a versioned choice and rejects malformed, expired, and future records", () => {
    expect(currentAnalyticsConsent(window.localStorage, now)).toBeNull();
    const granted = writeAnalyticsConsent("granted", window.localStorage, now);
    expect(granted?.v).toBe(1);
    expect(granted?.analytics).toBe("granted");
    expect(Date.parse(granted!.expiresAt) - now).toBe(ANALYTICS_CONSENT_TTL_MS);
    expect(currentAnalyticsConsent(window.localStorage, now)).toBe("granted");

    writeAnalyticsConsent("denied", window.localStorage, now);
    expect(currentAnalyticsConsent(window.localStorage, now)).toBe("denied");

    expect(parseAnalyticsConsent("not-json", now)).toBeNull();
    expect(
      parseAnalyticsConsent(JSON.stringify({ v: 2, analytics: "granted" }), now)
    ).toBeNull();
    const expired = createAnalyticsConsentRecord(
      "granted",
      now - ANALYTICS_CONSENT_TTL_MS - 1000
    );
    expect(parseAnalyticsConsent(JSON.stringify(expired), now)).toBeNull();
    expect(
      parseAnalyticsConsent(
        JSON.stringify({
          v: 1,
          analytics: "granted",
          updatedAt: new Date(now).toISOString(),
          expiresAt: new Date(now + ANALYTICS_CONSENT_TTL_MS * 3).toISOString(),
        }),
        now
      )
    ).toBeNull();
    expect(
      window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)
    ).toContain('"analytics":"denied"');
  });

  it("keeps an explicit choice in memory when storage throws", () => {
    const storage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(writeAnalyticsConsent("granted", storage, now)?.analytics).toBe(
      "granted"
    );
    expect(currentAnalyticsConsent(storage, now)).toBe("granted");
    resetAnalyticsConsentMemory();
    expect(currentAnalyticsConsent(storage, now)).toBeNull();
  });

  it("does not keep a granted choice after the stored record expires", () => {
    writeAnalyticsConsent(
      "granted",
      window.localStorage,
      now - ANALYTICS_CONSENT_TTL_MS - 1000
    );
    expect(currentAnalyticsConsent(window.localStorage, now)).toBeNull();
    expect(currentAnalyticsConsent(window.localStorage, now)).toBeNull();

    const absent = {
      getItem: () => null,
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(writeAnalyticsConsent("denied", absent, now)?.analytics).toBe(
      "denied"
    );
    expect(currentAnalyticsConsent(absent, now)).toBe("denied");
  });
});

describe("founder opt-out and reconciliation", () => {
  it("reloads a loaded container when consent or the opt-out blocks it", () => {
    expect(
      reconcileGoogleTagManager({
        configured: true,
        hostnameApproved: true,
        pathAllowed: true,
        consent: "granted",
        founderOptOut: false,
        scriptInserted: false,
      })
    ).toBe("load");
    expect(
      reconcileGoogleTagManager({
        configured: true,
        hostnameApproved: true,
        pathAllowed: true,
        consent: "granted",
        founderOptOut: true,
        scriptInserted: false,
      })
    ).toBe("idle");
    expect(
      reconcileGoogleTagManager({
        configured: true,
        hostnameApproved: true,
        pathAllowed: true,
        consent: "granted",
        founderOptOut: true,
        scriptInserted: true,
      })
    ).toBe("reload");
    expect(
      reconcileGoogleTagManager({
        configured: true,
        hostnameApproved: true,
        pathAllowed: false,
        consent: "granted",
        founderOptOut: false,
        scriptInserted: true,
      })
    ).toBe("reload");
    expect(
      reconcileGoogleTagManager({
        configured: false,
        hostnameApproved: false,
        pathAllowed: true,
        consent: null,
        founderOptOut: false,
        scriptInserted: false,
      })
    ).toBe("idle");
  });

  it("clears Google cookies without reloading a document that has no container", () => {
    expect(
      analyticsWithdrawalEffect({
        decision: "idle",
        consent: "denied",
        founderOptOut: false,
      })
    ).toEqual({
      clearCookies: true,
      denyLoadedContainer: false,
      reload: false,
    });
    expect(
      analyticsWithdrawalEffect({
        decision: "idle",
        consent: null,
        founderOptOut: false,
      })
    ).toEqual({
      clearCookies: true,
      denyLoadedContainer: false,
      reload: false,
    });
    expect(
      analyticsWithdrawalEffect({
        decision: "idle",
        consent: "granted",
        founderOptOut: true,
      })
    ).toEqual({
      clearCookies: true,
      denyLoadedContainer: false,
      reload: false,
    });
    expect(
      analyticsWithdrawalEffect({
        decision: "reload",
        consent: "denied",
        founderOptOut: false,
      })
    ).toEqual({
      clearCookies: true,
      denyLoadedContainer: true,
      reload: true,
    });
    expect(
      analyticsWithdrawalEffect({
        decision: "reload",
        consent: "granted",
        founderOptOut: true,
      })
    ).toEqual({
      clearCookies: true,
      denyLoadedContainer: true,
      reload: true,
    });
    expect(
      analyticsWithdrawalEffect({
        decision: "reload",
        consent: "granted",
        founderOptOut: false,
      })
    ).toEqual({
      clearCookies: false,
      denyLoadedContainer: false,
      reload: true,
    });
    expect(
      analyticsWithdrawalEffect({
        decision: "load",
        consent: "granted",
        founderOptOut: false,
      }).clearCookies
    ).toBe(false);

    const source = readFileSync(
      "app/(marketing)/components/marketing-analytics.tsx",
      "utf8"
    );
    expect(source).toContain('if (next === "denied")');
    expect(source).toContain("clearFirstPartyGoogleAnalyticsCookies()");
    expect(source).toContain("applyDeniedConsent(config?.measurementId)");
    expect(source).toContain("disableGoogleAnalyticsCollection");
    expect(source).not.toContain(
      'next === "denied" && isGoogleTagManagerInserted()'
    );
  });

  it("sets ga-disable before the denied consent update and does not persist or clear it", () => {
    resetGoogleTagManagerLoaderForTests();
    document.head.innerHTML = "";
    delete (window as unknown as Record<string, unknown>)[
      ga4DisablePropertyName(MEASUREMENT_ID)
    ];
    delete (window as Window & { dataLayer?: unknown }).dataLayer;
    grantConsent();
    expect(loadGoogleTagManager(PRODUCTION_CONFIG)).toBe(true);
    const property = ga4DisablePropertyName(MEASUREMENT_ID);
    const target = window as unknown as Record<string, unknown>;
    expect(target[property]).toBeUndefined();

    let flagAtPush = false;
    const layer = readDataLayerForTests();
    const originalPush = layer.push.bind(layer);
    layer.push = (entry: unknown) => {
      const command = entry as {
        0?: unknown;
        1?: unknown;
        2?: { analytics_storage?: string };
      };
      if (
        command &&
        command[0] === "consent" &&
        command[1] === "update" &&
        command[2]?.analytics_storage === "denied"
      ) {
        flagAtPush = target[property] === true;
      }
      return originalPush(entry);
    };

    applyDeniedConsent(MEASUREMENT_ID);
    expect(flagAtPush).toBe(true);
    expect(target[property]).toBe(true);
    expect(disableGoogleAnalyticsCollection(MEASUREMENT_ID)).toBe(true);
    target[property] = true;
    expect(window.localStorage.getItem(property)).toBeNull();
    expect(window.sessionStorage.getItem(property)).toBeNull();
    expect(document.cookie).not.toContain(property);

    expect(disableGoogleAnalyticsCollection(undefined)).toBe(false);
    expect(disableGoogleAnalyticsCollection(1234567890)).toBe(false);
    expect(
      disableGoogleAnalyticsCollection({ toString: () => MEASUREMENT_ID })
    ).toBe(false);
    expect(target["ga-disable-undefined"]).toBeUndefined();
    expect(target["ga-disable-1234567890"]).toBeUndefined();

    const loader = readFileSync(
      "lib/telemetry/google-tag-manager/loader.ts",
      "utf8"
    );
    expect(loader).toContain("ga-disable-");
    expect(loader).not.toContain("localStorage");
    expect(loader).not.toContain("sessionStorage");
    expect(loader).not.toMatch(/ga-disable-\$\{measurementId\}'\] = false/);
    expect(loader).not.toContain(`${property} = false`);
  });

  it("refuses an already inserted container when the measurement id changes or is invalid", () => {
    resetGoogleTagManagerLoaderForTests();
    document.head.innerHTML = "";
    delete (window as unknown as Record<string, unknown>)[
      ga4DisablePropertyName(MEASUREMENT_ID)
    ];
    delete (window as unknown as Record<string, unknown>)[
      ga4DisablePropertyName("G-OTHER12345")
    ];
    grantConsent();
    expect(loadGoogleTagManager(PRODUCTION_CONFIG)).toBe(true);
    expect(loadGoogleTagManager(PRODUCTION_CONFIG)).toBe(true);
    expect(
      loadGoogleTagManager({
        ...PRODUCTION_CONFIG,
        measurementId: "G-OTHER12345",
      })
    ).toBe(false);
    expect(
      loadGoogleTagManager({
        ...PRODUCTION_CONFIG,
        containerId: "GTM-OTHER1234",
      })
    ).toBe(false);
    expect(
      loadGoogleTagManager({
        ...PRODUCTION_CONFIG,
        measurementId: "G-TEST" as unknown as string,
      })
    ).toBe(false);
    expect(
      loadGoogleTagManager({
        ...PRODUCTION_CONFIG,
        measurementId: 1234567890 as unknown as string,
      })
    ).toBe(false);
    expect(document.querySelectorAll("#river-aftercare-gtm")).toHaveLength(1);

    resetGoogleTagManagerLoaderForTests();
    document.head.innerHTML = "";
    expect(
      loadGoogleTagManager({
        ...PRODUCTION_CONFIG,
        measurementId: "" as unknown as string,
      })
    ).toBe(false);
    expect(isGoogleTagManagerInserted()).toBe(false);

    expect(loadGoogleTagManager(PRODUCTION_CONFIG)).toBe(true);
    disableGoogleAnalyticsCollection(MEASUREMENT_ID);
    resetGoogleTagManagerLoaderForTests();
    document.head.innerHTML = "";
    expect(loadGoogleTagManager(PRODUCTION_CONFIG)).toBe(false);
    expect(isGoogleTagManagerInserted()).toBe(false);
  });
});

describe("Google analytics cookies", () => {
  it("clears Google cookie names without touching theme or auth cookies", () => {
    expect(isGoogleAnalyticsCookieName("_ga")).toBe(true);
    expect(isGoogleAnalyticsCookieName("_ga_ABC123")).toBe(true);
    expect(isGoogleAnalyticsCookieName("_gcl_au")).toBe(true);
    expect(isGoogleAnalyticsCookieName("aftercare-guide-ui-theme")).toBe(false);
    expect(isGoogleAnalyticsCookieName("authjs.session-token")).toBe(false);
    const lines = googleAnalyticsCookieClearLines(
      "_ga=1; aftercare-guide-ui-theme=dark; _ga_ABC=2",
      "riveraftercare.com.au"
    );
    expect(lines.some((line) => line.startsWith("_ga="))).toBe(true);
    expect(lines).toContain("_ga=; Path=/; Max-Age=0; SameSite=Lax");
    expect(
      lines.some((line) => line.includes("Domain=.riveraftercare.com.au"))
    ).toBe(true);
    expect(lines.join("\n")).not.toContain("aftercare-guide-ui-theme");
    expect(lines.join("\n")).not.toContain("authjs");
    const secure = googleAnalyticsCookieClearLines(
      "_ga=1",
      "riveraftercare.com.au",
      {
        secure: true,
      }
    );
    expect(secure).toContain("_ga=; Path=/; Max-Age=0; SameSite=Lax; Secure");
    expect(
      secure.some(
        (line) => line.startsWith("_ga=") && !line.includes("Domain=")
      )
    ).toBe(true);
  });
});

describe("URL sanitisation", () => {
  it("keeps the pathname and drops every query parameter", () => {
    expect(
      sanitizePageLocation({
        origin: "https://riveraftercare.com.au",
        pathname: "/dental",
        search:
          "?utm_source=clinic&utm_medium=email&gclid=secret&email=person@example.com&page=/extraction",
      })
    ).toBe("https://riveraftercare.com.au/dental");
    expect(
      sanitizePageLocation({
        origin: "https://riveraftercare.com.au",
        pathname: "/privacy",
      })
    ).toBeNull();
    expect(
      sanitizePageReferrer(
        "https://clinic.riveraftercare.com.au/extraction?token=secret",
        "riveraftercare.com.au"
      )
    ).toBe("");
    expect(
      sanitizePageReferrer(
        "https://riveraftercare.com.au/pricing?plan=essential",
        "riveraftercare.com.au"
      )
    ).toBe("https://riveraftercare.com.au/pricing");
    expect(
      sanitizePageReferrer(
        "https://riveraftercare.com.au/privacy",
        "riveraftercare.com.au"
      )
    ).toBe("");
    expect(
      sanitizePageReferrer(
        "https://www.google.com.au/search?q=patient+name#results",
        "riveraftercare.com.au"
      )
    ).toBe("https://www.google.com.au");
    expect(
      sanitizePageReferrer(
        "https://www.linkedin.com/feed/update/private",
        "riveraftercare.com.au"
      )
    ).toBe("https://www.linkedin.com");
    expect(
      sanitizePageReferrer(
        "http://www.google.com/search?q=secret",
        "riveraftercare.com.au"
      )
    ).toBe("");
    expect(
      sanitizePageReferrer(
        "https://user:pass@www.google.com/",
        "riveraftercare.com.au"
      )
    ).toBe("");
    expect(
      sanitizePageReferrer(
        "https://app.riveraftercare.com.au/login",
        "riveraftercare.com.au"
      )
    ).toBe("");
    expect(
      sanitizePageReferrer(
        "https://demo.riveraftercare.com.au/extraction",
        "riveraftercare.com.au"
      )
    ).toBe("");
    expect(
      sanitizePageReferrer(
        "https://news.example/story",
        "riveraftercare.com.au"
      )
    ).toBe("");
  });
});

describe("marketing events", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    window.localStorage.clear();
    resetAnalyticsConsentMemory();
    resetGoogleTagManagerLoaderForTests();
    resetMarketingEventsForTests();
    delete (window as Window & { dataLayer?: unknown }).dataLayer;
    delete (window as unknown as Record<string, unknown>)[
      ga4DisablePropertyName(MEASUREMENT_ID)
    ];
    delete (window as unknown as Record<string, unknown>)[
      ga4DisablePropertyName("G-OTHER12345")
    ];
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads the container once and emits one pageview after consent", () => {
    grantConsent();
    expect(loadGoogleTagManager(PRODUCTION_CONFIG)).toBe(true);
    expect(loadGoogleTagManager(PRODUCTION_CONFIG)).toBe(true);
    expect(
      document.querySelectorAll("script[src*='googletagmanager.com']")
    ).toHaveLength(1);
    expect(isGoogleTagManagerInserted()).toBe(true);

    const layer = readDataLayerForTests();
    const consentDefault = layer.find(
      (entry) =>
        typeof entry === "object" &&
        entry !== null &&
        "0" in entry &&
        (entry as { 0?: string })[0] === "consent"
    );
    expect(consentDefault).toBeTruthy();

    expect(emitPageView({ location: location("/") })).toBe(true);
    expect(emitPageView({ location: location("/") })).toBe(false);
    expect(emitPageView({ location: location("/dental") })).toBe(true);
    const views = layer.filter(
      (entry) =>
        typeof entry === "object" &&
        entry !== null &&
        "event" in entry &&
        (entry as { event?: string }).event === "page_view"
    );
    expect(views).toHaveLength(2);
    expect(views[1]).toMatchObject({
      event: "page_view",
      page_category: "specialty",
      practice_specialty: "dental",
      page_path: "/dental",
      page_title: "Dental",
      page_location: "https://riveraftercare.com.au/dental",
    });
  });

  it("does not transmit before consent, after refusal, on prohibited paths, or with unknown fields", () => {
    expect(emitPageView({ location: location("/") })).toBe(false);
    writeAnalyticsConsent("denied", window.localStorage);
    loadGoogleTagManager(PRODUCTION_CONFIG);
    expect(emitPageView({ location: location("/") })).toBe(false);

    resetGoogleTagManagerLoaderForTests();
    document.head.innerHTML = "";
    delete (window as Window & { dataLayer?: unknown }).dataLayer;
    grantConsent();
    loadGoogleTagManager(PRODUCTION_CONFIG);
    window.localStorage.setItem("va-disable", "1");
    expect(
      trackMarketingClick(
        "demo_cta_click",
        {
          cta_location: "hero",
          cta_type: "demo_request",
        },
        location("/")
      )
    ).toBe(false);
    window.localStorage.removeItem("va-disable");

    expect(
      trackMarketingClick(
        "demo_cta_click",
        { cta_location: "hero", cta_type: "demo_request" },
        location("/privacy")
      )
    ).toBe(false);
    expect(
      trackMarketingClick(
        "not_an_event",
        { cta_location: "hero", cta_type: "demo_request" },
        location("/")
      )
    ).toBe(false);
    expect(
      trackMarketingClick(
        "demo_cta_click",
        {
          cta_location: "hero",
          cta_type: "demo_request",
          plan_type: "essential",
        },
        location("/")
      )
    ).toBe(false);
    expect(
      trackMarketingClick(
        "pricing_cta_click",
        { cta_location: "pricing_card", cta_type: "select_plan" },
        location("/pricing")
      )
    ).toBe(false);
    expect(
      trackMarketingClick(
        "pricing_cta_click",
        {
          cta_location: "pricing_card",
          cta_type: "select_plan",
          plan_type: "essential",
          billing_interval: "monthly",
        },
        location("/pricing")
      )
    ).toBe(true);
  });

  it("emits one lead for an accepted contact enquiry and ignores duplicates and failures", () => {
    grantConsent();
    loadGoogleTagManager(PRODUCTION_CONFIG);
    expect(trackAcceptedCommercialEnquiry(location("/contact"))).toBe(false);
    beginCommercialEnquirySubmission();
    expect(trackAcceptedCommercialEnquiry(location("/contact"))).toBe(true);
    expect(trackAcceptedCommercialEnquiry(location("/contact"))).toBe(false);
    beginCommercialEnquirySubmission();
    expect(trackAcceptedCommercialEnquiry(location("/"))).toBe(false);
    beginCommercialEnquirySubmission();
    expect(trackAcceptedCommercialEnquiry(location("/contact"))).toBe(true);
    const leads = readDataLayerForTests().filter(
      (entry) =>
        typeof entry === "object" &&
        entry !== null &&
        "event" in entry &&
        (entry as { event?: string }).event === "generate_lead"
    );
    expect(leads).toHaveLength(2);
    expect(leads[0]).toMatchObject({
      event: "generate_lead",
      page_category: "contact",
      practice_specialty: "none",
      page_location: "https://riveraftercare.com.au/contact",
      page_path: "/contact",
      page_title: "Contact",
      page_referrer: "",
    });
    expect(JSON.stringify(leads[0])).not.toContain("email");
    expect(JSON.stringify(leads[0])).not.toContain("plan_type");
    expect(JSON.stringify(leads[0])).not.toContain("undefined");
  });

  it("does not replay a lead that happened before consent", () => {
    beginCommercialEnquirySubmission();
    expect(trackAcceptedCommercialEnquiry(location("/contact"))).toBe(false);
    grantConsent();
    loadGoogleTagManager(PRODUCTION_CONFIG);
    expect(trackAcceptedCommercialEnquiry(location("/contact"))).toBe(false);
    expect(
      readDataLayerForTests().some(
        (entry) =>
          typeof entry === "object" &&
          entry !== null &&
          "event" in entry &&
          (entry as { event?: string }).event === "generate_lead"
      )
    ).toBe(false);
  });

  it("clears optional parameters between events in one document", () => {
    grantConsent();
    loadGoogleTagManager(PRODUCTION_CONFIG);

    expect(
      trackMarketingClick(
        "pricing_cta_click",
        {
          cta_location: "pricing_card",
          cta_type: "select_plan",
          plan_type: "essential",
          billing_interval: "monthly",
        },
        location("/pricing")
      )
    ).toBe(true);
    expect(
      trackMarketingClick(
        "pricing_cta_click",
        { cta_location: "header", cta_type: "view_plans" },
        location("/pricing")
      )
    ).toBe(true);
    let model = simulatedGtmModel(applicationMessages());
    expect(model).toMatchObject({
      event: "pricing_cta_click",
      cta_location: "header",
      cta_type: "view_plans",
      page_path: "/pricing",
    });
    expect(model.plan_type).toBeUndefined();
    expect(model.billing_interval).toBeUndefined();

    expect(
      trackMarketingClick(
        "pricing_cta_click",
        {
          cta_location: "pricing_card",
          cta_type: "select_plan",
          plan_type: "practice",
          billing_interval: "yearly",
        },
        location("/pricing")
      )
    ).toBe(true);
    expect(
      trackMarketingClick(
        "pricing_cta_click",
        {
          cta_location: "pricing_card",
          cta_type: "talk_to_us",
          plan_type: "group",
        },
        location("/pricing")
      )
    ).toBe(true);
    model = simulatedGtmModel(applicationMessages());
    expect(model).toMatchObject({
      cta_type: "talk_to_us",
      plan_type: "group",
    });
    expect(model.billing_interval).toBeUndefined();

    expect(
      trackMarketingClick(
        "pricing_cta_click",
        {
          cta_location: "pricing_card",
          cta_type: "select_plan",
          plan_type: "essential",
          billing_interval: "monthly",
        },
        location("/pricing")
      )
    ).toBe(true);
    model = simulatedGtmModel(applicationMessages());
    expect(model).toMatchObject({
      plan_type: "essential",
      billing_interval: "monthly",
    });

    expect(emitPageView({ location: location("/about") })).toBe(true);
    model = simulatedGtmModel(applicationMessages());
    expect(model).toMatchObject({
      event: "page_view",
      page_path: "/about",
      page_title: "About",
    });
    expect(model.cta_location).toBeUndefined();
    expect(model.cta_type).toBeUndefined();
    expect(model.plan_type).toBeUndefined();
    expect(model.billing_interval).toBeUndefined();

    expect(
      trackMarketingClick(
        "pricing_cta_click",
        {
          cta_location: "hero",
          cta_type: "select_plan",
          plan_type: "essential",
          billing_interval: "monthly",
        },
        location("/")
      )
    ).toBe(true);
    expect(
      trackMarketingClick(
        "demo_cta_click",
        { cta_location: "hero", cta_type: "demo_request" },
        location("/")
      )
    ).toBe(true);
    model = simulatedGtmModel(applicationMessages());
    expect(model).toMatchObject({
      event: "demo_cta_click",
      cta_location: "hero",
      cta_type: "demo_request",
    });
    expect(model.plan_type).toBeUndefined();
    expect(model.billing_interval).toBeUndefined();

    beginCommercialEnquirySubmission();
    expect(trackAcceptedCommercialEnquiry(location("/contact"))).toBe(true);
    model = simulatedGtmModel(applicationMessages());
    expect(model.event).toBe("generate_lead");
    expect(model.cta_location).toBeUndefined();
    expect(model.plan_type).toBeUndefined();
    expect(model.billing_interval).toBeUndefined();
    expect(model.page_location).toBe("https://riveraftercare.com.au/contact");

    expect(
      trackMarketingClick(
        "demo_view_click",
        { cta_location: "inline", cta_type: "view_demo" },
        location("/dental")
      )
    ).toBe(true);
    expect(emitPageView({ location: location("/clinics") })).toBe(true);
    model = simulatedGtmModel(applicationMessages());
    expect(model.event).toBe("page_view");
    expect(model.page_path).toBe("/clinics");
    expect(model.cta_location).toBeUndefined();
    expect(model.cta_type).toBeUndefined();

    expect(
      trackMarketingClick(
        "pricing_cta_click",
        { cta_location: "mobile_nav", cta_type: "view_pricing" },
        location("/pricing")
      )
    ).toBe(true);
    expect(
      trackMarketingClick(
        "pricing_cta_click",
        { cta_location: "close", cta_type: "explore_plans" },
        location("/pricing")
      )
    ).toBe(true);
    model = simulatedGtmModel(applicationMessages());
    expect(model.cta_location).toBe("close");
    expect(model.cta_type).toBe("explore_plans");

    const general = applicationMessages().find(
      (message) => message.cta_type === "view_plans"
    );
    expect(general).toBeTruthy();
    expect(Object.hasOwn(general ?? {}, "plan_type")).toBe(true);
    expect(general?.plan_type).toBeUndefined();
    expect(general?.plan_type).not.toBe("undefined");
    expect(general?.plan_type).not.toBe(null);
    expect(general?.billing_interval).toBeUndefined();
  });

  it("drops invalid optional values and does not emit when measurement is blocked", () => {
    grantConsent();
    loadGoogleTagManager(PRODUCTION_CONFIG);
    expect(
      trackMarketingClick(
        "pricing_cta_click",
        {
          cta_location: "pricing_card",
          cta_type: "select_plan",
          plan_type: "group",
          billing_interval: "monthly",
        },
        location("/pricing")
      )
    ).toBe(false);
    expect(
      trackMarketingClick(
        "pricing_cta_click",
        {
          cta_location: "pricing_card",
          cta_type: "talk_to_us",
          plan_type: "group",
          billing_interval: "yearly",
        },
        location("/pricing")
      )
    ).toBe(false);
    expect(
      trackMarketingClick(
        "pricing_cta_click",
        {
          cta_location: "pricing_card",
          cta_type: "view_plans",
          plan_type: "essential",
        },
        location("/pricing")
      )
    ).toBe(false);
    expect(
      trackMarketingClick(
        "pricing_cta_click",
        { cta_location: "not-a-location", cta_type: "view_plans" },
        location("/pricing")
      )
    ).toBe(false);
    expect(applicationMessages()).toEqual([]);

    window.localStorage.setItem("va-disable", "1");
    expect(
      trackMarketingClick(
        "pricing_cta_click",
        { cta_location: "header", cta_type: "get_started" },
        location("/pricing")
      )
    ).toBe(false);
    window.localStorage.removeItem("va-disable");
    writeAnalyticsConsent("denied", window.localStorage);
    expect(
      trackMarketingClick(
        "pricing_cta_click",
        { cta_location: "header", cta_type: "get_started" },
        location("/pricing")
      )
    ).toBe(false);
    expect(applicationMessages()).toEqual([]);
  });
});

describe("explicit CTA attributes", () => {
  it("marks known commercial links and leaves other labels unmarked", () => {
    expect(
      knownCommercialLinkAnalytics("/contact", "Request a demo", "hero")
    ).toEqual({
      "data-river-analytics-event": "demo_cta_click",
      "data-river-analytics-cta-location": "hero",
      "data-river-analytics-cta-type": "demo_request",
    });
    expect(
      knownCommercialLinkAnalytics(
        "/contact",
        "Tell us about your clinic",
        "inline"
      )
    ).toEqual({});
    expect(demoViewAnalytics("hero")["data-river-analytics-event"]).toBe(
      "demo_view_click"
    );
    expect(selectPlanAnalytics("practice", "yearly")).toMatchObject({
      "data-river-analytics-plan-type": "practice",
      "data-river-analytics-billing-interval": "yearly",
    });
  });
});
