import { readFileSync } from "node:fs";

import type { BeforeSendEvent } from "@vercel/analytics/next";
import { afterEach, describe, expect, it, vi } from "vitest";

import { vercelSpeedInsightsBeforeSend } from "@/lib/telemetry/vercel-speed-insights";
import { vercelWebAnalyticsBeforeSend } from "@/lib/telemetry/vercel-web-analytics";

const ROOT_LAYOUTS = [
  "app/(marketing)/layout.tsx",
  "app/(staff)/layout.tsx",
  "app/(aftercare)/layout.tsx",
] as const;

const pageview: BeforeSendEvent = {
  type: "pageview",
  url: "https://example.test/",
};

describe("Vercel platform telemetry", () => {
  it("loads Analytics and Speed Insights from every root layout", () => {
    for (const path of ROOT_LAYOUTS) {
      const source = readFileSync(path, "utf8");
      expect(source, path).toContain(
        'from "@/lib/telemetry/vercel-web-analytics"'
      );
      expect(source, path).toContain(
        'from "@/lib/telemetry/vercel-speed-insights"'
      );
      expect(source, path).toContain("<VercelWebAnalytics />");
      expect(source, path).toContain("<VercelSpeedInsights />");
      expect(source, path).not.toContain("@vercel/speed-insights/next");
      expect(source, path).not.toMatch(/['"]use client['"]/);
    }
  });

  it("opts Web Analytics out through the official beforeSend API", () => {
    const source = readFileSync(
      "lib/telemetry/vercel-web-analytics.tsx",
      "utf8"
    );
    expect(source).toContain(
      'import { Analytics } from "@vercel/analytics/next"'
    );
    expect(source).toContain("beforeSend={vercelWebAnalyticsBeforeSend}");
    expect(source).toContain('localStorage.getItem("va-disable") === "1"');
    expect(source).not.toContain("SpeedInsights");
  });

  it("strips Speed Insights URL fragments through the official beforeSend API", () => {
    const source = readFileSync(
      "lib/telemetry/vercel-speed-insights.tsx",
      "utf8"
    );
    expect(source).toContain(
      'import { SpeedInsights } from "@vercel/speed-insights/next"'
    );
    expect(source).toContain("beforeSend={vercelSpeedInsightsBeforeSend}");
  });
});

describe("vercelSpeedInsightsBeforeSend", () => {
  it("drops authentication fragments and keeps the path and query", () => {
    expect(
      vercelSpeedInsightsBeforeSend({
        type: "vital",
        url: "https://app.example.test/reset-password#token=synthetic-reset-token",
        route: "/reset-password",
      })
    ).toEqual({
      type: "vital",
      url: "https://app.example.test/reset-password",
      route: "/reset-password",
    });

    expect(
      vercelSpeedInsightsBeforeSend({
        type: "vital",
        url: "https://app.example.test/accept-invitation#token=synthetic-invite",
      }).url
    ).toBe("https://app.example.test/accept-invitation");

    expect(
      vercelSpeedInsightsBeforeSend({
        type: "vital",
        url: "https://app.example.test/confirm-email-change#token=synthetic-email",
      }).url
    ).toBe("https://app.example.test/confirm-email-change");

    expect(
      vercelSpeedInsightsBeforeSend({
        type: "vital",
        url: "https://app.example.test/verify-registration#token=synthetic-registration",
      }).url
    ).toBe("https://app.example.test/verify-registration");

    expect(
      vercelSpeedInsightsBeforeSend({
        type: "vital",
        url: "https://riveraftercare.com.au/pricing?plan=practice#plans",
      })
    ).toEqual({
      type: "vital",
      url: "https://riveraftercare.com.au/pricing?plan=practice",
    });
  });

  it("leaves a vital unchanged when the URL has no fragment", () => {
    const event = {
      type: "vital" as const,
      url: "https://riveraftercare.com.au/",
    };
    expect(vercelSpeedInsightsBeforeSend(event)).toBe(event);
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

  it("returns the event unchanged otherwise", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
    });

    expect(vercelWebAnalyticsBeforeSend(pageview)).toBe(pageview);

    vi.stubGlobal("localStorage", {
      getItem: () => "0",
    });
    expect(vercelWebAnalyticsBeforeSend(pageview)).toEqual(pageview);
  });

  it("strips reset-password and accept-invitation URL fragments before analytics send", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
    });

    const reset: BeforeSendEvent = {
      type: "pageview",
      url: "https://app.example.test/reset-password#token=abc",
    };
    expect(vercelWebAnalyticsBeforeSend(reset)).toEqual({
      type: "pageview",
      url: "https://app.example.test/reset-password",
    });

    const invite: BeforeSendEvent = {
      type: "pageview",
      url: "https://app.example.test/accept-invitation#token=abc",
    };
    expect(vercelWebAnalyticsBeforeSend(invite)).toEqual({
      type: "pageview",
      url: "https://app.example.test/accept-invitation",
    });

    const emailChange: BeforeSendEvent = {
      type: "pageview",
      url: "https://app.example.test/confirm-email-change#token=abc",
    };
    expect(vercelWebAnalyticsBeforeSend(emailChange)).toEqual({
      type: "pageview",
      url: "https://app.example.test/confirm-email-change",
    });

    const verification: BeforeSendEvent = {
      type: "pageview",
      url: "https://app.example.test/verify-registration#token=secret",
    };
    expect(vercelWebAnalyticsBeforeSend(verification)).toEqual({
      type: "pageview",
      url: "https://app.example.test/verify-registration",
    });
  });

  it("keeps only a valid plan and interval on registration analytics URLs", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
    });

    const selected: BeforeSendEvent = {
      type: "pageview",
      url: "https://app.example.test/register?plan=practice&interval=yearly&email=person@example.test#token",
    };
    expect(vercelWebAnalyticsBeforeSend(selected)).toEqual({
      type: "pageview",
      url: "https://app.example.test/register?plan=practice&interval=yearly",
    });

    const manipulated: BeforeSendEvent = {
      type: "event",
      url: "https://app.example.test/register?plan=group&interval=annual&price=1",
    };
    expect(vercelWebAnalyticsBeforeSend(manipulated)).toEqual({
      type: "event",
      url: "https://app.example.test/register",
    });
  });
});
