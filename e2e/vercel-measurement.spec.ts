import { expect, test, type Page } from "@playwright/test";

import { VERCEL_MEASUREMENT_PAGE_PATHS } from "@/lib/telemetry/vercel-measurement";
import { marketingUrl, staffUrl, tenantUrl } from "./helpers/origins";

/**
 * Network proof for Vercel Web Analytics 2.0.1 and Speed Insights 2.1.0.
 *
 * The page is the local Playwright server. The measurement scripts are the
 * public production scripts, fulfilled locally. Their POSTs are captured
 * and are not forwarded. Synthetic query values are not patient data.
 *
 * Chromium's automation flags make those scripts return before collecting.
 * This file hides `navigator.webdriver` and uses a normal browser UA so the
 * scripts build the same request bodies they build in production.
 */

const ANALYTICS_SCRIPT_URL = "https://va.vercel-scripts.com/v1/script.js";
const SPEED_SCRIPT_URL =
  "https://va.vercel-scripts.com/v1/speed-insights/script.js";

const SYNTHETIC_QUERY = "synthetic-staff-search";
const SYNTHETIC_FRAGMENT = "synthetic-fragment-token";
const SYNTHETIC_GUIDE = "synthetic-guide-slug";

let analyticsScript = "";
let speedScript = "";

test.use({
  userAgent:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
});

test.beforeAll(async () => {
  const [analytics, speed] = await Promise.all([
    fetch(ANALYTICS_SCRIPT_URL),
    fetch(SPEED_SCRIPT_URL),
  ]);
  expect(analytics.ok).toBe(true);
  expect(speed.ok).toBe(true);
  analyticsScript = await analytics.text();
  speedScript = await speed.text();
  expect(analyticsScript).toContain("beforeSend");
  expect(speedScript).toContain("beforeSend");
});

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", {
      configurable: true,
      get: () => false,
    });
  });
});

test("marketing pages send sanitized Vercel payloads and other hosts send none", async ({
  page,
}) => {
  const capture = await installCapture(page);
  const pricing = await page.goto(
    marketingUrl(
      `/pricing?plan=practice&q=${SYNTHETIC_QUERY}&guide=${SYNTHETIC_GUIDE}#${SYNTHETIC_FRAGMENT}`
    ),
    { waitUntil: "load" }
  );
  expect(pricing?.ok()).toBe(true);
  expect(await page.locator("h1").first().textContent()).toBeTruthy();

  await expect.poll(() => capture.views.length).toBeGreaterThan(0);
  const view = JSON.parse(capture.views[0] ?? "{}") as { o?: string };
  expect(view.o).toBe(marketingUrl("/pricing"));
  expect(JSON.stringify(view)).not.toContain(SYNTHETIC_QUERY);
  expect(JSON.stringify(view)).not.toContain(SYNTHETIC_FRAGMENT);
  expect(JSON.stringify(view)).not.toContain(SYNTHETIC_GUIDE);
  expect(JSON.stringify(view)).not.toContain("utm_");
  expect(view).not.toHaveProperty("dp");
  await expect
    .poll(
      async () => {
        await flushSpeedInsights(page);
        return capture.vitals.length;
      },
      { timeout: 15_000 }
    )
    .toBeGreaterThan(0);
  expectSafeVitalHrefs(capture.vitals);

  await page
    .locator("header")
    .getByRole("link", { name: "About", exact: true })
    .click();
  await expect(page).toHaveURL(marketingUrl("/about"));
  await expect
    .poll(() => capture.views.some((body) => body.includes("/about")))
    .toBe(true);

  await page.goBack();
  await expect(page).toHaveURL(/\/pricing/);
  await expect(page.locator("h1").first()).toBeVisible();

  for (const path of ["/privacy", "/terms"] as const) {
    const legal = await page.context().newPage();
    const legalCapture = await installCapture(legal);
    await legal.goto(
      marketingUrl(`${path}?q=${SYNTHETIC_QUERY}#${SYNTHETIC_FRAGMENT}`),
      { waitUntil: "load" }
    );
    await expect.poll(() => legalCapture.views.length).toBeGreaterThan(0);
    const legalView = JSON.parse(legalCapture.views[0] ?? "{}") as {
      o?: string;
    };
    expect(legalView.o).toBe(marketingUrl(path));
    expect(JSON.stringify(legalCapture.views)).not.toContain(SYNTHETIC_QUERY);
    expect(legalCapture.scripts.some((url) => url.includes("gtm"))).toBe(false);
    expect(legalCapture.google).toEqual([]);
    await legal.close();
  }

  await page.waitForTimeout(300);
  await page.evaluate(() => {
    window.localStorage.setItem("va-disable", "1");
  });
  const viewsAfterOptOut = capture.views.length;
  const vitalsAfterOptOut = capture.vitals.length;
  await page
    .locator("header")
    .getByRole("link", { name: "About", exact: true })
    .click();
  await expect(page).toHaveURL(marketingUrl("/about"));
  await page.waitForTimeout(500);
  expect(capture.views.length).toBe(viewsAfterOptOut);
  expect(capture.vitals.length).toBe(vitalsAfterOptOut);
  expect(capture.views.join("\n")).not.toContain(SYNTHETIC_QUERY);
  expect(capture.vitals.join("\n")).not.toContain(SYNTHETIC_QUERY);
});

test("founder opt-out prevents both Vercel scripts from loading", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("va-disable", "1");
  });
  const capture = await installCapture(page);
  await page.goto(marketingUrl("/"), { waitUntil: "load" });
  await page.waitForTimeout(500);
  expect(capture.scriptRequests).toEqual([]);
  expect(capture.views).toEqual([]);
  expect(capture.events).toEqual([]);
  expect(capture.vitals).toEqual([]);
});

test("staff, operator, demo, and patient documents send no Vercel telemetry", async ({
  page,
}) => {
  const targets = [
    staffUrl(`/login?q=${SYNTHETIC_QUERY}#${SYNTHETIC_FRAGMENT}`),
    staffUrl(
      `/register?plan=practice&interval=yearly&email=person@example.test`
    ),
    staffUrl(`/reset-password#token=${SYNTHETIC_FRAGMENT}`),
    staffUrl(`/operator?q=${SYNTHETIC_QUERY}`),
    tenantUrl("demo", `/?guide=${SYNTHETIC_GUIDE}#${SYNTHETIC_FRAGMENT}`),
    tenantUrl(
      "demodental",
      `/${SYNTHETIC_GUIDE}?q=${SYNTHETIC_QUERY}#${SYNTHETIC_FRAGMENT}`
    ),
  ];

  for (const url of targets) {
    const next = await page.context().newPage();
    const capture = await installCapture(next);
    const response = await next.goto(url, { waitUntil: "domcontentloaded" });
    expect(response, url).not.toBeNull();
    await next.waitForTimeout(600);
    expect(capture.scriptRequests, url).toEqual([]);
    expect(capture.views, url).toEqual([]);
    expect(capture.events, url).toEqual([]);
    expect(capture.vitals, url).toEqual([]);
    expect(capture.google, url).toEqual([]);
    const joined = [
      ...capture.views,
      ...capture.events,
      ...capture.vitals,
    ].join("\n");
    expect(joined, url).not.toContain(SYNTHETIC_QUERY);
    expect(joined, url).not.toContain(SYNTHETIC_GUIDE);
    expect(joined, url).not.toContain(SYNTHETIC_FRAGMENT);
    await next.close();
  }
});

type Capture = {
  scriptRequests: string[];
  views: string[];
  events: string[];
  vitals: string[];
  google: string[];
  scripts: string[];
};

async function installCapture(page: Page): Promise<Capture> {
  const capture: Capture = {
    scriptRequests: [],
    views: [],
    events: [],
    vitals: [],
    google: [],
    scripts: [],
  };

  await page.route("**/_vercel/insights/script.js", async (route) => {
    capture.scriptRequests.push(route.request().url());
    await route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: analyticsScript,
    });
  });
  await page.route("**/_vercel/speed-insights/script.js", async (route) => {
    capture.scriptRequests.push(route.request().url());
    await route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: speedScript,
    });
  });
  await page.route("**/_vercel/insights/view", async (route) => {
    capture.views.push(route.request().postData() ?? "");
    await route.fulfill({ status: 204, body: "" });
  });
  await page.route("**/_vercel/insights/event", async (route) => {
    capture.events.push(route.request().postData() ?? "");
    await route.fulfill({ status: 204, body: "" });
  });
  await page.route("**/_vercel/speed-insights/vitals", async (route) => {
    capture.vitals.push(route.request().postData() ?? "");
    await route.fulfill({ status: 204, body: "" });
  });
  await page.route("https://va.vercel-scripts.com/**", async (route) => {
    capture.scripts.push(route.request().url());
    await route.abort();
  });
  await page.route("https://vitals.vercel-insights.com/**", async (route) => {
    capture.scripts.push(route.request().url());
    await route.abort();
  });
  await page.route("https://www.googletagmanager.com/**", async (route) => {
    capture.google.push(route.request().url());
    await route.abort();
  });
  await page.route("https://www.google-analytics.com/**", async (route) => {
    capture.google.push(route.request().url());
    await route.abort();
  });

  return capture;
}

/**
 * Production Speed Insights waits 30s unless FCP and TTFB have both been
 * collected, or the document fires `pagehide`. Dispatching that event
 * flushes the batch the script already holds. The POST stays inside the
 * Playwright route and is not forwarded.
 */
async function flushSpeedInsights(page: Page) {
  await page.evaluate(() => {
    window.dispatchEvent(new Event("pagehide"));
  });
}

function expectSafeVitalHrefs(bodies: string[]) {
  const parsed = bodies.map(
    (body) =>
      JSON.parse(body) as {
        metrics?: Array<{ href?: string }>;
      }
  );
  const hrefs = parsed.flatMap((body) =>
    (body.metrics ?? []).map((metric) => metric.href ?? "")
  );
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) {
    const url = new URL(href);
    expect(url.search).toBe("");
    expect(url.hash).toBe("");
    expect(VERCEL_MEASUREMENT_PAGE_PATHS).toContain(url.pathname);
  }
  const serialized = JSON.stringify(parsed);
  expect(serialized).not.toContain(SYNTHETIC_QUERY);
  expect(serialized).not.toContain(SYNTHETIC_FRAGMENT);
  expect(serialized).not.toContain(SYNTHETIC_GUIDE);
}
