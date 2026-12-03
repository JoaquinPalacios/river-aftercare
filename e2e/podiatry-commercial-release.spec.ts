import { createHash, randomBytes, scryptSync } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import {
  PRIVACY_ACKNOWLEDGEMENT_VERSION,
  TERMS_ACCEPTANCE_VERSION,
} from "@/lib/legal/status";

import { expectNoHorizontalOverflow } from "./helpers/layout";
import { marketingUrl, staffUrl, tenantUrl } from "./helpers/origins";
import { e2ePrisma } from "./helpers/prisma";

const ARTIFACTS = "/opt/cursor/artifacts/podiatry-activation";
const WIDTHS = [1440, 1024, 768, 390, 320] as const;
const FICTIONAL =
  "This is a fictional practice page used to check publishing. It is not a clinical instruction.";

test.beforeAll(() => {
  mkdirSync(ARTIFACTS, { recursive: true });
});

test("podiatry is public and the eight-specialty layout holds", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const response = await page.goto(marketingUrl("/podiatry"), {
    waitUntil: "load",
  });
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveText(
    "Home-care guidance that stays available between appointments."
  );
  await expect(page).toHaveTitle(
    "Podiatry Patient Aftercare Software | River Aftercare"
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    marketingUrl("/podiatry")
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /\/marketing\/og\/podiatry\.png$/
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Digital aftercare for podiatry practices. Share clinic-branded post-treatment and home-care guidance patients can revisit between appointments."
  );
  const pathway = page.getByRole("complementary", {
    name: "How patients receive podiatry guidance",
  });
  await expect(pathway.getByText("Clinic approved")).toBeVisible();
  await expect(
    pathway.getByText("Guidance your podiatry practice publishes")
  ).toBeVisible();
  await expect(pathway.getByText("01")).toBeVisible();
  await expect(pathway.getByText("04")).toBeVisible();
  await expect(
    page.getByText("Your expertise. Your aftercare instructions.").first()
  ).toBeVisible();
  await expect(
    page
      .getByText("Ready-made podiatry templates are not currently available.")
      .first()
  ).toBeVisible();
  await expect(page.getByText(/coming soon|will be available/i)).toHaveCount(0);
  await expect(page.locator('img[src*="iphone-frame"]')).toHaveCount(0);

  await page.getByRole("link", { name: "See how it works" }).first().click();
  await expect(page).toHaveURL(/\/podiatry#workflow$/);
  await page.getByRole("link", { name: "View plans" }).first().click();
  await expect(page).toHaveURL(marketingUrl("/pricing"));

  const ophthalmology = await page.goto(marketingUrl("/ophthalmology"), {
    waitUntil: "domcontentloaded",
  });
  expect(ophthalmology?.status()).toBe(200);
  const preview = await page.goto(marketingUrl("/specialty-preview"), {
    waitUntil: "domcontentloaded",
  });
  expect(preview?.status()).toBe(404);

  const sitemap = await page.goto(marketingUrl("/sitemap.xml"));
  const sitemapBody = (await sitemap?.text()) ?? "";
  expect(sitemapBody).toContain("/podiatry");
  expect(sitemapBody.split("/podiatry").length - 1).toBe(1);
  expect(sitemapBody).toContain("/ophthalmology");
  const llms = await page.goto(marketingUrl("/llms.txt"));
  const llmsBody = (await llms?.text()) ?? "";
  expect(llmsBody).toContain("/podiatry");
  expect(llmsBody).toContain("/ophthalmology");

  for (const scheme of ["light", "dark"] as const) {
    await showScheme(page, scheme);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(marketingUrl("/podiatry"), { waitUntil: "load" });
    await showScheme(page, scheme);
    await page.locator("[data-mk-vertical-hero]").screenshot({
      path: `${ARTIFACTS}/hero-1440-${scheme}.png`,
    });
    await page.goto(marketingUrl("/physiotherapy"), { waitUntil: "load" });
    await showScheme(page, scheme);
    await page.locator("[data-mk-vertical-hero]").screenshot({
      path: `${ARTIFACTS}/physio-hero-1440-${scheme}.png`,
    });

    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    await showScheme(page, scheme);
    const header = page.getByRole("navigation", { name: "Marketing" });
    await header.getByRole("button", { name: "For clinics" }).focus();
    await header.getByRole("button", { name: "For clinics" }).click();
    const panel = header.locator("[data-layout]");
    await expect(panel).toHaveAttribute("data-layout", "columns");
    await expect(panel.getByRole("link", { name: "Podiatry" })).toBeVisible();
    await expect(
      panel.getByRole("link", { name: "Oral surgery" })
    ).toBeVisible();
    await expect(
      panel.getByRole("link", { name: "Dermatology" })
    ).toBeVisible();
    await expect(
      panel.getByRole("link", { name: "Ophthalmology" })
    ).toBeVisible();
    await page.keyboard.press("Tab");
    await panel.screenshot({
      path: `${ARTIFACTS}/nav-desktop-1440-${scheme}.png`,
    });
    await page.keyboard.press("Escape");
    await expect(header.getByRole("link", { name: "Podiatry" })).toHaveCount(0);

    const allied = page.locator(
      'section[aria-labelledby="clinic-group-ALLIED_HEALTH"]'
    );
    await expect(allied.getByRole("link", { name: /Podiatry/ })).toBeVisible();
    await expect(
      allied.getByRole("link", { name: /Physiotherapy/ })
    ).toBeVisible();
    await expect(
      allied.getByRole("link", { name: /Chiropractic/ })
    ).toBeVisible();
    await page.locator("#clinic-types").screenshot({
      path: `${ARTIFACTS}/homepage-groups-1440-${scheme}.png`,
    });
    await page.locator("footer").screenshot({
      path: `${ARTIFACTS}/footer-1440-${scheme}.png`,
    });
    await expect(
      page.getByRole("list", { name: "For clinics" })
    ).toHaveAttribute("data-dense", "true");
    await expect(
      page.getByRole("contentinfo").getByRole("link", { name: "Podiatry" })
    ).toBeVisible();
    await expect(
      page.getByRole("contentinfo").getByRole("link", { name: "Ophthalmology" })
    ).toBeVisible();

    await page.goto(marketingUrl("/clinics"), { waitUntil: "load" });
    await showScheme(page, scheme);
    await page.locator("#clinic-types").screenshot({
      path: `${ARTIFACTS}/clinics-hub-1440-${scheme}.png`,
    });
    await page.goto(marketingUrl("/about"), { waitUntil: "load" });
    await showScheme(page, scheme);
    await page.getByRole("navigation", { name: "Clinic types" }).screenshot({
      path: `${ARTIFACTS}/about-specialties-1440-${scheme}.png`,
    });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await showScheme(page, "light");
  await page.goto(marketingUrl("/podiatry"), { waitUntil: "load" });
  await showScheme(page, "light");
  await page.locator("[data-mk-vertical-hero]").screenshot({
    path: `${ARTIFACTS}/hero-390-light.png`,
  });
  await page.getByRole("button", { name: "Site menu" }).click();
  await page
    .getByRole("navigation", { name: "Marketing" })
    .getByRole("button", { name: "For clinics" })
    .click();
  await page
    .getByRole("navigation", { name: "Marketing" })
    .getByRole("button", { name: "Allied health" })
    .click();
  await page.screenshot({
    path: `${ARTIFACTS}/nav-mobile-390-light.png`,
  });
  await expect(
    page
      .getByRole("navigation", { name: "Marketing" })
      .getByRole("link", { name: "Podiatry" })
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Marketing" })
    .getByRole("button", { name: "Medical & aesthetic" })
    .click();
  await expect(
    page
      .getByRole("navigation", { name: "Marketing" })
      .getByRole("link", { name: "Podiatry" })
  ).toBeHidden();
  await expect(
    page
      .getByRole("navigation", { name: "Marketing" })
      .getByRole("link", { name: "Ophthalmology" })
  ).toBeVisible();
  await page.keyboard.press("Escape");

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: width >= 768 ? 900 : 844 });
    for (const path of ["/", "/podiatry", "/clinics", "/about"]) {
      await page.goto(marketingUrl(path), { waitUntil: "load" });
      await expectNoHorizontalOverflow(page);
    }
    if (width >= 1024) {
      await page.goto(marketingUrl("/"), { waitUntil: "load" });
      const groups = [
        ["DENTAL_AND_ORAL_HEALTH", 2],
        ["ALLIED_HEALTH", 3],
        ["MEDICAL_AND_AESTHETIC", 3],
      ] as const;
      for (const [id, count] of groups) {
        const section = page.locator(
          `section[aria-labelledby="clinic-group-${id}"]`
        );
        const widths = await section
          .locator("a")
          .evaluateAll((nodes) =>
            nodes.map((node) => Math.round(node.getBoundingClientRect().width))
          );
        expect(widths).toHaveLength(count);
        const first = widths[0] ?? 0;
        for (const cardWidth of widths) {
          expect(Math.abs(cardWidth - first)).toBeLessThanOrEqual(2);
        }
      }
    }
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(staffUrl("/register?plan=essential&interval=monthly"), {
    waitUntil: "load",
  });
  await page.getByRole("checkbox", { name: "Podiatry" }).check();
  await expect(
    page.locator('[data-template-disclosure="PODIATRY"]')
  ).toContainText("Ready-made podiatry templates are not currently available.");
  await expect(
    page.locator('[data-template-disclosure="ORAL_SURGERY"]')
  ).toHaveCount(0);
  await expect(
    page.locator('[data-template-disclosure="DERMATOLOGY"]')
  ).toHaveCount(0);
  await page.screenshot({
    path: `${ARTIFACTS}/registration-podiatry-light.png`,
    fullPage: true,
  });
  await page.getByRole("checkbox", { name: "Physiotherapy" }).check();
  await expect(page.locator("[data-template-disclosure]")).toHaveCount(1);
  await page.getByRole("checkbox", { name: "Dermatology" }).check();
  await page.getByRole("checkbox", { name: "Oral surgery" }).check();
  await expect(page.locator("[data-template-disclosure]")).toHaveCount(3);
  await page.getByRole("checkbox", { name: "Podiatry" }).uncheck();
  await expect(
    page.locator('[data-template-disclosure="PODIATRY"]')
  ).toHaveCount(0);
  await expect(
    page.locator('[data-template-disclosure="DERMATOLOGY"]')
  ).toBeVisible();
  await page.getByRole("checkbox", { name: "Dental" }).check();
  await page.getByRole("checkbox", { name: "Dermatology" }).uncheck();
  await page.getByRole("checkbox", { name: "Oral surgery" }).uncheck();
  await page.getByRole("checkbox", { name: "Physiotherapy" }).uncheck();
  await expect(page.locator("[data-template-disclosure]")).toHaveCount(0);
  await expect(
    page.getByRole("checkbox", { name: "Ophthalmology" })
  ).toBeVisible();
});

test("podiatry registration reaches billing, an empty library, and a published guide", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const stamp = Date.now().toString(36);
  const email = `pod-e2e-${stamp}@example.test`;
  const slug = `pod${stamp}`.slice(0, 32);
  const publicSlug = `harbour-page-${stamp}`;
  const rawToken = randomBytes(32).toString("base64url");
  const templateSlug = `p4b3-physio-${stamp}`;
  await e2ePrisma.clinicRegistrationIntent.create({
    data: {
      email,
      ownerName: "Harbour Owner",
      passwordHash: passwordHash(),
      practiceName: "Harbour Podiatry",
      slug,
      serviceCategories: ["PODIATRY"],
      commercialPlan: "ESSENTIAL",
      billingInterval: "MONTHLY",
      termsVersion: TERMS_ACCEPTANCE_VERSION,
      privacyVersionAcknowledged: PRIVACY_ACKNOWLEDGEMENT_VERSION,
      tokenHash: createHash("sha256").update(rawToken, "utf8").digest("hex"),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${staffUrl("/verify-registration")}#token=${rawToken}`);
    await expect(page).toHaveURL(/\/account\/billing\/setup$/, {
      timeout: 20_000,
    });
    await expect(
      page.getByRole("heading", { name: "Billing setup" })
    ).toBeVisible();
    await expect(page.getByText("Essential", { exact: true })).toBeVisible();
    await expect(page.getByText("A$49 / month")).toBeVisible();
    await expect(page.getByText(/14 days of River Aftercare/)).toBeVisible();
    await expect(
      page.getByText(
        "Ready-made podiatry templates are not currently available."
      )
    ).toBeVisible();
    await expect(
      page.getByText(
        "Ready-made oral surgery templates are not currently available."
      )
    ).toHaveCount(0);
    await page.screenshot({
      path: `${ARTIFACTS}/billing-setup-podiatry.png`,
      fullPage: true,
    });

    const clinic = await e2ePrisma.clinic.findUniqueOrThrow({
      where: { slug },
      include: { sites: true },
    });
    await e2ePrisma.clinicEntitlement.update({
      where: { clinicId: clinic.id },
      data: { entitlementStatus: "ACTIVE", billingStatus: "TRIALING" },
    });

    await page.goto(staffUrl("/dashboard"), { waitUntil: "load" });
    await expect(
      page.getByRole("heading", { name: "Getting started", exact: true })
    ).toBeVisible();
    await expect(
      page.getByText(
        "Ready-made podiatry templates are not currently available."
      )
    ).toHaveCount(2);
    await expect(page.getByText("ingrown-toenail-procedure")).toHaveCount(0);
    await expect(page.getByText("orthotic-home-care")).toHaveCount(0);

    await page.goto(staffUrl("/practice"), { waitUntil: "load" });
    await page.getByLabel("Display name").fill("Harbour Podiatry");
    await page.getByRole("button", { name: "Save changes" }).first().click();
    await expect(page.getByText("Practice settings saved.")).toBeVisible();

    await page.goto(staffUrl("/guides/new"), { waitUntil: "load" });
    await expect(
      page.getByText(
        "Ready-made podiatry templates are not currently available. Create a custom guide using your practice's own approved instructions."
      )
    ).toBeVisible();
    await expect(page.getByText("ingrown-toenail-procedure")).toHaveCount(0);
    await page.screenshot({
      path: `${ARTIFACTS}/empty-library-podiatry-only.png`,
      fullPage: true,
    });
    await page.getByLabel("Guide title").fill("Harbour practice page");
    await page.getByLabel("Public slug").fill(publicSlug);
    await page.locator("#serviceCategory").selectOption("PODIATRY");
    await page.getByRole("button", { name: "Create custom guide" }).click();
    await expect(page).toHaveURL(/\/guides\/.+\/edit/);
    await page.getByLabel("Short introduction").fill(FICTIONAL);
    const introduction = page.locator(
      'article[data-section-kind="INTRODUCTION"]'
    );
    await introduction
      .getByRole("button", { name: /About this guide/ })
      .click();
    await introduction
      .getByRole("textbox", { name: "Guidance" })
      .fill(FICTIONAL);
    await page
      .getByRole("button", { name: "Save", exact: true })
      .filter({ visible: true })
      .click();
    await expect(page.locator("[data-save-state=saved]")).toBeVisible();
    await page.getByRole("link", { name: "Preview" }).first().click();
    await expect(page).toHaveURL(/\/guides\/.+\/preview/);
    await expect(
      page.getByText("Draft preview", { exact: true })
    ).toBeVisible();
    await expect(page.getByText(FICTIONAL).first()).toBeVisible();

    await page.goBack();
    await page
      .getByRole("button", { name: "Publish guide" })
      .filter({ visible: true })
      .click();
    await page
      .getByRole("dialog", { name: "Publish this guide?" })
      .getByRole("button", { name: "Publish guide" })
      .click();
    await expect(page.getByRole("button", { name: "Share" })).toBeVisible();
    await page.getByRole("button", { name: "Share" }).click();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("link", { name: "Download QR (SVG)" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.svg$/);
    const qr = readFileSync((await download.path())!, "utf8");
    expect(qr).toContain("<svg");

    await page.goto(tenantUrl(slug, `/${publicSlug}`), { waitUntil: "load" });
    await expect(page.getByText(FICTIONAL).first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Harbour Podiatry" })
    ).toBeVisible();
    await page.goto(tenantUrl(slug, `/${publicSlug}/print`), {
      waitUntil: "load",
    });
    await expect(page.getByText(FICTIONAL).first()).toBeVisible();

    const site = clinic.sites[0];
    if (!site) {
      throw new Error("missing primary site");
    }
    await e2ePrisma.clinicSiteServiceCategory.create({
      data: {
        clinicSiteId: site.id,
        clinicId: clinic.id,
        serviceCategory: "PHYSIOTHERAPY",
      },
    });
    await e2ePrisma.guideTemplate.create({
      data: {
        slug: templateSlug,
        title: "Fictional physiotherapy page",
        serviceCategory: "PHYSIOTHERAPY",
        isActive: true,
        isSample: false,
        revisions: {
          create: {
            version: 1,
            status: "PUBLISHED",
            publishedAt: new Date("2026-12-01T00:00:00.000Z"),
          },
        },
      },
    });
    await page.goto(staffUrl("/guides/new"), { waitUntil: "load" });
    await expect(page.getByText("Fictional physiotherapy page")).toBeVisible();
    await expect(
      page.getByText(
        "Ready-made podiatry templates are not currently available. Create a custom guide using your practice's own approved instructions."
      )
    ).toBeVisible();
    await expect(
      page.getByText("No published template is available for this practice.")
    ).toHaveCount(0);
    await page.screenshot({
      path: `${ARTIFACTS}/mixed-physio-podiatry-library.png`,
      fullPage: true,
    });
  } finally {
    await e2ePrisma.session.deleteMany({ where: { user: { email } } });
    await e2ePrisma.clinic.deleteMany({ where: { slug } });
    await e2ePrisma.user.deleteMany({ where: { email } });
    await e2ePrisma.clinicRegistrationIntent.deleteMany({ where: { email } });
    await e2ePrisma.guideTemplate.deleteMany({ where: { slug: templateSlug } });
  }
});

function passwordHash(): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync("registration-secret-1", salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

async function showScheme(page: Page, scheme: "light" | "dark") {
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
  await page.evaluate((mode) => {
    document.documentElement.setAttribute("data-theme-mode", mode);
    document.documentElement.setAttribute("data-mk-motion", "reduce");
    try {
      window.localStorage.setItem("aftercare-guide-marketing-theme", mode);
    } catch {
      // Theme storage is optional.
    }
  }, scheme);
}
