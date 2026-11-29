import { expect, test, type Page } from "@playwright/test";

import { marketingUrl } from "./helpers/origins";

async function cardMetrics(page: Page) {
  return page.locator("[data-plan-card]").evaluateAll((cards) =>
    cards.map((card) => {
      const box = card.getBoundingClientRect();
      const link = card.querySelector(
        "a[data-plan-selection], a[href='/contact']"
      );
      const linkBox = link?.getBoundingClientRect();
      const badge = card.querySelector("p");
      const badgeBox = badge?.getBoundingClientRect();
      return {
        id: card.getAttribute("data-plan-card"),
        height: Math.round(box.height),
        width: Math.round(box.width),
        ctaOffset: linkBox ? Math.round(linkBox.top - box.top) : null,
        badgeOffset: badgeBox ? Math.round(badgeBox.top - box.top) : null,
      };
    })
  );
}

async function armShiftCounter(page: Page) {
  await page.evaluate(() => {
    const target = window as Window & { __pricingShift?: number };
    target.__pricingShift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & { value?: number };
        target.__pricingShift =
          (target.__pricingShift ?? 0) + (shift.value ?? 0);
      }
    }).observe({ type: "layout-shift" });
    target.__pricingShift = 0;
  });
}

test.describe("pricing motion", () => {
  test("switches billing without moving cards, links, or announcing on load", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") {
        consoleErrors.push(message.text());
      }
    });
    page.on("pageerror", (error) => {
      consoleErrors.push(error.message);
    });

    await page.goto(marketingUrl("/pricing"), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() =>
      document.querySelector("[data-motion='ready']")
    );
    const running = await page.evaluate(() => {
      const nodes = [
        document.querySelector("[data-pricing-indicator]"),
        ...document.querySelectorAll("[data-active]"),
      ].filter((node): node is Element => node !== null);
      return nodes
        .flatMap((node) => node.getAnimations())
        .filter((animation) => animation.playState === "running").length;
    });
    expect(running).toBe(0);

    const status = page.locator("#pricing-billing-status");
    await expect(status).toHaveText("");
    await expect(page.getByRole("radio", { name: "Monthly" })).toBeChecked();
    await expect(
      page.locator('[data-plan-card="essential"] a[data-plan-selection]')
    ).toHaveAttribute("href", /plan=essential&interval=monthly/);
    await expect(page.locator('[data-plan-card="group"] a')).toHaveAttribute(
      "href",
      "/contact"
    );

    const before = await cardMetrics(page);
    await armShiftCounter(page);
    await page.getByRole("radio", { name: "Annual" }).check();
    await expect(
      page.locator('[data-plan-card="essential"] a[data-plan-selection]')
    ).toHaveAttribute("href", /plan=essential&interval=yearly/);
    await expect(
      page.locator('[data-plan-card="practice"] a[data-plan-selection]')
    ).toHaveAttribute("href", /plan=practice&interval=yearly/);
    await expect(page.locator('[data-plan-card="group"] a')).toHaveAttribute(
      "href",
      "/contact"
    );
    await expect(page.getByText("A$490", { exact: true })).toBeVisible();
    await expect(page.getByText("A$1,190", { exact: true })).toBeVisible();
    await expect(page.getByText("A$49", { exact: true })).toBeHidden();
    await expect(
      page.getByText("2 months free", { exact: true }).first()
    ).toBeVisible();
    await expect(status).toHaveText(
      "Annual billing. Essential A$490 per year. Practice A$1,190 per year. Annual plans include 2 months free."
    );

    const afterAnnual = await cardMetrics(page);
    expect(afterAnnual).toEqual(before);

    await page.getByRole("radio", { name: "Monthly" }).check();
    await expect(
      page.locator('[data-plan-card="essential"] a[data-plan-selection]')
    ).toHaveAttribute("href", /interval=monthly/);
    await expect(page.getByText("A$49", { exact: true })).toBeVisible();
    await expect(page.getByText("A$490", { exact: true })).toBeHidden();
    await expect(
      page.getByText("2 months free", { exact: true }).first()
    ).toBeHidden();
    await expect(status).toHaveText(
      "Monthly billing. Essential A$49 per month. Practice A$119 per month."
    );
    expect(await cardMetrics(page)).toEqual(before);

    const annual = page.getByRole("radio", { name: "Annual" });
    const monthly = page.getByRole("radio", { name: "Monthly" });
    for (let step = 0; step < 6; step += 1) {
      await (step % 2 === 0 ? annual : monthly).check();
    }
    await expect(
      page.locator('[data-plan-card="practice"] a[data-plan-selection]')
    ).toHaveAttribute("href", /interval=monthly/);
    await expect(page.getByText("A$119", { exact: true })).toBeVisible();
    await expect(page.getByText("A$1,190", { exact: true })).toBeHidden();
    expect(await cardMetrics(page)).toEqual(before);

    const shift = await page.evaluate(
      () => (window as Window & { __pricingShift?: number }).__pricingShift ?? 0
    );
    expect(shift).toBeLessThan(0.01);
    expect(consoleErrors.filter((error) => /hydration/i.test(error))).toEqual(
      []
    );
  });

  test("moves the billing interval from the keyboard and keeps focus visible", async ({
    page,
  }) => {
    await page.goto(marketingUrl("/pricing"), { waitUntil: "load" });
    await page.getByRole("radio", { name: "Monthly" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "Annual" })).toBeChecked();
    await expect(
      page.locator('[data-plan-card="essential"] a[data-plan-selection]')
    ).toHaveAttribute("href", /interval=yearly/);
    const outline = await page
      .locator('[class*="planIntervalOption"]')
      .filter({ has: page.getByRole("radio", { name: "Annual" }) })
      .evaluate((element) => getComputedStyle(element).outlineStyle);
    expect(outline).not.toBe("none");
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("radio", { name: "Monthly" })).toBeChecked();
  });

  test("reduced motion keeps the selection and drops translation", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(marketingUrl("/pricing"), { waitUntil: "load" });
    await page.waitForFunction(() =>
      document.querySelector("[data-motion='ready']")
    );
    const resting = await page
      .locator("[data-pricing-indicator]")
      .evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          shift: style.getPropertyValue("--plan-motion-shift").trim(),
          duration: style.transitionDuration,
          transform: style.transform,
        };
      });
    expect(resting.shift).toBe("0px");
    expect(resting.duration).toBe("0s");

    await page.getByRole("radio", { name: "Annual" }).check();
    await expect(page.getByText("A$490", { exact: true })).toBeVisible();
    await expect(
      page.getByText("2 months free", { exact: true }).first()
    ).toBeVisible();
    const moved = await page
      .locator("[data-pricing-indicator]")
      .evaluate((element) => getComputedStyle(element).transform);
    expect(moved).not.toBe(resting.transform);
    await expect(page.locator("#pricing-billing-status")).toHaveText(
      /Annual billing/
    );
  });

  test("fine pointer hover lifts a card without recommending it", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(marketingUrl("/pricing"), { waitUntil: "load" });
    const supportsHover = await page.evaluate(
      () => window.matchMedia("(hover: hover) and (pointer: fine)").matches
    );
    expect(supportsHover).toBe(true);

    const essential = page.locator('[data-plan-card="essential"]');
    const practice = page.locator('[data-plan-card="practice"]');
    const before = await essential.evaluate((element) => {
      const style = getComputedStyle(element);
      return { transform: style.transform, border: style.borderTopColor };
    });
    const practiceBorder = await practice.evaluate(
      (element) => getComputedStyle(element).borderTopColor
    );
    await essential.hover();
    await expect
      .poll(() =>
        essential.evaluate((element) => getComputedStyle(element).transform)
      )
      .not.toBe(before.transform);
    const hovered = await essential.evaluate((element) => {
      const style = getComputedStyle(element);
      return { transform: style.transform, border: style.borderTopColor };
    });
    expect(hovered.border).not.toBe(practiceBorder);
    await essential.evaluate((element) => {
      element.dispatchEvent(new MouseEvent("mouseout", { bubbles: true }));
    });
  });

  test("touch input does not enable the card lift", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });
    const page = await context.newPage();
    await page.goto(marketingUrl("/pricing"), { waitUntil: "load" });
    const supportsHover = await page.evaluate(
      () => window.matchMedia("(hover: hover) and (pointer: fine)").matches
    );
    expect(supportsHover).toBe(false);
    const essential = page.locator('[data-plan-card="essential"]');
    const before = await essential.evaluate(
      (element) => getComputedStyle(element).transform
    );
    await essential.hover();
    const after = await essential.evaluate(
      (element) => getComputedStyle(element).transform
    );
    expect(after).toBe(before);
    await context.close();
  });
});
