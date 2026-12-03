import { expect, test, type Locator, type Page } from "@playwright/test";

import { marketingUrl } from "./helpers/origins";

const SPECIALTIES = [
  "Dental",
  "Oral surgery",
  "Physiotherapy",
  "Chiropractic",
  "Podiatry",
  "Cosmetic & aesthetic",
  "Dermatology",
  "Ophthalmology",
] as const;

async function showScheme(page: Page, scheme: "light" | "dark") {
  await page.emulateMedia({ colorScheme: scheme });
  await page.evaluate((mode) => {
    document.documentElement.setAttribute("data-theme-mode", mode);
    try {
      window.localStorage.setItem("aftercare-guide-marketing-theme", mode);
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  }, scheme);
}

function panel(page: Page): Locator {
  return page.locator("[class*='navMenuPanel']");
}

function marketingNav(page: Page): Locator {
  return page.getByRole("navigation", { name: "Marketing" });
}

async function openMobileMenu(page: Page) {
  await page.getByRole("button", { name: "Site menu" }).click();
  await expect(panel(page)).toBeVisible();
}

function clinicsTrigger(page: Page): Locator {
  return marketingNav(page).getByRole("button", { name: "For clinics" });
}

async function scrollPanelBy(page: Page, deltaY: number) {
  const menu = panel(page);
  const box = await menu.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(
    box!.x + box!.width / 2,
    box!.y + Math.min(80, box!.height / 2)
  );
  await page.mouse.wheel(0, deltaY);
}

async function wheelUntilInside(page: Page, target: Locator) {
  const menu = panel(page);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const inside = await target.evaluate((element, panelSelector) => {
      const scroller = document.querySelector(panelSelector);
      if (
        !(element instanceof HTMLElement) ||
        !(scroller instanceof HTMLElement)
      ) {
        return false;
      }
      const box = element.getBoundingClientRect();
      const frame = scroller.getBoundingClientRect();
      return box.top >= frame.top + 1 && box.bottom <= frame.bottom - 1;
    }, "[class*='navMenuPanel']");
    if (inside) {
      return;
    }
    const before = await menu.evaluate((element) => element.scrollTop);
    await scrollPanelBy(page, 180);
    const after = await menu.evaluate((element) => element.scrollTop);
    if (after <= before + 1) {
      break;
    }
  }
  await expect(target).toBeVisible();
}

test.describe("mobile navigation accordion", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  test("opens collapsed, expands every specialty, and keeps account actions reachable", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    await showScheme(page, "light");
    await openMobileMenu(page);

    const trigger = await clinicsTrigger(page);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toHaveAttribute("aria-controls", /.+/);
    const controls = await trigger.getAttribute("aria-controls");
    await expect(page.locator(`[id="${controls}"]`)).toHaveAttribute(
      "data-open",
      "false"
    );

    const nav = marketingNav(page);
    for (const name of SPECIALTIES) {
      await expect(nav.getByRole("link", { name, exact: true })).toBeHidden();
    }
    await expect(nav.getByRole("link", { name: "About" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Pricing" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Contact" })).toBeVisible();
    const started = nav.getByRole("link", { name: "Get started" });
    await expect(started).toBeVisible();
    await expect(started).toHaveAttribute("href", "/pricing");
    await expect(
      nav.getByRole("link", { name: "Sign in", exact: true })
    ).toBeVisible();
    await expect(nav.getByRole("radiogroup", { name: "Theme" })).toBeVisible();

    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(`[id="${controls}"]`)).toHaveAttribute(
      "data-open",
      "true"
    );
    await expect(nav.getByRole("link", { name: "Overview" })).toHaveAttribute(
      "href",
      "/clinics"
    );
    const menu = panel(page);
    await expect(menu.getByText("Dental & oral health")).toBeVisible();
    await expect(menu.getByText("Allied health")).toBeVisible();
    await expect(menu.getByText("Medical & aesthetic")).toBeVisible();
    for (const name of SPECIALTIES) {
      const link = nav.getByRole("link", { name, exact: true });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", /.+/);
    }
    await expect(nav.getByRole("link", { name: "Pricing" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Contact" })).toBeVisible();

    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(
      nav.getByRole("link", { name: "Dental", exact: true })
    ).toBeHidden();
    await expect(nav.getByRole("link", { name: "Pricing" })).toBeVisible();
  });

  test("marks the current specialty on the collapsed trigger and on the expanded row", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(marketingUrl("/physiotherapy"), { waitUntil: "load" });
    await openMobileMenu(page);
    const trigger = await clinicsTrigger(page);
    await expect(trigger).toHaveAttribute("data-section-current", "true");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(
      marketingNav(page).getByRole("link", {
        name: "Physiotherapy",
        exact: true,
      })
    ).toBeHidden();

    await trigger.click();
    const physio = marketingNav(page).getByRole("link", {
      name: "Physiotherapy",
      exact: true,
    });
    await expect(physio).toHaveAttribute("aria-current", "page");
    await expect(physio).toHaveAttribute("data-vertical", "physiotherapy");
    await expect(
      marketingNav(page).getByRole("link", { name: "Dental", exact: true })
    ).not.toHaveAttribute("aria-current", "page");
  });

  test("scrolls one surface at a short height and reaches the theme control", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    await showScheme(page, "light");
    await openMobileMenu(page);
    const menu = panel(page);
    const frame = await menu.boundingBox();
    expect(frame).not.toBeNull();
    expect(frame!.y + frame!.height).toBeLessThanOrEqual(568 + 1);

    const pricing = marketingNav(page).getByRole("link", { name: "Pricing" });
    const contact = marketingNav(page).getByRole("link", { name: "Contact" });
    await expect(pricing).toBeVisible();
    await expect(contact).toBeVisible();
    const pricingHit = await pricing.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const hit = document.elementFromPoint(
        box.left + box.width / 2,
        box.top + box.height / 2
      );
      return element.contains(hit);
    });
    expect(pricingHit).toBe(true);

    await (await clinicsTrigger(page)).click();
    const metrics = await menu.evaluate((element) => {
      const scrollers = [
        element,
        ...element.querySelectorAll<HTMLElement>("*"),
      ].filter((node) => {
        const overflowY = getComputedStyle(node).overflowY;
        return (
          (overflowY === "auto" || overflowY === "scroll") &&
          node.scrollHeight > node.clientHeight + 1
        );
      });
      return {
        scrollers: scrollers.length,
        panelScrolls: scrollers[0] === element,
        before: element.scrollTop,
        overflow: element.scrollHeight - element.clientHeight,
      };
    });
    expect(metrics.overflow).toBeGreaterThan(24);
    expect(metrics.scrollers).toBe(1);
    expect(metrics.panelScrolls).toBe(true);

    await scrollPanelBy(page, 280);
    await expect
      .poll(() => menu.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(24);

    const theme = page.getByRole("radio", { name: "Dark" });
    await wheelUntilInside(page, theme);
    const themeHit = await theme.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const hit = document.elementFromPoint(
        box.left + box.width / 2,
        box.top + box.height / 2
      );
      return element === hit;
    });
    expect(themeHit).toBe(true);
    await theme.click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-theme-mode",
      "dark"
    );

    const scrolled = await menu.evaluate((element) => element.scrollTop);
    await (await clinicsTrigger(page)).click();
    await expect
      .poll(() => menu.evaluate((element) => element.scrollTop))
      .toBeLessThanOrEqual(scrolled);
    await expect(contact).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Site menu" })).toBeFocused();
    await openMobileMenu(page);
    await expect(await clinicsTrigger(page)).toHaveAttribute(
      "aria-expanded",
      "false"
    );
    await expect
      .poll(() => menu.evaluate((element) => element.scrollTop))
      .toBe(0);
  });

  test("keeps collapsed specialty links out of the tab order and scrolls focused links into view", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    await page.getByRole("button", { name: "Site menu" }).focus();
    await page.keyboard.press("Enter");
    await expect(await clinicsTrigger(page)).toBeFocused();

    const collapsed = [];
    for (let step = 0; step < 8; step += 1) {
      collapsed.push(
        await page.evaluate(
          () => document.activeElement?.textContent?.trim() ?? ""
        )
      );
      await page.keyboard.press("Tab");
    }
    const collapsedNames = collapsed.join(" ");
    expect(collapsedNames).toContain("For clinics");
    expect(collapsedNames).toContain("Pricing");
    expect(collapsedNames).toContain("Contact");
    expect(collapsedNames).not.toContain("Dental");
    expect(collapsedNames).not.toContain("Ophthalmology");

    await (await clinicsTrigger(page)).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(
      marketingNav(page).getByRole("link", { name: "Overview" })
    ).toBeFocused();

    for (let step = 0; step < 12; step += 1) {
      const name = await page.evaluate(
        () => document.activeElement?.textContent?.trim() ?? ""
      );
      if (name === "Ophthalmology") {
        break;
      }
      await page.keyboard.press("Tab");
    }
    const ophthalmology = marketingNav(page).getByRole("link", {
      name: "Ophthalmology",
      exact: true,
    });
    await expect(ophthalmology).toBeFocused();
    const placed = await ophthalmology.evaluate((element) => {
      const scroller = element.closest("[class*='navMenuPanel']");
      if (!(scroller instanceof HTMLElement)) {
        return false;
      }
      const box = element.getBoundingClientRect();
      const frame = scroller.getBoundingClientRect();
      return box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1;
    });
    expect(placed).toBe(true);
  });

  test("dismisses on escape and outside click and restores the page scroll", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    await page.evaluate(() => window.scrollTo(0, 640));
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(400);
    await openMobileMenu(page);
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.body).position))
      .toBe("fixed");
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Site menu" })
    ).toHaveAttribute("aria-expanded", "false");
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(before - 2);

    await openMobileMenu(page);
    await (await clinicsTrigger(page)).click();
    await page.mouse.click(220, 22);
    await expect(
      page.getByRole("button", { name: "Site menu" })
    ).toHaveAttribute("aria-expanded", "false");
    await openMobileMenu(page);
    await expect(await clinicsTrigger(page)).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });

  test("uses no accordion motion when reduced motion is requested", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    await openMobileMenu(page);
    const duration = await page
      .locator("[data-open]")
      .evaluate((element) => getComputedStyle(element).transitionDuration);
    const chevron = await page
      .locator("[class*='navMenuChevron']")
      .evaluate((element) => getComputedStyle(element).transitionDuration);
    expect(duration).toBe("0s");
    expect(chevron).toBe("0s");
  });

  test("animates the accordion when motion is allowed", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-mk-motion", "enhance");
    });
    await openMobileMenu(page);
    const duration = await page.locator("[data-open]").evaluate((element) => {
      const value = getComputedStyle(element).transitionDuration;
      const seconds = value.endsWith("ms")
        ? Number.parseFloat(value) / 1000
        : Number.parseFloat(value);
      return seconds;
    });
    expect(duration).toBeGreaterThanOrEqual(0.18);
    expect(duration).toBeLessThanOrEqual(0.22);
  });

  test("keeps the desktop three-column menu and drops the mobile lock on resize", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    const header = marketingNav(page);
    await expect(page.getByRole("button", { name: "Site menu" })).toBeHidden();
    await header.getByRole("button", { name: "For clinics" }).click();
    const desktop = page.locator("[class*='navClinicsPanel']");
    await expect(desktop).toBeVisible();
    await expect(desktop).toHaveAttribute("data-layout", "columns");
    const columns = await desktop
      .locator("[class*='navClinicsGroups']")
      .evaluate(
        (element) =>
          getComputedStyle(element).gridTemplateColumns.split(" ").length
      );
    expect(columns).toBe(3);
    const height = await desktop.evaluate(
      (element) => element.getBoundingClientRect().height
    );
    expect(height).toBeLessThan(360);
    await expect(
      header.getByRole("link", { name: "Ophthalmology" })
    ).toBeVisible();
    await page.keyboard.press("Escape");

    await page.setViewportSize({ width: 390, height: 844 });
    await openMobileMenu(page);
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.body).position))
      .toBe("fixed");
    await page.setViewportSize({ width: 1024, height: 800 });
    await expect(page.getByRole("button", { name: "Site menu" })).toBeHidden();
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.body).position))
      .not.toBe("fixed");
    await header.getByRole("button", { name: "For clinics" }).click();
    await expect(desktop).toHaveAttribute("data-layout", "columns");
  });
});
