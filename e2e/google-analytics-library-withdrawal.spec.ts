import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";

import { expect, test, type Page, type Request } from "@playwright/test";

/**
 * Pinned library, outside the repository. Retrieved 2026-12-09 from
 * https://www.googletagmanager.com/gtag/js?id=G-TEST123456
 * SHA-256 242a23a6fc261d3f0ab8a1440e09a03f44fc543b5d6f243c621e95f5c6336a50
 *
 * The application does not import this file. Requests to Google are fulfilled
 * locally. Chromium also maps the known Google measurement hosts to 0.0.0.0
 * so a request that escapes Playwright's route still cannot connect.
 *
 * Google documents `window['ga-disable-MEASUREMENT_ID'] = true` before the
 * tag initialises. These tests also set it after the tag has already loaded.
 * Suppression in that second case is an observation about this pinned file,
 * not a permanent guarantee.
 */

const MEASUREMENT_ID = "G-TEST123456";
const LIBRARY_PATH =
  process.env.RIVER_GTAG_LIBRARY_PATH ?? "/tmp/ga4-library/gtag.js";
const EXPECTED_SHA256 =
  "242a23a6fc261d3f0ab8a1440e09a03f44fc543b5d6f243c621e95f5c6336a50";

type Hit = {
  url: string;
  method: string;
  via: string;
  event: string | null;
  phase: string;
};

test.beforeAll(() => {
  const file = statSync(LIBRARY_PATH);
  expect(file.isFile()).toBe(true);
  const bytes = readFileSync(LIBRARY_PATH);
  const digest = createHash("sha256").update(bytes).digest("hex");
  expect(digest).toBe(EXPECTED_SHA256);
});

test("without ga-disable, withdrawal still emits a collection request", async ({
  page,
}, testInfo) => {
  const hits = await runSession(page, { disableBeforeDenial: false });
  const after = hits.filter((hit) => hit.phase === "after-withdrawal");
  await testInfo.attach("baseline-hits.json", {
    body: JSON.stringify(hits, null, 2),
    contentType: "application/json",
  });
  expect(hits.some((hit) => hit.phase === "granted")).toBe(true);
  expect(after.length).toBeGreaterThan(0);
  expect(after.some((hit) => hit.event === "user_engagement")).toBe(true);
  expect(
    after.every(
      (hit) =>
        hit.via === "fetch" ||
        hit.via === "xhr" ||
        hit.via === "image" ||
        hit.via === "ping"
    )
  ).toBe(true);
});

test("ga-disable before the denied update suppresses later collection", async ({
  page,
}, testInfo) => {
  const hits = await runSession(page, { disableBeforeDenial: true });
  const after = hits.filter((hit) => hit.phase === "after-withdrawal");
  await testInfo.attach("corrected-hits.json", {
    body: JSON.stringify(hits, null, 2),
    contentType: "application/json",
  });
  expect(hits.some((hit) => hit.phase === "granted")).toBe(true);
  expect(after).toEqual([]);
});

async function runSession(
  page: Page,
  options: { disableBeforeDenial: boolean }
): Promise<Hit[]> {
  const library = readFileSync(LIBRARY_PATH, "utf8");
  const hits: Hit[] = [];
  let phase = "bootstrap";

  const record = (request: Request, via: string) => {
    const url = request.url();
    if (!isMeasurementUrl(url) && !isGoogleScript(url)) {
      return;
    }
    hits.push({
      url,
      method: request.method(),
      via,
      event: eventName(url, request.postData()),
      phase,
    });
  };

  page.on("request", (request) => {
    record(request, request.resourceType());
  });

  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (url.startsWith("https://www.googletagmanager.com/gtag/js")) {
      await route.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: library,
      });
      return;
    }
    if (isGoogleHost(url)) {
      await route.fulfill({ status: 204, body: "" });
      return;
    }
    await route.continue();
  });

  await page.route("http://127.0.0.1:4179/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<!DOCTYPE html><html><head><title>library</title></head><body>library</body></html>",
    });
  });
  await page.goto("http://127.0.0.1:4179/", { waitUntil: "domcontentloaded" });

  await page.addScriptTag({
    content: `
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      window.gtag = gtag;
      gtag('consent', 'default', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
      });
      gtag('js', new Date());
      gtag('config', '${MEASUREMENT_ID}', { send_page_view: false });
    `,
  });
  await page.addScriptTag({
    url: `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`,
  });
  await page.waitForFunction(
    () =>
      typeof (window as Window & { google_tag_data?: unknown })
        .google_tag_data === "object"
  );

  phase = "granted";
  await page.evaluate(() => {
    (window as Window & { __riverPhase?: string }).__riverPhase = "granted";
  });
  await page.evaluate((id) => {
    const gtag = (window as Window & { gtag?: (...args: unknown[]) => void })
      .gtag;
    gtag?.("consent", "update", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    gtag?.("event", "page_view", { send_to: id });
  }, MEASUREMENT_ID);
  await expect
    .poll(
      () =>
        hits.filter(
          (hit) => hit.phase === "granted" && isMeasurementUrl(hit.url)
        ).length,
      { timeout: 5_000 }
    )
    .toBeGreaterThan(0);
  await page.waitForTimeout(1000);

  phase = "after-withdrawal";
  await page.evaluate(() => {
    (window as Window & { __riverPhase?: string }).__riverPhase =
      "after-withdrawal";
  });
  await page.evaluate(
    ({ id, disable }) => {
      if (disable) {
        (window as unknown as Record<string, unknown>)[`ga-disable-${id}`] =
          true;
      }
      const gtag = (window as Window & { gtag?: (...args: unknown[]) => void })
        .gtag;
      gtag?.("consent", "update", {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => "hidden",
      });
      document.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("pagehide"));
    },
    { id: MEASUREMENT_ID, disable: options.disableBeforeDenial }
  );
  await page.waitForTimeout(1500);

  const measurement = hits.filter((hit) => isMeasurementUrl(hit.url));
  console.log(
    JSON.stringify({
      label: options.disableBeforeDenial ? "corrected" : "baseline",
      granted: measurement
        .filter((hit) => hit.phase === "granted")
        .map((hit) => ({ event: hit.event, via: hit.via })),
      afterWithdrawal: measurement
        .filter((hit) => hit.phase === "after-withdrawal")
        .map((hit) => ({
          event: hit.event,
          via: hit.via,
          gcs: hit.url.match(/[?&]gcs=([^&]+)/)?.[1] ?? null,
        })),
    })
  );
  return measurement;
}

function isGoogleHost(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return (
      host === "www.googletagmanager.com" ||
      host.endsWith(".google-analytics.com") ||
      host === "google-analytics.com" ||
      host.endsWith(".analytics.google.com") ||
      host === "analytics.google.com" ||
      host.endsWith(".google.com") ||
      host === "google.com" ||
      host.endsWith(".doubleclick.net") ||
      host.endsWith(".googleadservices.com")
    );
  } catch {
    return false;
  }
}

function isGoogleScript(url: string): boolean {
  return url.includes("googletagmanager.com/gtag/js");
}

function isMeasurementUrl(url: string): boolean {
  return /google-analytics\.com|analytics\.google\.com|google\.com\/.*collect|doubleclick\.net|googleadservices\.com/.test(
    url
  );
}

function eventName(url: string, body: string | null): string | null {
  const source = `${url}&${body ?? ""}`;
  const match = source.match(/(?:^|[?&])en=([^&]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}
