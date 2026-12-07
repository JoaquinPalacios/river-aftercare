import { readFileSync } from "node:fs";

import type { BeforeSendEvent } from "@vercel/analytics";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MARKETING_PAGE_PATHS } from "@/lib/tenancy/paths";
import { vercelSpeedInsightsBeforeSend } from "@/lib/telemetry/vercel-speed-insights";
import {
  VERCEL_MEASUREMENT_PAGE_PATHS,
  crossOriginReferrerBlocksMeasurement,
  sanitizedMeasurementUrl,
} from "@/lib/telemetry/vercel-measurement";
import { vercelWebAnalyticsBeforeSend } from "@/lib/telemetry/vercel-web-analytics";

const PRODUCTION = "https://riveraftercare.com.au";

const pageview: BeforeSendEvent = {
  type: "pageview",
  url: `${PRODUCTION}/pricing`,
};

function scriptResolvedUrl(path: string | null, href: string): string {
  if (path) {
    const url = new URL(href);
    if (url.pathname !== path) {
      url.pathname = path;
      url.search = "";
      return url.href;
    }
  }
  return href;
}

/**
 * Body fields the production script (0.1.3, loaded by @vercel/analytics 2.0.1)
 * builds after beforeSend. `dp` is set only when pageview() was given a route.
 * This app does not pass one. `r` is attached after beforeSend for a
 * cross-origin referrer.
 */
function webAnalyticsBody(input: {
  href: string;
  path?: string | null;
  referrer?: string;
  documentHost?: string;
  payload?: { name: string; data: Record<string, string> };
}) {
  const resolved = scriptResolvedUrl(input.path ?? null, input.href);
  const event: BeforeSendEvent & { payload?: unknown } = input.payload
    ? { type: "event", url: resolved, payload: input.payload }
    : { type: "pageview", url: resolved };
  const sent = vercelWebAnalyticsBeforeSend(event);
  if (!sent) {
    return null;
  }
  const returnedPayload =
    "payload" in sent
      ? (sent as { payload?: { name: string; data: Record<string, string> } })
          .payload
      : undefined;
  const payload = returnedPayload ?? input.payload;
  const referrer = input.referrer ?? "";
  const host = input.documentHost ?? new URL(input.href).hostname;
  const forwardReferrer =
    referrer.length > 0 && !referrer.includes(host) ? referrer : undefined;
  return {
    o: sent.url,
    ...(payload ? { en: payload.name, ed: payload.data } : {}),
    ...(forwardReferrer ? { r: forwardReferrer } : {}),
  };
}

describe("Vercel measurement scope", () => {
  it("mounts measurement only from the marketing layout", () => {
    const marketing = readFileSync("app/(marketing)/layout.tsx", "utf8");
    const staff = readFileSync("app/(staff)/layout.tsx", "utf8");
    const aftercare = readFileSync("app/(aftercare)/layout.tsx", "utf8");

    expect(marketing).toContain("<VercelMarketingMeasurement />");
    expect(marketing).not.toContain("@vercel/analytics");
    expect(marketing).not.toContain("@vercel/speed-insights");
    expect(staff).not.toContain("Vercel");
    expect(staff).not.toContain("@vercel/analytics");
    expect(staff).not.toContain("@vercel/speed-insights");
    expect(aftercare).not.toContain("Vercel");
    expect(aftercare).not.toContain("@vercel/analytics");
    expect(aftercare).not.toContain("@vercel/speed-insights");
  });

  it("keeps the allowlist explicit and does not follow the GTM flag", () => {
    expect(new Set(VERCEL_MEASUREMENT_PAGE_PATHS)).toEqual(
      new Set(MARKETING_PAGE_PATHS)
    );
    expect(VERCEL_MEASUREMENT_PAGE_PATHS).toContain("/privacy");
    expect(VERCEL_MEASUREMENT_PAGE_PATHS).toContain("/terms");
    expect(VERCEL_MEASUREMENT_PAGE_PATHS).not.toContain("/register");
    expect(VERCEL_MEASUREMENT_PAGE_PATHS).not.toContain("/login");

    const gate = readFileSync(
      "lib/telemetry/vercel-marketing-measurement.tsx",
      "utf8"
    );
    expect(gate).toContain('localStorage["va-disable"]');
    expect(gate).toContain("disableAutoTrack: true");
    expect(gate).toContain("pageview({");
    expect(gate).not.toContain("route:");
    expect(gate).not.toContain("NEXT_PUBLIC_GTM");
    expect(gate).not.toContain("readGoogleTagManagerPublicConfig");
    expect(gate).toContain('from "@vercel/analytics"');
    expect(gate).toContain('from "@vercel/speed-insights/react"');
    expect(gate).not.toContain("@vercel/analytics/next");
    expect(gate).not.toContain("@vercel/speed-insights/next");
  });

  it("uses beforeSend for both products and the founder opt-out", () => {
    const web = readFileSync("lib/telemetry/vercel-web-analytics.tsx", "utf8");
    const speed = readFileSync(
      "lib/telemetry/vercel-speed-insights.tsx",
      "utf8"
    );
    expect(web).toContain("analyticsOptedOut()");
    expect(speed).toContain("analyticsOptedOut()");
    expect(web).not.toContain("@vercel/analytics/next");
    expect(speed).not.toContain("@vercel/speed-insights/next");
  });
});

describe("vercelWebAnalyticsBeforeSend", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns null when localStorage va-disable is 1", () => {
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => (key === "va-disable" ? "1" : null),
    });

    expect(vercelWebAnalyticsBeforeSend(pageview)).toBeNull();
  });

  it("keeps a clean production pageview and strips query and fragment", () => {
    expect(vercelWebAnalyticsBeforeSend(pageview)).toBe(pageview);

    expect(
      vercelWebAnalyticsBeforeSend({
        type: "pageview",
        url: `${PRODUCTION}/pricing?plan=practice&q=synthetic-search#synthetic-fragment-token`,
      })
    ).toEqual({
      type: "pageview",
      url: `${PRODUCTION}/pricing`,
    });

    expect(
      vercelWebAnalyticsBeforeSend({
        type: "pageview",
        url: `${PRODUCTION}/privacy?token=synthetic-reset-token#fragment`,
      })?.url
    ).toBe(`${PRODUCTION}/privacy`);
  });

  it("rejects staff, patient, auth, and unknown URLs", () => {
    const rejected = [
      "https://app.riveraftercare.com.au/login?q=synthetic-staff-search",
      "https://app.riveraftercare.com.au/guides?q=tooth",
      "https://demodental.riveraftercare.com.au/synthetic-guide-slug?note=synthetic-search#synthetic-fragment-token",
      "https://demo.riveraftercare.com.au/",
      "https://riveraftercare.com.au/register?plan=practice&interval=yearly&email=person@example.test#token",
      "https://riveraftercare.com.au/reset-password#token=synthetic-reset-token",
      "https://riveraftercare.com.au/accept-invitation#token=synthetic-invite",
      "https://www.riveraftercare.com.au/pricing",
      "https://preview.vercel.app/pricing",
      "http://riveraftercare.com.au/pricing",
      "https://user:secret@riveraftercare.com.au/pricing",
      "not a url",
    ];
    for (const url of rejected) {
      expect(vercelWebAnalyticsBeforeSend({ type: "pageview", url }), url).toBe(
        null
      );
    }
  });

  it("allows the localhost development host and strips its query", () => {
    expect(
      sanitizedMeasurementUrl(
        "http://localhost:4173/terms?q=synthetic-search#synthetic-fragment-token"
      )
    ).toBe("http://localhost:4173/terms");
    expect(
      sanitizedMeasurementUrl("http://app.localhost:4173/login?q=staff-search")
    ).toBeNull();
    expect(
      sanitizedMeasurementUrl(
        "http://demodental.localhost:4173/synthetic-guide-slug"
      )
    ).toBeNull();
  });

  it("drops a page when the document host does not match the event", () => {
    vi.stubGlobal("window", {
      location: {
        href: "http://localhost:3000/pricing",
        hostname: "localhost",
      },
    });
    vi.stubGlobal("document", { referrer: "" });

    expect(
      vercelWebAnalyticsBeforeSend({
        type: "pageview",
        url: `${PRODUCTION}/pricing`,
      })
    ).toBeNull();
  });

  it("drops events whose cross-origin referrer is not an origin", () => {
    expect(
      crossOriginReferrerBlocksMeasurement(
        "https://www.google.com/search?q=synthetic-search",
        "riveraftercare.com.au"
      )
    ).toBe(true);
    expect(
      crossOriginReferrerBlocksMeasurement(
        "https://www.google.com/",
        "riveraftercare.com.au"
      )
    ).toBe(false);
    expect(
      crossOriginReferrerBlocksMeasurement(
        `${PRODUCTION}/pricing?plan=practice`,
        "riveraftercare.com.au"
      )
    ).toBe(false);

    vi.stubGlobal("window", {
      location: {
        href: `${PRODUCTION}/pricing`,
        hostname: "riveraftercare.com.au",
      },
    });
    vi.stubGlobal("document", {
      referrer: "https://evil.example/path?q=synthetic-search",
    });
    expect(vercelWebAnalyticsBeforeSend(pageview)).toBeNull();
  });

  it("keeps catalogue event fields and drops anything else", () => {
    const sent = vercelWebAnalyticsBeforeSend({
      type: "event",
      url: `${PRODUCTION}/pricing?q=synthetic-search#synthetic-fragment-token`,
      payload: {
        name: "Plan selection",
        data: { plan: "practice", interval: "yearly" },
      },
    } as BeforeSendEvent);
    expect(sent).toEqual({
      type: "event",
      url: `${PRODUCTION}/pricing`,
      payload: {
        name: "Plan selection",
        data: { plan: "practice", interval: "yearly" },
      },
    });

    expect(
      vercelWebAnalyticsBeforeSend({
        type: "event",
        url: `${PRODUCTION}/dental`,
        payload: {
          name: "Specialty interest",
          data: { specialty: "dental", email: "person@example.test" },
        },
      } as BeforeSendEvent)
    ).toBeNull();

    expect(
      vercelWebAnalyticsBeforeSend({
        type: "event",
        url: `${PRODUCTION}/pricing`,
        payload: {
          name: "Form contents",
          data: { message: "synthetic" },
        },
      } as BeforeSendEvent)
    ).toBeNull();
  });
});

describe("production script payload", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not put the query, fragment, or route into the analytics body", () => {
    const href = `${PRODUCTION}/dental?utm_source=synthetic&guide=synthetic-guide-slug#synthetic-fragment-token`;
    const body = webAnalyticsBody({ href, path: "/dental" });
    expect(body).toEqual({ o: `${PRODUCTION}/dental` });
    expect(JSON.stringify(body)).not.toContain("synthetic");
    expect(JSON.stringify(body)).not.toContain("utm_");
    expect(JSON.stringify(body)).not.toContain("guide");
  });

  it("forwards only an origin referrer and a catalogue event", () => {
    const clean = webAnalyticsBody({
      href: `${PRODUCTION}/`,
      path: "/",
      referrer: "https://www.google.com/",
    });
    expect(clean).toEqual({
      o: `${PRODUCTION}/`,
      r: "https://www.google.com/",
    });

    vi.stubGlobal("window", {
      location: {
        href: `${PRODUCTION}/`,
        hostname: "riveraftercare.com.au",
      },
    });
    vi.stubGlobal("document", {
      referrer: "https://www.google.com/search?q=synthetic-search",
    });
    const dirty = webAnalyticsBody({
      href: `${PRODUCTION}/`,
      path: "/",
      referrer: "https://www.google.com/search?q=synthetic-search",
      documentHost: "riveraftercare.com.au",
    });
    expect(dirty).toBeNull();
    vi.unstubAllGlobals();

    const event = webAnalyticsBody({
      href: `${PRODUCTION}/pricing?plan=practice`,
      path: "/pricing",
      payload: {
        name: "Plan selection",
        data: { plan: "essential", interval: "monthly" },
      },
    });
    expect(event).toEqual({
      o: `${PRODUCTION}/pricing`,
      en: "Plan selection",
      ed: { plan: "essential", interval: "monthly" },
    });
    expect(JSON.stringify(event)).not.toContain("practice");
  });
});

describe("vercelSpeedInsightsBeforeSend", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("strips query and fragment on an allowlisted vital", () => {
    const event = {
      type: "vital" as const,
      url: `${PRODUCTION}/pricing?plan=practice#plans`,
    };
    expect(vercelSpeedInsightsBeforeSend(event)).toEqual({
      type: "vital",
      url: `${PRODUCTION}/pricing`,
    });
  });

  it("returns the same vital when the URL is already safe", () => {
    const event = {
      type: "vital" as const,
      url: `${PRODUCTION}/`,
    };
    expect(vercelSpeedInsightsBeforeSend(event)).toBe(event);
  });

  it("drops staff, patient, token, and mismatched route vitals", () => {
    expect(
      vercelSpeedInsightsBeforeSend({
        type: "vital",
        url: "https://app.riveraftercare.com.au/reset-password#token=synthetic-reset-token",
        route: "/reset-password",
      })
    ).toBeNull();
    expect(
      vercelSpeedInsightsBeforeSend({
        type: "vital",
        url: "https://demodental.riveraftercare.com.au/synthetic-guide-slug",
        route: "/[guideSlug]",
      })
    ).toBeNull();
    expect(
      vercelSpeedInsightsBeforeSend({
        type: "vital",
        url: `${PRODUCTION}/pricing?q=synthetic-staff-search`,
        route: "/[q]",
      })
    ).toBeNull();
  });

  it("drops the vital when the founder opt-out is set", () => {
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => (key === "va-disable" ? "1" : null),
    });
    expect(
      vercelSpeedInsightsBeforeSend({
        type: "vital",
        url: `${PRODUCTION}/about`,
      })
    ).toBeNull();
  });

  it("keeps a marketing selector only beside a sanitized href", () => {
    const href = scriptResolvedUrl(
      null,
      `${PRODUCTION}/pricing?q=synthetic-staff-search#synthetic-fragment-token`
    );
    const sent = vercelSpeedInsightsBeforeSend({
      type: "vital",
      url: href,
    });
    const metric = sent
      ? {
          href: sent.url,
          ...(sent.route ? { route: sent.route } : {}),
          attribution: { eventTarget: "main>a.plan" },
        }
      : null;
    expect(metric).toEqual({
      href: `${PRODUCTION}/pricing`,
      attribution: { eventTarget: "main>a.plan" },
    });
    expect(JSON.stringify(metric)).not.toContain("synthetic");
  });
});
