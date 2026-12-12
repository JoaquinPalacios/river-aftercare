/** @vitest-environment jsdom */

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  installWithdrawalTransportGuard,
  isGoogleMeasurementUrl,
  resetWithdrawalTransportGuardForTests,
} from "@/lib/telemetry/google-tag-manager/withdrawal-transport-guard";

const BLOCKED = [
  "https://www.google-analytics.com/g/collect",
  "https://region1.google-analytics.com/g/collect",
  "https://analytics.google.com/g/s/collect",
  "https://www.google.com/g/collect",
  "https://www.google.com.au/ads/ga-audiences",
  "https://google.com/ccm/collect",
  "https://www.google.com/pagead/viewthroughconversion",
  "https://www.googletagmanager.com/td",
  "https://stats.g.doubleclick.net/g/collect",
  "https://www.googleadservices.com/pagead/conversion",
  "https://pagead2.googlesyndication.com/pagead/js",
];

const ALLOWED = [
  "https://riveraftercare.com.au/",
  "https://riveraftercare.com.au/_vercel/insights/view",
  "https://riveraftercare.com.au/_vercel/speed-insights/vitals",
  "/_vercel/insights/view",
  "/_vercel/speed-insights/vitals",
  "/pricing",
  "https://www.google.com/recaptcha/api.js",
  "https://www.google.com/recaptcha/enterprise.js",
  "https://example.com/g/collect",
  "https://maps.google.com/maps",
];

describe("withdrawal transport guard", () => {
  afterEach(() => {
    resetWithdrawalTransportGuardForTests();
    vi.restoreAllMocks();
  });

  it("matches Google measurement URLs and leaves other URLs alone", () => {
    for (const url of BLOCKED) {
      expect(isGoogleMeasurementUrl(url), url).toBe(true);
      expect(isGoogleMeasurementUrl(new URL(url)), url).toBe(true);
      expect(isGoogleMeasurementUrl(new Request(url)), url).toBe(true);
    }
    for (const url of ALLOWED) {
      expect(isGoogleMeasurementUrl(url), url).toBe(false);
    }
    expect(isGoogleMeasurementUrl(undefined)).toBe(false);
    expect(isGoogleMeasurementUrl(null)).toBe(false);
    expect(isGoogleMeasurementUrl(404)).toBe(false);
    expect(isGoogleMeasurementUrl("http://[")).toBe(false);
  });

  it("reports success for a measurement fetch without calling the original", async () => {
    const original = vi.fn(() => Promise.resolve(new Response("original")));
    window.fetch = original;
    installWithdrawalTransportGuard();
    const response = await window.fetch(
      "https://www.google-analytics.com/g/collect?en=page_view",
      { method: "POST", keepalive: true }
    );
    expect(response.status).toBe(204);
    expect(original).not.toHaveBeenCalled();
  });

  it("keeps the original fetch arguments and invocation context", async () => {
    const original = vi.fn(function (
      this: unknown,
      input: RequestInfo | URL,
      init?: RequestInit
    ) {
      return Promise.resolve(
        new Response(JSON.stringify({ input: String(input), init, self: this }))
      );
    });
    window.fetch = original as typeof window.fetch;
    installWithdrawalTransportGuard();
    const caller = { role: "page" };
    const init = { method: "PUT", body: "kept" };
    const fetchWithExtra = window.fetch as (
      this: unknown,
      input: RequestInfo | URL,
      init?: RequestInit,
      extra?: string
    ) => Promise<Response>;
    await fetchWithExtra.call(caller, "/api/health", init, "extra");
    expect(original).toHaveBeenCalledTimes(1);
    expect(original.mock.instances[0]).toBe(caller);
    expect(original.mock.calls[0]).toEqual(["/api/health", init, "extra"]);
  });

  it("reports a measurement beacon as queued and delegates every other beacon", () => {
    const original = vi.fn(function (this: unknown) {
      return false;
    });
    navigator.sendBeacon = original as Navigator["sendBeacon"];
    installWithdrawalTransportGuard();
    const caller = { role: "navigator" };
    expect(
      navigator.sendBeacon.call(
        caller,
        "https://www.google.com/g/collect",
        "payload"
      )
    ).toBe(true);
    expect(original).not.toHaveBeenCalled();
    expect(
      navigator.sendBeacon.call(caller, "https://example.com/beacon", "payload")
    ).toBe(false);
    expect(original.mock.instances[0]).toBe(caller);
    expect(original.mock.calls[0]).toEqual([
      "https://example.com/beacon",
      "payload",
    ]);
  });

  it("installs once and a repeated withdrawal still reports success", async () => {
    const original = vi.fn(() => Promise.resolve(new Response("original")));
    window.fetch = original;
    installWithdrawalTransportGuard();
    const first = window.fetch;
    installWithdrawalTransportGuard();
    expect(window.fetch).toBe(first);
    await window.fetch("/ok");
    expect(original).toHaveBeenCalledTimes(1);
    const response = await window.fetch(
      "https://www.google.com/g/collect?en=page_view",
      { method: "POST", keepalive: true }
    );
    expect(response.status).toBe(204);
    expect(original).toHaveBeenCalledTimes(1);
  });
});
