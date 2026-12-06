import { expect, test, type Page } from "@playwright/test";

declare global {
  interface Window {
    __riverDocument?: string;
  }
}

import {
  marketingUrl,
  staffUrl,
  tenantUrl,
  DEMO_TENANT_SLUG,
} from "./helpers/origins";

function isGoogleMeasurement(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return (
      host === "www.googletagmanager.com" ||
      host === "www.google-analytics.com" ||
      host.endsWith(".google-analytics.com") ||
      host.endsWith(".analytics.google.com") ||
      host.endsWith(".doubleclick.net") ||
      host === "www.googleadservices.com" ||
      host === "www.googletagmanager.com"
    );
  } catch {
    return false;
  }
}

async function googleRequests(page: Page): Promise<string[]> {
  const seen: string[] = [];
  page.on("request", (request) => {
    if (isGoogleMeasurement(request.url())) {
      seen.push(request.url());
    }
  });
  return seen;
}

test.describe("Google Tag Manager stays unloaded", () => {
  test("does not request Google and does not show a consent banner", async ({
    page,
  }) => {
    const seen = await googleRequests(page);
    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    await expect(
      page.getByRole("heading", { name: "Your privacy choices" })
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Privacy preferences" })
    ).toHaveCount(0);
    expect(seen).toEqual([]);
  });

  test("makes no Google request on prohibited surfaces", async ({ page }) => {
    const seen = await googleRequests(page);
    const urls = [
      marketingUrl("/privacy"),
      marketingUrl("/terms"),
      marketingUrl("/contact"),
      staffUrl("/login"),
      staffUrl("/register"),
      staffUrl("/forgot-password"),
      staffUrl("/reset-password"),
      staffUrl("/account/billing"),
      staffUrl("/operator"),
      tenantUrl(DEMO_TENANT_SLUG, "/extraction"),
      tenantUrl(DEMO_TENANT_SLUG, "/extraction/print"),
      tenantUrl("demo", "/"),
    ];
    for (const url of urls) {
      const response = await page.goto(url, { waitUntil: "domcontentloaded" });
      expect(response, url).not.toBeNull();
    }
    expect(seen).toEqual([]);
  });
});

test.describe("marketing document isolation", () => {
  test("keeps commercial pages in one document and reloads into privacy", async ({
    page,
  }) => {
    const hits: string[] = [];
    await page.route("https://www.google-analytics.com/**", async (route) => {
      hits.push(route.request().url());
      await route.fulfill({ status: 204, body: "" });
    });

    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    await page.locator("html").waitFor({ state: "attached" });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.dataset.marketingIsolation ?? ""
        )
      )
      .toBe("ready");
    await page.evaluate(() => {
      window.__riverDocument = "home";
      window.setInterval(() => {
        void fetch("https://www.google-analytics.com/g/collect?v=2&tid=TEST");
      }, 40);
    });
    await expect.poll(() => hits.length).toBeGreaterThan(0);

    await page
      .locator("header")
      .getByRole("link", { name: "About", exact: true })
      .click();
    await page.waitForURL(/\/about$/);
    expect(await page.evaluate(() => window.__riverDocument)).toBe("home");

    const duringCommercial = hits.length;
    await page.waitForTimeout(120);
    expect(hits.length).toBeGreaterThan(duringCommercial);

    await page
      .locator("footer")
      .getByRole("link", { name: "Privacy", exact: true })
      .click();
    await page.waitForURL(/\/privacy$/);
    await page.waitForLoadState("load");
    expect(await page.evaluate(() => window.__riverDocument ?? "")).toBe("");
    const settled = hits.length;
    await page.waitForTimeout(250);
    expect(hits.length).toBe(settled);

    await page.goBack();
    await page.waitForURL(/\/about$/);
    await page.goForward();
    await page.waitForURL(/\/privacy$/);
    await page.waitForLoadState("load");
    const afterHistory = hits.length;
    await page.waitForTimeout(250);
    expect(hits.length).toBe(afterHistory);
  });

  test("a history write from a commercial page to terms loads a new document", async ({
    page,
  }) => {
    await page.goto(marketingUrl("/pricing"), { waitUntil: "load" });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.dataset.marketingIsolation ?? ""
        )
      )
      .toBe("ready");
    await page.evaluate(() => {
      document.documentElement.dataset.doc = "pricing";
      window.history.pushState({}, "", "/terms");
    });
    await page.waitForURL(/\/terms$/);
    await page.waitForLoadState("load");
    expect(
      await page.evaluate(() => document.documentElement.dataset.doc ?? "")
    ).toBe("");
  });

  test("moving to sign-in does not keep a mock collector running", async ({
    page,
  }) => {
    const hits: string[] = [];
    await page.route("https://www.google-analytics.com/**", async (route) => {
      hits.push(route.request().url());
      await route.fulfill({ status: 204, body: "" });
    });
    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.dataset.marketingIsolation ?? ""
        )
      )
      .toBe("ready");
    await page.evaluate(() => {
      window.setInterval(() => {
        void fetch("https://www.google-analytics.com/g/collect?v=2&tid=TEST");
      }, 40);
    });
    await expect.poll(() => hits.length).toBeGreaterThan(0);
    await page
      .locator("header")
      .getByRole("link", { name: "Sign in", exact: true })
      .click();
    await page.waitForURL(/\/login$/);
    await page.waitForLoadState("load");
    const settled = hits.length;
    await page.waitForTimeout(250);
    expect(hits.length).toBe(settled);
    expect(page.url()).toContain("app.localhost");
  });
});
