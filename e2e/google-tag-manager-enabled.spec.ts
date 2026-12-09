import { expect, type Page, test } from "@playwright/test";

/**
 * Enabled-state network isolation against a mocked same-origin container.
 *
 * Environment: Playwright Chromium, `next start` on port 4174, built with
 * `RIVER_GTM_E2E=1`, `NEXT_PUBLIC_GTM_ENABLED=true`,
 * `NEXT_PUBLIC_GTM_ID=GTM-TEST1234`,
 * `NEXT_PUBLIC_GA4_MEASUREMENT_ID=G-TEST123456`,
 * `CARE_GUIDE_ROOT_DOMAIN=localhost`,
 * `CARE_GUIDE_E2E_BUILD=1`, and `VERCEL` / `VERCEL_ENV` unset.
 * The hostname is the synthetic harness host `localhost`, not
 * `riveraftercare.com.au`.
 *
 * The container is `http://localhost:4174/__river/gtm-test.js`, fulfilled
 * locally. Its body starts a timer that requests
 * `https://www.google-analytics.com/g/collect`, which this test also
 * fulfills. Requests to `googletagmanager.com` are aborted and counted.
 *
 * This is mocked network isolation. It is not validation of a published
 * Google Tag Manager container or a GA4 property.
 */

const PORT = 4174;
const MEASUREMENT_ID = "G-TEST123456";
const DISABLE_TRACE_KEY = "river-test-ga-disable-trace";
const marketing = (path = "/") => `http://localhost:${PORT}${path}`;
const staff = (path = "/") => `http://app.localhost:${PORT}${path}`;
const tenant = (slug: string, path = "/") =>
  `http://${slug}.localhost:${PORT}${path}`;

const MOCK_CONTAINER = `
window.__riverGtmBoot = (window.dataLayer || []).slice();
window.__riverGtmLoads = (window.__riverGtmLoads || 0) + 1;
window.__riverGtmTimer = window.setInterval(function () {
  fetch("https://www.google-analytics.com/g/collect?v=2&tid=G-TEST&en=page_view&_p=" + Date.now());
}, 40);
`;

type MeasurementRecord =
  | {
      kind: "event";
      event: string;
      page_path: unknown;
      page_location: unknown;
    }
  | { kind: "args"; values: unknown[] }
  | { kind: "other" };

async function installMock(page: Page) {
  const scriptRequests: string[] = [];
  const collects: string[] = [];
  const google: string[] = [];

  await page.route("https://www.google-analytics.com/**", async (route) => {
    collects.push(route.request().url());
    await route.fulfill({ status: 204, body: "" });
  });
  await page.route("https://www.googletagmanager.com/**", async (route) => {
    google.push(route.request().url());
    await route.abort();
  });
  await page.route("**/__river/gtm-test.js**", async (route) => {
    scriptRequests.push(route.request().url());
    await route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: MOCK_CONTAINER,
    });
  });

  return { scriptRequests, collects, google };
}

type DisableTraceEvent = {
  kind: string;
  flag: boolean;
  at: number;
};

async function installDisableTrace(page: Page) {
  await page.addInitScript(
    ({ measurementId, traceKey }) => {
      const property = `ga-disable-${measurementId}`;
      const target = window as unknown as Record<string, unknown>;
      const record = (kind: string) => {
        const raw = window.sessionStorage.getItem(traceKey);
        const events = raw ? (JSON.parse(raw) as DisableTraceEvent[]) : [];
        events.push({
          kind,
          flag: target[property] === true,
          at: Date.now(),
        });
        window.sessionStorage.setItem(traceKey, JSON.stringify(events));
      };
      let enabled = false;
      Object.defineProperty(target, property, {
        configurable: true,
        get() {
          return enabled ? true : undefined;
        },
        set(value: unknown) {
          if (value === true) {
            enabled = true;
            record("flag");
            return;
          }
          record("assign-other");
          enabled = false;
        },
      });

      const traceLayer = (layer: unknown[]) => {
        const traced = layer as unknown[] & { __riverTraced?: boolean };
        if (traced.__riverTraced) {
          return;
        }
        const push = layer.push.bind(layer);
        layer.push = (entry: unknown) => {
          const command = entry as {
            0?: unknown;
            1?: unknown;
            2?: { analytics_storage?: string };
          };
          if (
            command?.[0] === "consent" &&
            command[1] === "update" &&
            command[2]?.analytics_storage === "denied"
          ) {
            record("denied-update");
          }
          return push(entry);
        };
        traced.__riverTraced = true;
      };

      let current = window.dataLayer;
      Object.defineProperty(window, "dataLayer", {
        configurable: true,
        get() {
          return current;
        },
        set(value) {
          current = value;
          if (Array.isArray(value)) {
            traceLayer(value);
          }
        },
      });
    },
    { measurementId: MEASUREMENT_ID, traceKey: DISABLE_TRACE_KEY }
  );
}

async function gtmLoads(page: Page): Promise<number> {
  try {
    return await page.evaluate(() => window.__riverGtmLoads ?? 0);
  } catch {
    return -1;
  }
}

async function readDisableTrace(page: Page): Promise<DisableTraceEvent[]> {
  return page.evaluate((traceKey) => {
    const raw = window.sessionStorage.getItem(traceKey);
    return raw ? (JSON.parse(raw) as DisableTraceEvent[]) : [];
  }, DISABLE_TRACE_KEY);
}

function deniedUpdateAfterFlag(events: DisableTraceEvent[]) {
  const denied = events.find((event) => event.kind === "denied-update");
  const flag = events.find((event) => event.kind === "flag");
  return { denied, flag };
}

async function readMeasurement(page: Page): Promise<MeasurementRecord[]> {
  return page.evaluate(() => {
    const layer = window.dataLayer ?? [];
    return layer.map((entry) => {
      if (!entry || typeof entry !== "object") {
        return { kind: "other" as const };
      }
      if (
        "event" in entry &&
        typeof (entry as { event?: unknown }).event === "string"
      ) {
        const record = entry as Record<string, unknown>;
        return {
          kind: "event" as const,
          event: record.event as string,
          page_path: record.page_path ?? null,
          page_location: record.page_location ?? null,
        };
      }
      const args = entry as { length?: number };
      if (typeof args.length === "number") {
        const values: unknown[] = [];
        for (let index = 0; index < args.length; index += 1) {
          values.push((entry as { [key: number]: unknown })[index]);
        }
        return { kind: "args" as const, values };
      }
      return { kind: "other" as const };
    });
  });
}

function isArgs(
  entry: MeasurementRecord
): entry is Extract<MeasurementRecord, { kind: "args" }> {
  return entry.kind === "args";
}

function isEvent(
  entry: MeasurementRecord
): entry is Extract<MeasurementRecord, { kind: "event" }> {
  return entry.kind === "event";
}

async function accept(page: Page) {
  await page.getByRole("button", { name: "Accept analytics" }).click();
  await page.waitForFunction(() => window.__riverGtmLoads === 1);
}

test.describe("enabled harness, mocked container", () => {
  test("does not request the container before consent or after refusal", async ({
    page,
  }) => {
    const mock = await installMock(page);
    await page.goto(marketing("/"), { waitUntil: "load" });
    await expect(
      page.getByRole("heading", { name: "Your privacy choices" })
    ).toBeVisible();
    expect(mock.scriptRequests).toEqual([]);
    expect(mock.collects).toEqual([]);
    expect(mock.google).toEqual([]);

    await page
      .getByRole("button", { name: "Decline optional analytics" })
      .click();
    await expect(
      page.getByRole("heading", { name: "Your privacy choices" })
    ).toBeHidden();
    await page
      .locator("header")
      .getByRole("link", { name: "About", exact: true })
      .click();
    await expect(page).toHaveURL(marketing("/about"));
    expect(mock.scriptRequests).toEqual([]);
    expect(mock.collects).toEqual([]);
    expect(mock.google).toEqual([]);
  });

  test("initialises once, keeps advertising denied, and does not duplicate page views", async ({
    page,
  }) => {
    const mock = await installMock(page);
    await page.goto(marketing("/"), { waitUntil: "load" });
    await page
      .getByRole("link", { name: "View plans", exact: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/pricing$/);
    expect(mock.scriptRequests).toEqual([]);

    await accept(page);
    expect(mock.scriptRequests).toEqual([
      marketing("/__river/gtm-test.js?id=GTM-TEST1234"),
    ]);
    expect(mock.google).toEqual([]);

    const layer = await readMeasurement(page);
    const commands = layer.filter(isArgs);
    expect(commands.map((entry) => entry.values[0])).toEqual([
      "consent",
      "consent",
      "set",
      "set",
    ]);
    const defaults = commands[0]?.values[2] as Record<string, string>;
    const update = commands[1]?.values[2] as Record<string, string>;
    expect(commands[0]?.values[1]).toBe("default");
    expect(defaults.analytics_storage).toBe("denied");
    expect(defaults.ad_storage).toBe("denied");
    expect(defaults.ad_user_data).toBe("denied");
    expect(defaults.ad_personalization).toBe("denied");
    expect(commands[1]?.values[1]).toBe("update");
    expect(update.analytics_storage).toBe("granted");
    expect(update.ad_storage).toBe("denied");
    expect(update.ad_user_data).toBe("denied");
    expect(update.ad_personalization).toBe("denied");
    expect(commands[2]?.values).toEqual(["set", "ads_data_redaction", true]);
    expect(commands[3]?.values).toEqual(["set", "url_passthrough", false]);

    const events = layer.filter(isEvent);
    expect(events.map((entry) => entry.event)).toEqual(["gtm.js", "page_view"]);
    expect(events[1]?.page_path).toBe("/pricing");
    expect(events.some((entry) => entry.event === "pricing_cta_click")).toBe(
      false
    );

    await page
      .locator("header")
      .getByRole("link", { name: "About", exact: true })
      .click();
    await expect(page).toHaveURL(marketing("/about"));
    expect(mock.scriptRequests).toHaveLength(1);
    const afterNav = await readMeasurement(page);
    const views = afterNav
      .filter(isEvent)
      .filter((entry) => entry.event === "page_view");
    expect(views.map((entry) => entry.page_path)).toEqual([
      "/pricing",
      "/about",
    ]);
    expect(mock.google).toEqual([]);
  });

  test("leaves analytics off on privacy, terms, and restricted routes", async ({
    page,
  }) => {
    const mock = await installMock(page);
    await page.goto(marketing("/"), { waitUntil: "load" });
    await accept(page);
    await expect.poll(() => mock.collects.length).toBeGreaterThan(0);

    await page
      .locator("footer")
      .getByRole("link", { name: "Privacy", exact: true })
      .click();
    await expect(page).toHaveURL(marketing("/privacy"));
    await page.waitForLoadState("load");
    expect(await page.evaluate(() => window.__riverGtmLoads ?? 0)).toBe(0);
    const settledPrivacy = mock.collects.length;
    await page.waitForTimeout(200);
    expect(mock.collects.length).toBe(settledPrivacy);

    await page.goto(marketing("/"), { waitUntil: "load" });
    await page
      .locator("footer")
      .getByRole("link", { name: "Terms", exact: true })
      .click();
    await expect(page).toHaveURL(marketing("/terms"));
    expect(await page.evaluate(() => window.__riverGtmLoads ?? 0)).toBe(0);

    const direct = [
      marketing("/privacy"),
      marketing("/terms"),
      marketing("/login"),
      marketing("/register"),
      marketing("/billing"),
      staff("/login"),
      tenant("demo", "/extraction"),
    ];
    for (const url of direct) {
      const next = await page.context().newPage();
      const nextMock = await installMock(next);
      await next.goto(url, { waitUntil: "domcontentloaded" });
      expect(nextMock.scriptRequests, url).toEqual([]);
      expect(nextMock.collects, url).toEqual([]);
      expect(nextMock.google, url).toEqual([]);
      await next.close();
    }
  });

  test("stops measurement on back and forward across an analytics-free document", async ({
    page,
  }) => {
    const mock = await installMock(page);
    await page.goto(marketing("/"), { waitUntil: "load" });
    await accept(page);
    await page
      .locator("header")
      .getByRole("link", { name: "About", exact: true })
      .click();
    await expect(page).toHaveURL(marketing("/about"));
    await expect.poll(() => mock.collects.length).toBeGreaterThan(0);

    await page
      .locator("footer")
      .getByRole("link", { name: "Privacy", exact: true })
      .click();
    await expect(page).toHaveURL(marketing("/privacy"));
    await page.waitForLoadState("load");
    expect(await page.evaluate(() => window.__riverGtmLoads ?? 0)).toBe(0);
    const onPrivacy = mock.collects.length;
    await page.waitForTimeout(200);
    expect(mock.collects.length).toBe(onPrivacy);

    await page.goBack();
    await expect(page).toHaveURL(marketing("/about"));
    await expect.poll(() => mock.collects.length).toBeGreaterThan(onPrivacy);
    const restored = mock.collects.length;

    await page.goForward();
    await expect(page).toHaveURL(marketing("/privacy"));
    await page.waitForLoadState("load");
    const afterHistory = mock.collects.length;
    await page.waitForTimeout(200);
    expect(mock.collects.length).toBe(afterHistory);
    expect(mock.google).toEqual([]);
  });

  test("withdrawal, founder opt-out, and cross-tab consent stop or start measurement safely", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const first = await context.newPage();
    const second = await context.newPage();
    const firstMock = await installMock(first);
    const secondMock = await installMock(second);

    await first.goto(marketing("/"), { waitUntil: "load" });
    await second.goto(marketing("/about"), { waitUntil: "load" });
    expect(firstMock.scriptRequests).toEqual([]);
    expect(secondMock.scriptRequests).toEqual([]);

    await accept(first);
    await expect
      .poll(() => second.evaluate(() => window.__riverGtmLoads ?? 0))
      .toBe(1);
    expect(secondMock.scriptRequests).toHaveLength(1);
    await expect.poll(() => secondMock.collects.length).toBeGreaterThan(0);

    await first.getByRole("button", { name: "Privacy preferences" }).click();
    await first
      .getByRole("button", { name: "Decline optional analytics" })
      .click();
    await expect(first).toHaveURL(marketing("/"));
    await first.waitForTimeout(150);
    const afterWithdrawal = firstMock.collects.length;
    await first.waitForTimeout(150);
    expect(firstMock.collects.length).toBe(afterWithdrawal);
    await expect
      .poll(() => second.evaluate(() => window.__riverGtmLoads ?? 0))
      .toBe(0);

    await first.evaluate(() => {
      window.localStorage.setItem("va-disable", "1");
      window.dispatchEvent(
        new StorageEvent("storage", { key: "va-disable", newValue: "1" })
      );
    });
    await first.waitForTimeout(200);
    expect(firstMock.scriptRequests).toHaveLength(1);

    const optedOut = await context.newPage();
    const optedMock = await installMock(optedOut);
    await optedOut.addInitScript(() => {
      window.localStorage.setItem("va-disable", "1");
    });
    await optedOut.goto(marketing("/"), { waitUntil: "load" });
    await expect(
      optedOut.getByRole("heading", { name: "Your privacy choices" })
    ).toHaveCount(0);
    expect(optedMock.scriptRequests).toEqual([]);
    expect(optedMock.collects).toEqual([]);
    await context.close();
  });

  test("a later pricing click does not keep the previous plan parameters", async ({
    page,
  }) => {
    const mock = await installMock(page);
    await page.goto(marketing("/pricing"), { waitUntil: "load" });
    await accept(page);
    await page.evaluate(() => {
      const blockNavigation = (event: Event) => {
        const target = event.target;
        if (target instanceof Element && target.closest("a")) {
          event.preventDefault();
        }
      };
      document.addEventListener("click", blockNavigation, true);
      window.__riverBlockNavigation = blockNavigation;
    });
    await page
      .locator(
        '[data-river-analytics-cta-type="select_plan"][data-river-analytics-plan-type="essential"][data-river-analytics-billing-interval="monthly"]'
      )
      .click();
    await page
      .locator(
        '[data-river-analytics-cta-type="talk_to_us"][data-river-analytics-plan-type="group"]'
      )
      .click();
    const model = await page.evaluate(() => {
      const state: Record<string, unknown> = {};
      for (const entry of window.dataLayer ?? []) {
        if (!entry || typeof entry !== "object" || !("event" in entry)) {
          continue;
        }
        const message = entry as Record<string, unknown>;
        if (message.event === "gtm.js" || typeof message.event !== "string") {
          continue;
        }
        for (const key of Object.keys(message)) {
          if (message[key] === undefined) {
            delete state[key];
          } else {
            state[key] = message[key];
          }
        }
      }
      return {
        event: state.event ?? null,
        cta_type: state.cta_type ?? null,
        plan_type: Object.hasOwn(state, "plan_type") ? state.plan_type : null,
        billing_interval: Object.hasOwn(state, "billing_interval")
          ? state.billing_interval
          : null,
        page_path: state.page_path ?? null,
      };
    });
    expect(model).toEqual({
      event: "pricing_cta_click",
      cta_type: "talk_to_us",
      plan_type: "group",
      billing_interval: null,
      page_path: "/pricing",
    });
    expect(mock.google).toEqual([]);

    await page.evaluate(() => {
      if (window.__riverBlockNavigation) {
        document.removeEventListener(
          "click",
          window.__riverBlockNavigation,
          true
        );
      }
    });
    await page
      .locator("header")
      .getByRole("link", { name: "About", exact: true })
      .click();
    await expect(page).toHaveURL(marketing("/about"));
    const afterNavigation = await page.evaluate(() => {
      const state: Record<string, unknown> = {};
      for (const entry of window.dataLayer ?? []) {
        if (!entry || typeof entry !== "object" || !("event" in entry)) {
          continue;
        }
        const message = entry as Record<string, unknown>;
        if (typeof message.event !== "string" || message.event === "gtm.js") {
          continue;
        }
        for (const key of Object.keys(message)) {
          if (message[key] === undefined) delete state[key];
          else state[key] = message[key];
        }
      }
      return {
        event: state.event ?? null,
        page_path: state.page_path ?? null,
        plan_type: Object.hasOwn(state, "plan_type") ? state.plan_type : null,
      };
    });
    expect(afterNavigation).toEqual({
      event: "page_view",
      page_path: "/about",
      plan_type: null,
    });
  });

  test("invalid and expired consent fail closed", async ({ page }) => {
    const expired = JSON.stringify({
      v: 1,
      analytics: "granted",
      updatedAt: "2020-01-01T00:00:00.000Z",
      expiresAt: "2020-07-01T00:00:00.000Z",
    });
    await page.addInitScript((raw) => {
      window.localStorage.setItem("river-aftercare:analytics-consent", raw);
    }, "{");
    const invalid = await installMock(page);
    await page.goto(marketing("/"), { waitUntil: "load" });
    await expect(
      page.getByRole("heading", { name: "Your privacy choices" })
    ).toBeVisible();
    expect(invalid.scriptRequests).toEqual([]);

    const next = await page.context().newPage();
    await next.addInitScript((raw) => {
      window.localStorage.setItem("river-aftercare:analytics-consent", raw);
      document.cookie = "_ga=GA1.1.synthetic-expired; Path=/; SameSite=Lax";
      document.cookie = "aftercare-guide-ui-theme=dark; Path=/; SameSite=Lax";
      document.cookie =
        "authjs.session-token=synthetic-session; Path=/; SameSite=Lax";
    }, expired);
    const expiredMock = await installMock(next);
    await next.goto(marketing("/about"), { waitUntil: "load" });
    await expect(
      next.getByRole("heading", { name: "Your privacy choices" })
    ).toBeVisible();
    expect(expiredMock.scriptRequests).toEqual([]);
    expect(expiredMock.google).toEqual([]);

    await expect
      .poll(() => next.evaluate(() => document.cookie))
      .not.toContain("_ga");
    const expiredCookie = await next.evaluate(() => document.cookie);
    expect(expiredCookie).toContain("aftercare-guide-ui-theme=dark");
    expect(expiredCookie).toContain("authjs.session-token=synthetic-session");
  });

  test("withdrawal clears Google cookies on marketing, privacy, and terms without a privacy reload", async ({
    page,
    browser,
  }) => {
    const mock = await installMock(page);
    await page.goto(marketing("/"), { waitUntil: "load" });
    await accept(page);
    await plantBrowserState(page);
    await page.getByRole("button", { name: "Privacy preferences" }).click();
    await page
      .getByRole("button", { name: "Decline optional analytics" })
      .click();
    await expect(page).toHaveURL(marketing("/"));
    await expect
      .poll(() => page.evaluate(() => document.cookie))
      .not.toContain("_ga");
    await expectPreservedBrowserState(page);
    const afterWithdrawal = mock.collects.length;
    await page.waitForTimeout(200);
    expect(mock.collects.length).toBe(afterWithdrawal);
    expect(mock.google).toEqual([]);

    for (const path of ["/privacy", "/terms"] as const) {
      const legalContext = await browser.newContext();
      const legal = await legalContext.newPage();
      const legalMock = await installMock(legal);
      await legal.goto(marketing("/"), { waitUntil: "load" });
      await accept(legal);
      await plantBrowserState(legal);
      const requestsBeforeLegal = legalMock.scriptRequests.length;
      const collectsBeforeLegal = legalMock.collects.length;
      const googleBeforeLegal = legalMock.google.length;
      await legal.goto(marketing(path), { waitUntil: "load" });
      expect(await legal.evaluate(() => window.__riverGtmLoads ?? 0)).toBe(0);
      expect(legalMock.scriptRequests).toHaveLength(requestsBeforeLegal);
      expect(legalMock.collects).toHaveLength(collectsBeforeLegal);
      expect(legalMock.google).toHaveLength(googleBeforeLegal);
      expect(await legal.evaluate(() => document.cookie)).toContain("_ga=");
      const origin = await legal.evaluate(() => performance.timeOrigin);
      await legal.getByRole("button", { name: "Privacy preferences" }).click();
      await legal
        .getByRole("button", { name: "Decline optional analytics" })
        .click();
      await expect(legal).toHaveURL(marketing(path));
      expect(await legal.evaluate(() => performance.timeOrigin)).toBe(origin);
      await expect
        .poll(() => legal.evaluate(() => document.cookie))
        .not.toContain("_ga");
      await expectPreservedBrowserState(legal);
      expect(legalMock.scriptRequests).toHaveLength(requestsBeforeLegal);
      expect(legalMock.collects).toHaveLength(collectsBeforeLegal);
      expect(legalMock.google).toHaveLength(googleBeforeLegal);
      await legalContext.close();
    }
  });

  test("another tab and a founder opt-out clear cookies without loading the container", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const marketingTab = await context.newPage();
    const privacyTab = await context.newPage();
    const marketingMock = await installMock(marketingTab);
    const privacyMock = await installMock(privacyTab);

    await marketingTab.goto(marketing("/"), { waitUntil: "load" });
    await privacyTab.goto(marketing("/privacy"), { waitUntil: "load" });
    await accept(marketingTab);
    await plantBrowserState(marketingTab);
    expect(await privacyTab.evaluate(() => document.cookie)).toContain("_ga=");
    expect(await privacyTab.evaluate(() => window.__riverGtmLoads ?? 0)).toBe(
      0
    );

    await marketingTab
      .getByRole("button", { name: "Privacy preferences" })
      .click();
    await marketingTab
      .getByRole("button", { name: "Decline optional analytics" })
      .click();
    await expect
      .poll(() => privacyTab.evaluate(() => document.cookie))
      .not.toContain("_ga");
    expect(await privacyTab.evaluate(() => window.__riverGtmLoads ?? 0)).toBe(
      0
    );
    await expect(privacyTab).toHaveURL(marketing("/privacy"));
    await expectPreservedBrowserState(privacyTab);
    expect(privacyMock.scriptRequests).toEqual([]);
    expect(privacyMock.google).toEqual([]);
    const settled = marketingMock.collects.length;
    await marketingTab.waitForTimeout(200);
    expect(marketingMock.collects.length).toBe(settled);
    await context.close();

    const optOutContext = await browser.newContext();
    const optedOut = await optOutContext.newPage();
    const optedMock = await installMock(optedOut);
    await optedOut.goto(marketing("/"), { waitUntil: "load" });
    await accept(optedOut);
    await plantBrowserState(optedOut);
    await optedOut.goto(marketing("/terms"), { waitUntil: "load" });
    const requestsOnTerms = optedMock.scriptRequests.length;
    const collectsOnTerms = optedMock.collects.length;
    const googleOnTerms = optedMock.google.length;
    const termsOrigin = await optedOut.evaluate(() => performance.timeOrigin);
    await optedOut.evaluate(() => {
      window.localStorage.setItem("va-disable", "1");
      window.dispatchEvent(
        new StorageEvent("storage", { key: "va-disable", newValue: "1" })
      );
    });
    await expect
      .poll(() => optedOut.evaluate(() => document.cookie))
      .not.toContain("_ga");
    expect(await optedOut.evaluate(() => performance.timeOrigin)).toBe(
      termsOrigin
    );
    expect(await optedOut.evaluate(() => window.__riverGtmLoads ?? 0)).toBe(0);
    expect(
      await optedOut.evaluate(() => window.localStorage.getItem("va-disable"))
    ).toBe("1");
    expect(
      await optedOut.evaluate(() =>
        window.localStorage.getItem("aftercare-guide-marketing-theme")
      )
    ).toBe("dark");
    expect(optedMock.scriptRequests).toHaveLength(requestsOnTerms);
    expect(optedMock.collects).toHaveLength(collectsOnTerms);
    expect(optedMock.google).toHaveLength(googleOnTerms);
    await optOutContext.close();
  });

  test("ga-disable is set before a denied update, including cross-tab and unload, and re-consent still loads", async ({
    browser,
  }, testInfo) => {
    test.setTimeout(120_000);
    const timing: Record<string, unknown> = {};

    const absent = await browser.newContext();
    const absentPage = await absent.newPage();
    await installDisableTrace(absentPage);
    const absentMock = await installMock(absentPage);
    await absentPage.goto(marketing("/"), { waitUntil: "load" });
    expect(absentMock.scriptRequests).toEqual([]);
    expect(await readDisableTrace(absentPage)).toEqual([]);
    await absentPage
      .getByRole("button", { name: "Decline optional analytics" })
      .click();
    await expect(
      absentPage.getByRole("heading", { name: "Your privacy choices" })
    ).toBeHidden();
    expect(absentMock.scriptRequests).toEqual([]);
    expect(await readDisableTrace(absentPage)).toEqual([]);
    await absentPage
      .getByRole("button", { name: "Privacy preferences" })
      .click();
    await absentPage.getByRole("button", { name: "Accept analytics" }).click();
    await absentPage.waitForFunction(() => window.__riverGtmLoads === 1);
    expect(
      (await readDisableTrace(absentPage)).some(
        (event) => event.kind === "flag"
      )
    ).toBe(false);
    await absent.close();

    const signals = await browser.newContext();
    const signalPage = await signals.newPage();
    await installDisableTrace(signalPage);
    const signalMock = await installMock(signalPage);
    await signalPage.goto(marketing("/"), { waitUntil: "load" });
    await accept(signalPage);
    await signalPage.evaluate(() => {
      window.dispatchEvent(new Event("pagehide"));
    });
    expect(
      (await readDisableTrace(signalPage)).some(
        (event) => event.kind === "flag"
      )
    ).toBe(false);
    await signalPage.evaluate((id) => {
      const granted = window.localStorage.getItem(
        "river-aftercare:analytics-consent"
      );
      if (!granted) {
        throw new Error("missing granted consent");
      }
      window.localStorage.setItem(
        "river-aftercare:analytics-consent",
        granted.replace('"analytics":"granted"', '"analytics":"denied"')
      );
      window.dispatchEvent(new Event("pagehide"));
      const property = `ga-disable-${id}`;
      const target = window as unknown as Record<string, unknown>;
      if (target[property] !== true) {
        throw new Error("pagehide did not set ga-disable");
      }
    }, MEASUREMENT_ID);
    const pageHideTrace = deniedUpdateAfterFlag(
      await readDisableTrace(signalPage)
    );
    expect(pageHideTrace.flag?.flag).toBe(true);
    expect(
      (await readDisableTrace(signalPage)).some(
        (event) => event.kind === "assign-other"
      )
    ).toBe(false);
    await signalPage.evaluate(() => {
      window.dispatchEvent(
        new PageTransitionEvent("pageshow", { persisted: true })
      );
    });
    await expect.poll(() => gtmLoads(signalPage)).toBe(0);
    const restored = deniedUpdateAfterFlag(await readDisableTrace(signalPage));
    expect(restored.flag?.flag).toBe(true);
    expect(restored.denied?.flag).toBe(true);
    expect(
      restored.flag && restored.denied && restored.flag.at <= restored.denied.at
    ).toBe(true);
    expect(
      await signalPage.evaluate(
        (id) => window.localStorage.getItem(`ga-disable-${id}`),
        MEASUREMENT_ID
      )
    ).toBeNull();
    await signalPage.evaluate(
      (key) => window.sessionStorage.removeItem(key),
      DISABLE_TRACE_KEY
    );
    await signalPage
      .getByRole("button", { name: "Privacy preferences" })
      .click();
    await signalPage.getByRole("button", { name: "Accept analytics" }).click();
    await expect.poll(() => gtmLoads(signalPage)).toBe(1);
    expect(
      (await readDisableTrace(signalPage)).some(
        (event) => event.kind === "flag"
      )
    ).toBe(false);
    await expect.poll(() => signalMock.collects.length).toBeGreaterThan(0);
    const viewsBefore = signalMock.collects.length;
    await signalPage.evaluate(
      (key) => window.sessionStorage.removeItem(key),
      DISABLE_TRACE_KEY
    );
    await signalPage
      .getByRole("button", { name: "Privacy preferences" })
      .click();
    await signalPage
      .getByRole("button", { name: "Decline optional analytics" })
      .click();
    await expect(signalPage).toHaveURL(marketing("/"));
    const withdrawn = deniedUpdateAfterFlag(await readDisableTrace(signalPage));
    expect(withdrawn.flag?.flag).toBe(true);
    expect(withdrawn.denied?.flag).toBe(true);
    expect(
      withdrawn.flag &&
        withdrawn.denied &&
        withdrawn.flag.at <= withdrawn.denied.at
    ).toBe(true);
    await signalPage.waitForTimeout(200);
    expect(signalMock.collects.length).toBeGreaterThanOrEqual(viewsBefore);
    const afterReloadBaseline = signalMock.scriptRequests.length;
    await signalPage.reload({ waitUntil: "load" });
    await expect.poll(() => gtmLoads(signalPage)).toBe(0);
    expect(signalMock.scriptRequests).toHaveLength(afterReloadBaseline);
    expect(signalMock.google).toEqual([]);
    timing.sameTab = withdrawn;
    timing.pageHide = pageHideTrace;
    timing.restored = restored;
    await signals.close();

    const tabs = await browser.newContext();
    const originTab = await tabs.newPage();
    const observingTab = await tabs.newPage();
    await installDisableTrace(originTab);
    await installDisableTrace(observingTab);
    const originMock = await installMock(originTab);
    const observingMock = await installMock(observingTab);
    await originTab.goto(marketing("/"), { waitUntil: "load" });
    await observingTab.goto(marketing("/pricing"), { waitUntil: "load" });
    await accept(originTab);
    await expect.poll(() => gtmLoads(observingTab)).toBe(1);
    await originTab
      .getByRole("button", { name: "Privacy preferences" })
      .click();
    const originatingAt = Date.now();
    await originTab
      .getByRole("button", { name: "Decline optional analytics" })
      .click();
    await expect.poll(() => gtmLoads(observingTab)).toBe(0);
    const observed = deniedUpdateAfterFlag(
      await readDisableTrace(observingTab)
    );
    expect(observed.flag?.flag).toBe(true);
    expect(observed.denied?.flag).toBe(true);
    expect(
      observed.flag && observed.denied && observed.flag.at <= observed.denied.at
    ).toBe(true);
    const crossTabDelayMs =
      observed.flag === undefined ? null : observed.flag.at - originatingAt;
    expect(typeof crossTabDelayMs).toBe("number");
    expect(observingMock.google).toEqual([]);
    const originSettled = originMock.collects.length;
    await originTab.waitForTimeout(200);
    expect(originMock.collects.length).toBe(originSettled);
    timing.originatingAt = originatingAt;
    timing.crossTabDelayMs = crossTabDelayMs;
    timing.observed = observed;
    await tabs.close();

    const founder = await browser.newContext();
    const founderPage = await founder.newPage();
    const founderOther = await founder.newPage();
    await installDisableTrace(founderPage);
    await installDisableTrace(founderOther);
    await installMock(founderPage);
    await installMock(founderOther);
    await founderPage.goto(marketing("/"), { waitUntil: "load" });
    await founderOther.goto(marketing("/about"), { waitUntil: "load" });
    await accept(founderPage);
    await expect.poll(() => gtmLoads(founderOther)).toBe(1);
    const founderOriginAt = Date.now();
    await founderPage.evaluate(() => {
      window.localStorage.setItem("va-disable", "1");
      window.dispatchEvent(
        new StorageEvent("storage", { key: "va-disable", newValue: "1" })
      );
    });
    await expect.poll(() => gtmLoads(founderPage)).toBe(0);
    await expect.poll(() => gtmLoads(founderOther)).toBe(0);
    const founderSame = deniedUpdateAfterFlag(
      await readDisableTrace(founderPage)
    );
    const founderCross = deniedUpdateAfterFlag(
      await readDisableTrace(founderOther)
    );
    expect(founderSame.flag?.flag).toBe(true);
    expect(founderSame.denied?.flag).toBe(true);
    expect(founderCross.flag?.flag).toBe(true);
    expect(founderCross.denied?.flag).toBe(true);
    expect(founderCross.flag && founderCross.flag.at >= founderOriginAt).toBe(
      true
    );
    timing.founderSame = founderSame;
    timing.founderCross = founderCross;
    timing.founderCrossDelayMs =
      founderCross.flag === undefined
        ? null
        : founderCross.flag.at - founderOriginAt;
    await founder.close();

    const hidden = await browser.newContext();
    const visiblePage = await hidden.newPage();
    const hiddenPage = await hidden.newPage();
    await installDisableTrace(visiblePage);
    await installDisableTrace(hiddenPage);
    await installMock(visiblePage);
    await installMock(hiddenPage);
    await visiblePage.goto(marketing("/"), { waitUntil: "load" });
    await hiddenPage.goto(marketing("/dental"), { waitUntil: "load" });
    await accept(visiblePage);
    await expect.poll(() => gtmLoads(hiddenPage)).toBe(1);
    await hiddenPage.evaluate(
      (key) => window.sessionStorage.removeItem(key),
      DISABLE_TRACE_KEY
    );
    let hiddenMode = "visible-page";
    try {
      const client = await hidden.newCDPSession(hiddenPage);
      await client.send("Page.setWebLifecycleState", { state: "frozen" });
      hiddenMode = "cdp-frozen";
    } catch (error) {
      hiddenMode = `cdp-unavailable:${error instanceof Error ? error.message : "error"}`;
    }
    const hiddenWithdrawAt = Date.now();
    await visiblePage
      .getByRole("button", { name: "Privacy preferences" })
      .click();
    await visiblePage
      .getByRole("button", { name: "Decline optional analytics" })
      .click();
    let resumedAt: number | null = null;
    if (hiddenMode === "cdp-frozen") {
      timing.duringFreeze =
        "not-observed: frozen page JavaScript does not run, so the trace cannot be read until the page is resumed";
      const client = await hidden.newCDPSession(hiddenPage);
      await client.send("Page.setWebLifecycleState", { state: "active" });
      resumedAt = Date.now();
    }
    await expect.poll(() => gtmLoads(hiddenPage)).toBe(0);
    const hiddenObserved = deniedUpdateAfterFlag(
      await readDisableTrace(hiddenPage)
    );
    expect(hiddenObserved.flag?.flag).toBe(true);
    expect(hiddenObserved.denied?.flag).toBe(true);
    timing.hiddenMode = hiddenMode;
    timing.hiddenWithdrawAt = hiddenWithdrawAt;
    timing.resumedAt = resumedAt;
    timing.hiddenObserved = hiddenObserved;
    timing.hiddenDelayMs =
      hiddenObserved.flag === undefined
        ? null
        : hiddenObserved.flag.at - hiddenWithdrawAt;
    await hidden.close();

    console.log(`withdrawal-timing ${JSON.stringify(timing)}`);
    await testInfo.attach("withdrawal-timing.json", {
      body: JSON.stringify(timing, null, 2),
      contentType: "application/json",
    });
  });
});

async function plantBrowserState(page: Page) {
  await page.evaluate(() => {
    document.cookie = "_ga=GA1.1.synthetic-ga; Path=/; SameSite=Lax";
    document.cookie = "_ga_TEST=1.synthetic; Path=/; SameSite=Lax";
    document.cookie = "aftercare-guide-ui-theme=dark; Path=/; SameSite=Lax";
    document.cookie =
      "authjs.session-token=synthetic-session; Path=/; SameSite=Lax";
    window.localStorage.setItem("aftercare-guide-marketing-theme", "dark");
  });
}

async function expectPreservedBrowserState(page: Page) {
  const cookie = await page.evaluate(() => document.cookie);
  expect(cookie).toContain("aftercare-guide-ui-theme=dark");
  expect(cookie).toContain("authjs.session-token=synthetic-session");
  expect(cookie).not.toContain("_ga");
  expect(
    await page.evaluate(() =>
      window.localStorage.getItem("aftercare-guide-marketing-theme")
    )
  ).toBe("dark");
}

declare global {
  interface Window {
    __riverGtmLoads?: number;
    __riverGtmBoot?: unknown[];
    __riverGtmTimer?: number;
    dataLayer?: unknown[];
    __riverBlockNavigation?: (event: Event) => void;
  }
}
