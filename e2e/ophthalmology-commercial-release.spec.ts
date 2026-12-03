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

const ARTIFACTS = "/opt/cursor/artifacts/ophthalmology-activation";
const WIDTHS = [1440, 1024, 768, 390, 320] as const;
const PUBLIC_SPECIALTIES = [
  "/dental",
  "/oral-surgery",
  "/physiotherapy",
  "/chiropractic",
  "/podiatry",
  "/cosmetic-clinics",
  "/dermatology",
  "/ophthalmology",
] as const;
const FICTIONAL =
  "This is a fictional practice page used to check publishing. It is not a clinical instruction.";

test.beforeAll(() => {
  mkdirSync(ARTIFACTS, { recursive: true });
});

test("ophthalmology is public and the eight-specialty layout holds", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const response = await page.goto(marketingUrl("/ophthalmology"), {
    waitUntil: "load",
  });
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveText(
    "Recovery guidance patients and carers can reopen."
  );
  await expect(page).toHaveTitle(
    "Ophthalmology Patient Aftercare Software | River Aftercare"
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    marketingUrl("/ophthalmology")
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /\/marketing\/og\/ophthalmology\.png$/
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Digital aftercare for ophthalmology practices. Share clinician-approved recovery guidance patients and carers can reopen by link or QR code."
  );
  const pathway = page.getByRole("complementary", {
    name: "How patients receive ophthalmology instructions",
  });
  await expect(pathway.getByText("Clinician approved")).toBeVisible();
  await expect(
    pathway.getByText("Recovery guidance your practice publishes")
  ).toBeVisible();
  await expect(pathway.getByText("01")).toBeVisible();
  await expect(pathway.getByText("04")).toBeVisible();
  await expect(
    page.getByText("Your expertise. Your aftercare instructions.").first()
  ).toBeVisible();
  await expect(
    page
      .getByText(
        "Ready-made ophthalmology templates are not currently available."
      )
      .first()
  ).toBeVisible();
  await expect(page.getByText(/coming soon|will be available/i)).toHaveCount(0);
  await expect(page.locator('img[src*="iphone-frame"]')).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Request a demo" })).toHaveCount(
    0
  );

  await page.getByRole("link", { name: "See how it works" }).first().click();
  await expect(page).toHaveURL(/\/ophthalmology#workflow$/);
  await page.getByRole("link", { name: "View plans" }).first().click();
  await expect(page).toHaveURL(marketingUrl("/pricing"));

  for (const path of PUBLIC_SPECIALTIES) {
    const specialty = await page.goto(marketingUrl(path), {
      waitUntil: "domcontentloaded",
    });
    expect(specialty?.status(), path).toBe(200);
  }
  const preview = await page.goto(marketingUrl("/specialty-preview"), {
    waitUntil: "domcontentloaded",
  });
  expect(preview?.status()).toBe(404);

  const sitemap = await page.goto(marketingUrl("/sitemap.xml"));
  const sitemapBody = (await sitemap?.text()) ?? "";
  for (const path of PUBLIC_SPECIALTIES) {
    expect(sitemapBody.split(path).length - 1, path).toBe(1);
  }
  const llms = await page.goto(marketingUrl("/llms.txt"));
  const llmsBody = (await llms?.text()) ?? "";
  for (const path of PUBLIC_SPECIALTIES) {
    expect(llmsBody, path).toContain(path);
  }
  expect(llmsBody).not.toContain("/operator");

  for (const scheme of ["light", "dark"] as const) {
    await showScheme(page, scheme);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(marketingUrl("/ophthalmology"), { waitUntil: "load" });
    await showScheme(page, scheme);
    await page.locator("[data-mk-vertical-hero]").screenshot({
      path: `${ARTIFACTS}/hero-1440-${scheme}.png`,
    });
    await page.goto(marketingUrl("/dermatology"), { waitUntil: "load" });
    await showScheme(page, scheme);
    await page.locator("[data-mk-vertical-hero]").screenshot({
      path: `${ARTIFACTS}/dermatology-hero-1440-${scheme}.png`,
    });

    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    await showScheme(page, scheme);
    const header = page.getByRole("navigation", { name: "Marketing" });
    await header.getByRole("button", { name: "For clinics" }).focus();
    await header.getByRole("button", { name: "For clinics" }).click();
    const panel = header.locator("[data-layout]");
    await expect(panel).toHaveAttribute("data-layout", "columns");
    for (const name of [
      "Dental",
      "Oral surgery",
      "Physiotherapy",
      "Chiropractic",
      "Podiatry",
      "Cosmetic & aesthetic",
      "Dermatology",
      "Ophthalmology",
    ]) {
      await expect(panel.getByRole("link", { name })).toBeVisible();
    }
    await page.keyboard.press("Tab");
    await panel.screenshot({
      path: `${ARTIFACTS}/nav-desktop-1440-${scheme}.png`,
    });
    await page.keyboard.press("Escape");
    await expect(
      header.getByRole("link", { name: "Ophthalmology" })
    ).toHaveCount(0);

    const medical = page.locator(
      'section[aria-labelledby="clinic-group-MEDICAL_AND_AESTHETIC"]'
    );
    await expect(
      medical.getByRole("link", { name: /Ophthalmology/ })
    ).toBeVisible();
    await expect(
      medical.getByRole("link", { name: /Dermatology/ })
    ).toBeVisible();
    await expect(medical.getByRole("link", { name: /Cosmetic/ })).toBeVisible();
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
  await page.goto(marketingUrl("/ophthalmology"), { waitUntil: "load" });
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
    .getByRole("button", { name: "Medical & aesthetic" })
    .click();
  await page.screenshot({
    path: `${ARTIFACTS}/nav-mobile-390-light.png`,
  });
  await expect(
    page
      .getByRole("navigation", { name: "Marketing" })
      .getByRole("link", { name: "Ophthalmology" })
  ).toBeVisible();
  await page.keyboard.press("Escape");

  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(marketingUrl("/"), { waitUntil: "load" });
  await page.getByRole("button", { name: "Site menu" }).click();
  await page
    .getByRole("navigation", { name: "Marketing" })
    .getByRole("button", { name: "For clinics" })
    .click();
  await page
    .getByRole("navigation", { name: "Marketing" })
    .getByRole("button", { name: "Medical & aesthetic" })
    .click();
  await expect(
    page
      .getByRole("navigation", { name: "Marketing" })
      .getByRole("link", { name: "Ophthalmology" })
  ).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.screenshot({
    path: `${ARTIFACTS}/nav-mobile-320-light.png`,
  });
  await page.keyboard.press("Escape");

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: width >= 768 ? 900 : 844 });
    for (const path of ["/", "/ophthalmology", "/clinics", "/about"]) {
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
        expect(widths, id).toHaveLength(count);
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
  for (const name of [
    "Dental",
    "Oral surgery",
    "Physiotherapy",
    "Chiropractic",
    "Podiatry",
    "Cosmetic & Aesthetic",
    "Dermatology",
    "Ophthalmology",
  ]) {
    await expect(page.getByRole("checkbox", { name })).toBeVisible();
  }
  for (const name of [
    "Dental",
    "Oral surgery",
    "Physiotherapy",
    "Chiropractic",
    "Podiatry",
    "Cosmetic & Aesthetic",
    "Dermatology",
    "Ophthalmology",
  ]) {
    await page.getByRole("checkbox", { name }).check();
  }
  await expectNoHorizontalOverflow(page);
  await page.screenshot({
    path: `${ARTIFACTS}/registration-eight-specialties.png`,
    fullPage: true,
  });
  for (const name of [
    "Dental",
    "Physiotherapy",
    "Chiropractic",
    "Cosmetic & Aesthetic",
  ]) {
    await page.getByRole("checkbox", { name }).uncheck();
  }
  await expect(page.locator("[data-template-disclosure]")).toHaveCount(4);
  await expectNoHorizontalOverflow(page);
  await page.screenshot({
    path: `${ARTIFACTS}/registration-four-practitioner-authored.png`,
    fullPage: true,
  });
  for (const name of ["Oral surgery", "Podiatry", "Dermatology"]) {
    await page.getByRole("checkbox", { name }).uncheck();
  }
  await expect(
    page.locator('[data-template-disclosure="OPHTHALMOLOGY"]')
  ).toContainText(
    "Ready-made ophthalmology templates are not currently available."
  );
  await expect(page.locator("[data-template-disclosure]")).toHaveCount(1);
  await page.screenshot({
    path: `${ARTIFACTS}/registration-ophthalmology-light.png`,
    fullPage: true,
  });
});

test("ophthalmology registration reaches billing, an empty library, and a published guide", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const stamp = Date.now().toString(36);
  const email = `oph-e2e-${stamp}@example.test`;
  const slug = `oph${stamp}`.slice(0, 32);
  const publicSlug = `harbour-page-${stamp}`;
  const rawToken = randomBytes(32).toString("base64url");
  const templateSlug = `p4b4-derm-${stamp}`;
  await e2ePrisma.clinicRegistrationIntent.create({
    data: {
      email,
      ownerName: "Harbour Owner",
      passwordHash: passwordHash(),
      practiceName: "Harbour Eye Clinic",
      slug,
      serviceCategories: ["OPHTHALMOLOGY"],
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
        "Ready-made ophthalmology templates are not currently available."
      )
    ).toBeVisible();
    await expect(
      page.getByText(
        "Ready-made dermatology templates are not currently available."
      )
    ).toHaveCount(0);
    await page.screenshot({
      path: `${ARTIFACTS}/billing-setup-ophthalmology.png`,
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
        "Ready-made ophthalmology templates are not currently available."
      )
    ).toHaveCount(2);
    await expect(page.getByText("cataract-surgery-recovery")).toHaveCount(0);
    await expect(page.getByText("minor-eyelid-procedure")).toHaveCount(0);

    await page.goto(staffUrl("/practice"), { waitUntil: "load" });
    await page.getByLabel("Display name").fill("Harbour Eye Clinic");
    await page.getByRole("button", { name: "Save changes" }).first().click();
    await expect(page.getByText("Practice settings saved.")).toBeVisible();

    await page.goto(staffUrl("/guides/new"), { waitUntil: "load" });
    await expect(
      page.getByText(
        "Ready-made ophthalmology templates are not currently available. Create a custom guide using your practice's own approved instructions."
      )
    ).toBeVisible();
    await expect(page.getByText("cataract-surgery-recovery")).toHaveCount(0);
    await expect(page.getByText("minor-eyelid-procedure")).toHaveCount(0);
    await page.screenshot({
      path: `${ARTIFACTS}/empty-library-ophthalmology-only.png`,
      fullPage: true,
    });
    await page.getByLabel("Guide title").fill("Harbour practice page");
    await page.getByLabel("Public slug").fill(publicSlug);
    await page.locator("#serviceCategory").selectOption("OPHTHALMOLOGY");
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
      page.getByRole("link", { name: "Harbour Eye Clinic" })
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
        serviceCategory: "DERMATOLOGY",
      },
    });
    await e2ePrisma.guideTemplate.create({
      data: {
        slug: templateSlug,
        title: "Fictional dermatology page",
        serviceCategory: "DERMATOLOGY",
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
    await expect(page.getByText("Fictional dermatology page")).toBeVisible();
    await expect(
      page.getByText(
        "Ready-made ophthalmology templates are not currently available. Create a custom guide using your practice's own approved instructions."
      )
    ).toBeVisible();
    await expect(
      page.getByText("No published template is available for this practice.")
    ).toHaveCount(0);
    await page.screenshot({
      path: `${ARTIFACTS}/mixed-dermatology-ophthalmology-library.png`,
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
