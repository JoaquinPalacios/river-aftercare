import { expect, test, type Page } from "@playwright/test";

import { marketingUrl, staffUrl, tenantUrl } from "./helpers/origins";
import { googleAnalyticsCookieClearLines } from "@/lib/telemetry/google-tag-manager/cookies";

/**
 * Browser proof that a cookie without a Domain attribute stays on the
 * marketing host. This does not configure or validate a GA4 property.
 *
 * Chromium does not treat `Domain=.localhost` as a parent of
 * `*.localhost`, so that name cannot show the production failure mode.
 * The Domain-attribute check uses `riveraftercare.test`, mapped to
 * loopback by Chromium's host resolver. A cookie set with
 * `Domain=riveraftercare.test` is sent to `app.`, `demo.`, and `clinic.`
 * A cookie set without a Domain attribute is not.
 */

test.use({
  launchOptions: {
    args: [
      "--host-resolver-rules=MAP riveraftercare.test 127.0.0.1, MAP app.riveraftercare.test 127.0.0.1, MAP demo.riveraftercare.test 127.0.0.1, MAP clinic.riveraftercare.test 127.0.0.1",
    ],
  },
});

/**
 * A document with no valid analytics grant expires visible `_ga` cookies
 * once, after hydration. Planting before that effect runs loses the cookie.
 * Retry until a plant is still present after the effect has had a turn.
 */
async function plantStableAnalyticsCookie(page: Page, cookie: string) {
  const token = cookie.split(";")[0] ?? cookie;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await page.evaluate((line) => {
      document.cookie = line;
    }, cookie);
    await page.waitForTimeout(100);
    if ((await page.evaluate(() => document.cookie)).includes(token)) {
      return;
    }
  }
  throw new Error(`Analytics cookie did not stay planted: ${token}`);
}

async function documentCookieHeader(page: Page, url: string, host: string) {
  const seen: string[] = [];
  await page.route("**/*", async (route) => {
    const request = route.request();
    if (
      request.resourceType() === "document" &&
      new URL(request.url()).hostname === host
    ) {
      const headers = await request.allHeaders();
      seen.push(headers.cookie ?? "");
    }
    await route.continue();
  });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  return seen;
}

test.describe("analytics cookie host scope", () => {
  test("a host-only cookie is not sent to staff, demo, or clinic hosts, and withdrawal can delete it", async ({
    context,
    page,
  }) => {
    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    await plantStableAnalyticsCookie(
      page,
      "_ga=GA1.1.hostonly; Path=/; SameSite=Lax"
    );
    expect(await page.evaluate(() => document.cookie)).toContain(
      "_ga=GA1.1.hostonly"
    );

    const hosts = [
      staffUrl("/login"),
      tenantUrl("demo", "/"),
      tenantUrl("demodental", "/extraction"),
    ];
    for (const url of hosts) {
      const host = new URL(url).hostname;
      const other = await context.newPage();
      const headers = await documentCookieHeader(other, url, host);
      expect(
        headers.some((value) => value.includes("_ga")),
        url
      ).toBe(false);
      expect(await other.evaluate(() => document.cookie)).not.toContain("_ga");
      await other.close();
    }

    const header = await page.evaluate(() => document.cookie);
    const lines = googleAnalyticsCookieClearLines(header, "localhost");
    expect(lines).toContain("_ga=; Path=/; Max-Age=0; SameSite=Lax");
    await page.evaluate((next) => {
      for (const line of next) {
        document.cookie = line;
      }
    }, lines);
    expect(await page.evaluate(() => document.cookie)).not.toContain("_ga");

    const apex = await context.newPage();
    await apex.goto("http://riveraftercare.test:4173/", {
      waitUntil: "load",
    });
    await plantStableAnalyticsCookie(
      apex,
      "_ga=GA1.1.hostonly-apex; Path=/; SameSite=Lax"
    );
    expect(await apex.evaluate(() => document.cookie)).toContain(
      "_ga=GA1.1.hostonly-apex"
    );

    for (const host of [
      "app.riveraftercare.test",
      "demo.riveraftercare.test",
      "clinic.riveraftercare.test",
    ]) {
      const other = await context.newPage();
      const headers = await documentCookieHeader(
        other,
        `http://${host}:4173/`,
        host
      );
      expect(
        headers.some((value) => value.includes("_ga")),
        host
      ).toBe(false);
      expect(await other.evaluate(() => document.cookie)).not.toContain("_ga");
      await other.close();
    }

    await apex.evaluate(() => {
      document.cookie =
        "_ga=GA1.1.domain-attribute; Path=/; Domain=riveraftercare.test; SameSite=Lax";
    });
    for (const host of [
      "app.riveraftercare.test",
      "demo.riveraftercare.test",
      "clinic.riveraftercare.test",
    ]) {
      const other = await context.newPage();
      const headers = await documentCookieHeader(
        other,
        `http://${host}:4173/`,
        host
      );
      expect(
        headers.some((value) => value.includes("_ga=GA1.1.domain-attribute")),
        host
      ).toBe(true);
      expect(await other.evaluate(() => document.cookie)).toContain(
        "_ga=GA1.1.domain-attribute"
      );
      await other.close();
    }
  });
});
