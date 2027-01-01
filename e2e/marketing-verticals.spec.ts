import { mkdirSync, readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { expectOneH1 } from "./helpers/assertions";
import { expectNoSeriousAxeViolations } from "./helpers/axe";
import { expectNoHorizontalOverflow } from "./helpers/layout";
import {
  marketingUrl,
  staffUrl,
  tenantUrl,
  DEMO_TENANT_SLUG,
} from "./helpers/origins";

const VERTICALS = [
  {
    path: "/dental",
    h1: "Digital post-operative instructions for dental practices.",
    title: "Dental Aftercare Software | River Aftercare",
    description:
      "Digital dental aftercare software for Australian practices. Create and share branded post-operative instructions patients can revisit by link or QR code.",
    ogTitle: "Dental Aftercare & Postoperative Instructions | River Aftercare",
    unique: "leave the chair",
    absent: ["Riverside Physio", "exercise-adherence tracker"],
  },
  {
    path: "/physiotherapy",
    h1: "Keep recovery guidance clear between appointments.",
    title: "Physiotherapy Aftercare & Home Exercise Plans | River Aftercare",
    description:
      "Create and share branded home exercise plans, recovery guidance and patient home-care instructions for physiotherapy clinics, accessible by link or QR code.",
    ogTitle: "Physiotherapy Aftercare & Home Exercise Plans | River Aftercare",
    ogDescription:
      "Create and share branded home exercise plans, recovery guidance and patient home-care instructions for physiotherapy clinics, accessible by link or QR code.",
    unique:
      "does not currently track exercise completion, adherence or patient progress",
    absent: [
      "Riverside Dental Demo",
      "leave the chair",
      "home exercise programme app",
    ],
  },
  {
    path: "/chiropractic",
    h1: "Give patients clearer guidance between chiropractic visits.",
    title: "Chiropractic Patient Aftercare Software | River Aftercare",
    description:
      "Digital patient instructions and home-care guidance for chiropractic practices. Share practice-branded aftercare patients can revisit between appointments.",
    ogTitle: "Chiropractic Patient Aftercare Software | River Aftercare",
    ogDescription:
      "Digital patient instructions and home-care guidance for chiropractic practices. Share practice-branded aftercare patients can revisit between appointments.",
    unique: "patient aftercare publishing technology",
    absent: [
      "spinal alignment",
      "Riverside Dental Demo",
      "pre-built chiropractic template library",
    ],
  },
  {
    path: "/cosmetic-clinics",
    h1: "Make post-treatment aftercare feel as considered as the treatment.",
    title: "Cosmetic & Aesthetic Aftercare Software | River Aftercare",
    description:
      "Digital aftercare software for cosmetic and aesthetic clinics. Create branded post-treatment instructions patients and clients can revisit by link or QR code.",
    ogTitle: "Cosmetic & Aesthetic Aftercare Software | River Aftercare",
    ogDescription:
      "Digital aftercare software for cosmetic and aesthetic clinics. Create branded post-treatment instructions patients and clients can revisit by link or QR code.",
    unique:
      "does not currently provide live clinical monitoring, treatment monitoring or emergency triage",
    absent: ["injectables", "Riverside Dental Demo"],
  },
  {
    path: "/oral-surgery",
    h1: "Digital post-operative instructions for oral surgery practices.",
    title: "Oral Surgery Aftercare Software | River Aftercare",
    description:
      "Digital aftercare software for oral and maxillofacial surgery practices. Share clinic-branded post-operative instructions by link or QR code.",
    ogTitle: "Oral Surgery Aftercare Software | River Aftercare",
    ogDescription:
      "Digital aftercare for oral surgery practices. Share clinic-branded postoperative instructions patients can reopen by link or QR code, without an app or login.",
    unique: "Your expertise. Your aftercare instructions.",
    absent: [
      "coming soon",
      "oral-soft-tissue-biopsy",
      "dental-implant-surgery",
    ],
  },
] as const;

test.describe("clinic vertical acquisition pages", () => {
  for (const vertical of VERTICALS) {
    test(`${vertical.path} is indexable with unique copy and WebPage JSON-LD`, async ({
      page,
    }) => {
      const response = await page.goto(marketingUrl(vertical.path), {
        waitUntil: "domcontentloaded",
      });
      expect(response?.status()).toBe(200);
      expect(page.url()).toBe(marketingUrl(vertical.path));
      expect(page.url()).not.toContain("/_marketing");
      await expectOneH1(page, vertical.h1);
      await expect(page).toHaveTitle(vertical.title);
      expect(page.url()).not.toMatch(/River Aftercare — River Aftercare/);

      const robots =
        (await page.locator('meta[name="robots"]').getAttribute("content")) ??
        "";
      expect(robots).toMatch(/index/i);
      expect(robots).not.toMatch(/noindex/i);
      expect(robots).toMatch(/follow/i);

      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        new RegExp(`${vertical.path}/?$`)
      );
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        "content",
        vertical.description
      );
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
        "content",
        vertical.ogTitle
      );
      await expect(
        page.locator('meta[property="og:description"]')
      ).toHaveAttribute(
        "content",
        "ogDescription" in vertical ? vertical.ogDescription : /./
      );

      const jsonLd = await page
        .locator('script[type="application/ld+json"]')
        .first()
        .textContent();
      expect(jsonLd).toBeTruthy();
      const graph = JSON.parse(jsonLd!);
      const types = JSON.stringify(graph);
      expect(types).toContain("WebPage");
      expect(types).toContain("Organization");
      expect(types).toContain("WebSite");
      expect(types).toContain("SoftwareApplication");
      expect(types).toContain(`${vertical.path}#webpage`);
      expect(types).toContain("/#application");
      expect(types).not.toContain("FAQPage");
      expect(types).not.toContain("MedicalWebPage");
      expect(types).not.toContain("aggregateRating");
      expect(types).not.toContain('"Offer"');
      expect(types).not.toMatch(/River Aftercare — River Aftercare/);

      expect(await page.content()).toContain(vertical.unique);
      for (const phrase of vertical.absent) {
        await expect(page.getByText(phrase)).toHaveCount(0);
      }

      await expect(
        page
          .getByRole("navigation", { name: "Marketing" })
          .getByRole("button", {
            name: "For clinics",
          })
      ).toBeVisible();
      await expect(
        page.getByRole("contentinfo").getByRole("link", { name: "Dental" })
      ).toHaveAttribute("href", "/dental");
      await expect(
        page.getByRole("link", { name: "View plans" }).first()
      ).toHaveAttribute("href", "/pricing");
      await expect(
        page.getByRole("link", { name: "Request a demo" })
      ).toHaveCount(
        vertical.path === "/dental" || vertical.path === "/oral-surgery" ? 2 : 0
      );
      await expect(
        page.getByRole("link", { name: "Pricing" }).first()
      ).toHaveAttribute("href", "/pricing");
    });
  }

  test("vertical FAQ accordions are keyboard accessible and independent", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(marketingUrl("/dental"), { waitUntil: "load" });

    const firstQuestion = "Do patients need an app or account?";
    const secondQuestion =
      "Can our dental practice change or create the instructions?";
    const firstAnswer =
      "No. Patients open their aftercare page in the browser from a durable link or QR code. No River Aftercare app or patient login is required.";
    const secondAnswer =
      "Yes, within your plan. Essential and Practice use the same editor.";

    const first = page.locator("summary").filter({
      hasText: firstQuestion,
    });
    const second = page.locator("summary").filter({
      hasText: secondQuestion,
    });
    const firstDetails = page.locator("details").filter({ has: first });
    const secondDetails = page.locator("details").filter({ has: second });
    await first.scrollIntoViewIfNeeded();
    await expect(first).toBeVisible();
    await expect(page.locator("details")).toHaveCount(7);
    await expect(firstDetails).toHaveJSProperty("open", false);
    await expect(page.getByText(firstAnswer)).toBeHidden();

    await first.focus();
    await expect(first).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(firstDetails).toHaveJSProperty("open", true);
    await expect(page.getByText(firstAnswer)).toBeVisible();
    await expect(first).toBeFocused();

    await page.keyboard.press("Space");
    await expect(firstDetails).toHaveJSProperty("open", false);
    await expect(page.getByText(firstAnswer)).toBeHidden();
    await expect(first).toBeFocused();

    await page.keyboard.press("Enter");
    await second.focus();
    await expect(second).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(secondDetails).toHaveJSProperty("open", true);
    await expect(page.getByText(secondAnswer)).toBeVisible();
    await expect(firstDetails).toHaveJSProperty("open", true);
    await expect(page.getByText(firstAnswer)).toBeVisible();
    await expect(second).toBeFocused();

    await expectNoSeriousAxeViolations(page, {
      exclude: ["[data-mk-pending]", "[data-mk-pending] *"],
    });
  });

  const FAQ_COPY = [
    {
      path: "/dental",
      heading: "Questions dental practices ask",
      questions: [
        "Do patients need an app or account?",
        "Can our dental practice change or create the instructions?",
        "What dental templates are available?",
        "Can River Aftercare replace printed dental aftercare sheets?",
        "Can River Aftercare match our dental practice branding?",
        "Does River Aftercare replace our practice-management system?",
        "How many custom aftercare guides can we publish?",
      ],
      answer:
        "River Aftercare Demo Clinic currently uses a Tooth Extraction sample guide.",
    },
    {
      path: "/physiotherapy",
      heading: "Questions physiotherapy clinics ask",
      questions: [
        "Is River Aftercare a home exercise programme or exercise-tracking app?",
        "Do patients need an app or account?",
        "Can our clinic create or adapt its own recovery guidance?",
        "What physiotherapy templates are available?",
        "Can River Aftercare match our physiotherapy clinic branding?",
        "Does River Aftercare replace our practice-management system or store patient health records?",
      ],
      answer:
        "Published River Aftercare physiotherapy templates are available for a clinic to enable. They are separate from the River Aftercare Demo Clinic sample, Physiotherapy Home Exercise Plan, which is a demonstration and not a production template.",
    },
    {
      path: "/chiropractic",
      heading: "Questions chiropractic practices ask",
      questions: [
        "Do patients need an app or account?",
        "Can our practice create or adapt its own home-care guidance?",
        "Does River Aftercare provide chiropractic treatment advice?",
        "What chiropractic templates are available?",
        "Can River Aftercare match our chiropractic practice branding?",
        "Does River Aftercare replace our practice-management system or patient health record?",
      ],
      answer:
        "Chiropractic template availability is confirmed during onboarding. If no suitable River Aftercare template is available, your practice can publish its own approved guidance within its plan.",
    },
    {
      path: "/cosmetic-clinics",
      heading: "Questions cosmetic and aesthetic clinics ask",
      questions: [
        "Do patients or clients need an app or account?",
        "Can our clinic create or adapt its own aftercare instructions?",
        "Does River Aftercare monitor patients after treatment?",
        "What cosmetic and aesthetic templates are available?",
        "Can River Aftercare match our clinic branding?",
        "Does River Aftercare replace our clinic-management software or patient health record?",
      ],
      answer:
        "Cosmetic and aesthetic template availability is confirmed during onboarding. If no suitable River Aftercare template is available, your clinic can publish its own approved aftercare within its plan.",
    },
  ] as const;

  for (const vertical of FAQ_COPY) {
    test(`${vertical.path} renders visible FAQ controls with answers in the HTML`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(marketingUrl(vertical.path), {
        waitUntil: "load",
      });
      await expect(
        page.getByRole("heading", { name: vertical.heading })
      ).toBeVisible();
      await expect(page.locator("details")).toHaveCount(
        vertical.questions.length
      );

      for (const question of vertical.questions) {
        const control = page.locator("summary").filter({ hasText: question });
        await control.scrollIntoViewIfNeeded();
        await expect(control).toBeVisible();
        await expect(
          page.locator("details").filter({ has: control })
        ).toHaveJSProperty("open", false);
      }

      const html = await page.content();
      expect(html).toContain(vertical.answer);

      const firstControl = page.locator("summary").filter({
        hasText: vertical.questions[0],
      });
      const firstDetails = page
        .locator("details")
        .filter({ has: firstControl });
      await firstControl.click();
      await expect(firstDetails).toHaveJSProperty("open", true);
      await expectNoSeriousAxeViolations(page, {
        exclude: ["[data-mk-pending]", "[data-mk-pending] *"],
      });
    });
  }

  test("dental demo CTA opens the Tooth Extraction guide on the legacy hostname", async ({
    page,
  }) => {
    await page.goto(marketingUrl("/dental"), { waitUntil: "domcontentloaded" });
    const guideHref = tenantUrl(DEMO_TENANT_SLUG, "/extraction");
    const demo = page.getByRole("link", { name: "View the dental demo" });
    const example = page.getByRole("link", {
      name: "Open the Tooth Extraction example",
    });
    await expect(demo).toHaveAttribute("href", guideHref);
    await expect(demo).toHaveAttribute("target", "_blank");
    await expect(demo).toHaveAttribute("rel", "noopener noreferrer");
    await expect(example).toHaveAttribute("href", guideHref);
    await expect(example).toHaveAttribute("target", "_blank");
    await expect(example).toHaveAttribute("rel", "noopener noreferrer");
  });

  test("homepage and footer discover the five public clinic pages", async ({
    page,
  }) => {
    await page.goto(marketingUrl("/"), { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", {
        name: "One aftercare platform. Different clinic workflows.",
      })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Oral surgery practices/ })
    ).toHaveAttribute("href", "/oral-surgery");
    await expect(
      page.getByRole("link", { name: /Podiatry practices/ })
    ).toHaveAttribute("href", "/podiatry");
    await expect(
      page.getByRole("link", { name: /Dental practices/ })
    ).toHaveAttribute("href", "/dental");
    await expect(
      page.getByRole("link", { name: /Physiotherapy clinics/ })
    ).toHaveAttribute("href", "/physiotherapy");
    await expect(
      page.getByRole("link", { name: /Chiropractic practices/ })
    ).toHaveAttribute("href", "/chiropractic");
    await expect(
      page.getByRole("link", { name: /Cosmetic & aesthetic clinics/ })
    ).toHaveAttribute("href", "/cosmetic-clinics");
    await expect(
      page.getByRole("link", { name: "Explore all clinic types →" })
    ).toHaveAttribute("href", "/clinics");

    await page
      .getByRole("navigation", { name: "Marketing" })
      .getByRole("button", { name: "For clinics" })
      .click();
    await expect(
      page.getByRole("link", { name: "Dental" }).first()
    ).toBeVisible();
    await page.getByRole("link", { name: "Physiotherapy" }).first().click();
    await expect(page).toHaveURL(marketingUrl("/physiotherapy"));
    await expectOneH1(
      page,
      "Keep recovery guidance clear between appointments."
    );
  });

  test("desktop and mobile navigation expose clinic links", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(marketingUrl("/about"), { waitUntil: "load" });
    const header = page.getByRole("navigation", { name: "Marketing" });
    await header.getByRole("button", { name: "For clinics" }).click();
    await expect(
      header.getByRole("link", { name: "Overview" })
    ).toHaveAttribute("href", "/clinics");
    await expect(header.getByRole("link", { name: "Dental" })).toBeVisible();
    await expect(
      header.getByRole("link", { name: "Cosmetic & aesthetic" })
    ).toHaveAttribute("href", "/cosmetic-clinics");
    await page.keyboard.press("Escape");
    await expect(header.getByRole("link", { name: "Dental" })).toHaveCount(0);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(marketingUrl("/dental"), { waitUntil: "load" });
    await page.getByRole("button", { name: "Site menu" }).click();
    await header.getByRole("button", { name: "For clinics" }).click();
    await header.getByRole("button", { name: "Dental & oral health" }).click();
    const mobileDental = header.getByRole("link", { name: "Dental" });
    await expect(mobileDental).toHaveAttribute("aria-current", "page");
    await header.getByRole("button", { name: "Allied health" }).click();
    await header.getByRole("link", { name: "Chiropractic" }).click();
    await expect(page).toHaveURL(marketingUrl("/chiropractic"));
  });

  test("released specialty routes stay public and the preview stays unavailable", async ({
    page,
  }) => {
    const oral = await page.goto(marketingUrl("/oral-surgery"), {
      waitUntil: "domcontentloaded",
    });
    expect(oral?.status()).toBe(200);

    const dermatology = await page.goto(marketingUrl("/dermatology"), {
      waitUntil: "domcontentloaded",
    });
    expect(dermatology?.status()).toBe(200);

    const ophthalmology = await page.goto(marketingUrl("/ophthalmology"), {
      waitUntil: "domcontentloaded",
    });
    expect(ophthalmology?.status()).toBe(200);
    const preview = await page.goto(marketingUrl("/specialty-preview"), {
      waitUntil: "domcontentloaded",
    });
    expect(preview?.status()).toBe(404);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    const header = page.getByRole("navigation", { name: "Marketing" });
    await header.getByRole("button", { name: "For clinics" }).click();
    const panel = header.locator("[data-layout]");
    await expect(panel.getByText("Dental & oral health")).toBeVisible();
    await expect(panel.getByText("Allied health")).toBeVisible();
    await expect(panel.getByText("Medical & aesthetic")).toBeVisible();
    await expect(
      header.getByRole("link", { name: "Oral surgery" })
    ).toHaveAttribute("href", "/oral-surgery");
    await expect(
      header.getByRole("link", { name: "Podiatry" })
    ).toHaveAttribute("href", "/podiatry");
    await expect(
      header.getByRole("link", { name: "Dermatology" })
    ).toHaveAttribute("href", "/dermatology");
    await expect(panel).toHaveAttribute("data-layout", "columns");
    const footer = page.getByRole("contentinfo");
    await expect(
      footer.getByRole("link", { name: "Ophthalmology" })
    ).toHaveAttribute("href", "/ophthalmology");

    const sitemap = await page.goto(marketingUrl("/sitemap.xml"));
    const sitemapBody = (await sitemap?.text()) ?? "";
    expect(sitemapBody).toContain("/oral-surgery");
    expect(sitemapBody.split("/oral-surgery").length - 1).toBe(1);
    expect(sitemapBody).toContain("/dermatology");
    expect(sitemapBody.split("/dermatology").length - 1).toBe(1);
    expect(sitemapBody).toContain("/podiatry");
    expect(sitemapBody.split("/podiatry").length - 1).toBe(1);
    expect(sitemapBody).toContain("/ophthalmology");
    expect(sitemapBody.split("/ophthalmology").length - 1).toBe(1);

    const llms = await page.goto(marketingUrl("/llms.txt"));
    const llmsBody = (await llms?.text()) ?? "";
    expect(llmsBody).toContain("/oral-surgery");
    expect(llmsBody).toContain("/dermatology");
    expect(llmsBody).toContain("/podiatry");
    expect(llmsBody).toContain("/ophthalmology");
    expect(llmsBody).toContain("/dental");
  });

  test("sitemap lists each clinic page once and tenants stay unpublished", async ({
    page,
  }) => {
    const sitemap = await page.goto(marketingUrl("/sitemap.xml"), {
      waitUntil: "domcontentloaded",
    });
    const body = (await sitemap?.text()) ?? "";
    for (const path of [
      "/clinics",
      "/dental",
      "/oral-surgery",
      "/physiotherapy",
      "/chiropractic",
      "/podiatry",
      "/cosmetic-clinics",
      "/dermatology",
      "/ophthalmology",
    ]) {
      expect(body.split(path).length - 1).toBe(1);
    }
    expect(body).not.toContain("/_marketing");
    expect(body).not.toContain("demodental");
    expect(body).not.toContain("/operator");
  });

  test("tenant hosts do not serve marketing clinic pages", async ({ page }) => {
    const response = await page.goto(tenantUrl(DEMO_TENANT_SLUG, "/dental"), {
      waitUntil: "domcontentloaded",
    });
    expect(response?.status()).toBe(404);
  });

  test("dental page remains accessible", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(marketingUrl("/dental"), { waitUntil: "load" });
    await expectNoSeriousAxeViolations(page, {
      exclude: ["[data-mk-pending]", "[data-mk-pending] *"],
    });
  });

  test("vertical atmosphere tokens resolve distinctly in light and dark", async ({
    page,
  }) => {
    const paths = [
      "/dental",
      "/physiotherapy",
      "/chiropractic",
      "/cosmetic-clinics",
    ] as const;

    async function readAtmosphere(
      path: (typeof paths)[number],
      scheme: "light" | "dark"
    ) {
      await page.emulateMedia({
        colorScheme: scheme,
        reducedMotion: "reduce",
      });
      await page.goto(marketingUrl(path), { waitUntil: "load" });
      await page.evaluate((mode) => {
        document.documentElement.setAttribute("data-theme-mode", mode);
      }, scheme);

      return page
        .locator('[data-brand-scope="vertical"]')
        .evaluate((element) => {
          function used(name: string) {
            const probe = document.createElement("span");
            probe.style.backgroundColor = `var(${name})`;
            element.append(probe);
            const color = getComputedStyle(probe).backgroundColor;
            probe.remove();
            return color;
          }

          return {
            accent: used("--vertical-accent"),
            canvas: used("--vertical-hero-canvas"),
            surface: used("--vertical-surface-soft"),
            emphasis: used("--vertical-surface-emphasis"),
            bloom: used("--vertical-hero-bloom"),
            mist: used("--vertical-hero-mist"),
            card: used("--vertical-card-tint"),
          };
        });
    }

    for (const scheme of ["light", "dark"] as const) {
      const dental = await readAtmosphere("/dental", scheme);
      const physio = await readAtmosphere("/physiotherapy", scheme);
      const chiro = await readAtmosphere("/chiropractic", scheme);
      const cosmetic = await readAtmosphere("/cosmetic-clinics", scheme);

      expect(dental.canvas).not.toBe("");
      expect(physio.surface).not.toBe(dental.surface);
      expect(chiro.surface).not.toBe(dental.surface);
      expect(chiro.surface).not.toBe(physio.surface);
      expect(cosmetic.surface).not.toBe(dental.surface);
      expect(cosmetic.bloom).not.toBe(physio.bloom);
      expect(physio.mist).not.toBe(dental.mist);
      expect(physio.card).not.toBe(chiro.card);
    }

    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    await expect(page.locator('[data-brand-scope="master"]')).toHaveCount(1);

    await page.goto(marketingUrl("/physiotherapy"), { waitUntil: "load" });
    const physioPrimary = page
      .getByRole("link", { name: "View plans" })
      .first();
    const colors = await physioPrimary.evaluate((element) => {
      const probe = document.createElement("span");
      probe.style.backgroundColor = "var(--mk-brand-strong)";
      document.body.append(probe);
      const periwinkle = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return {
        background: getComputedStyle(element).backgroundColor,
        periwinkle,
      };
    });
    expect(colors.background).toBe(colors.periwinkle);
  });

  test("closing CTA is conversion-focused and footer owns navigation", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(marketingUrl("/dental"), { waitUntil: "load" });

    const cta = page.locator('[aria-labelledby="dental-cta"]');
    await expect(
      cta.getByRole("link", { name: "Request a demo" })
    ).toHaveAttribute("href", "/contact");
    await expect(cta.getByRole("link", { name: "View plans" })).toHaveAttribute(
      "href",
      "/pricing"
    );
    await expect(
      cta.getByRole("link", { name: "View the dental demo" })
    ).toHaveCount(0);
    await expect(cta.getByRole("link", { name: "About" })).toHaveCount(0);
    await expect(cta.getByText("About River Aftercare")).toHaveCount(0);

    const footer = page.getByRole("contentinfo");
    await expect(footer.getByText("Account", { exact: true })).toHaveCount(0);
    await expect(footer.getByRole("heading", { name: "Account" })).toHaveCount(
      0
    );
    await expect(footer.getByRole("link", { name: "Sign in" })).toBeVisible();
    await expect(footer.getByRole("link", { name: "Contact" })).toHaveAttribute(
      "href",
      "/contact"
    );
    await expect(
      footer.getByRole("link", { name: "Overview" })
    ).toHaveAttribute("href", "/clinics");
    await expect(footer.getByRole("link", { name: "Dental" })).toHaveAttribute(
      "href",
      "/dental"
    );
  });

  test("vertical pages keep a split hero, process rail, and no overflow", async ({
    page,
  }) => {
    const viewports = [
      { width: 1440, height: 900 },
      { width: 1024, height: 768 },
      { width: 390, height: 844 },
    ] as const;

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      await page.goto(marketingUrl("/physiotherapy"), {
        waitUntil: "load",
      });
      await expect(page.locator("[data-mk-vertical-hero]")).toHaveCount(1);
      await expect(page.getByText("Clinic approved")).toBeVisible();
      await expect(page.locator("#workflow")).toBeVisible();
      await expectNoHorizontalOverflow(page);

      const metrics = await page
        .locator("[data-mk-vertical-hero]")
        .evaluate((hero) => {
          const grid = hero.querySelector("[data-mk-section]");
          const copy = grid?.children[0];
          const panel = hero.querySelector("aside");
          const pathway = hero.querySelector("ol");
          const lastStep = pathway?.querySelector("li:last-child");
          if (!copy || !panel || !pathway || !lastStep) {
            return null;
          }

          const copyBox = copy.getBoundingClientRect();
          const panelBox = panel.getBoundingClientRect();
          const pathwayBox = pathway.getBoundingClientRect();
          const lastStepBox = lastStep.getBoundingClientRect();

          return {
            copyHeight: copyBox.height,
            panelHeight: panelBox.height,
            unusedBelowPathway: panelBox.height - pathwayBox.height,
            unusedBelowLastStep: panelBox.bottom - lastStepBox.bottom,
          };
        });

      expect(metrics).not.toBeNull();
      expect(metrics!.unusedBelowPathway).toBeLessThan(80);
      expect(metrics!.unusedBelowLastStep).toBeGreaterThan(10);
      expect(metrics!.unusedBelowLastStep).toBeLessThan(48);
      if (viewport.width >= 1024) {
        expect(metrics!.panelHeight).toBeLessThan(metrics!.copyHeight);
      }
    }
  });

  test("captures vertical landing artifacts for design review", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
    const paths = [
      "/dental",
      "/physiotherapy",
      "/chiropractic",
      "/cosmetic-clinics",
    ] as const;
    const viewports = [
      { name: "1440", width: 1440, height: 900 },
      { name: "1728", width: 1728, height: 1117 },
      { name: "1024", width: 1024, height: 768 },
      { name: "390", width: 390, height: 844 },
    ] as const;

    for (const path of paths) {
      const slug = path.slice(1);
      const themeId = slug === "cosmetic-clinics" ? "cosmetic" : slug;
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(marketingUrl(path), { waitUntil: "load" });
      await page.screenshot({
        path: `test-results/artifacts/vertical-qa/${slug}-1440-full.png`,
        fullPage: true,
      });
      await page.locator("[data-mk-vertical-hero]").screenshot({
        path: `test-results/artifacts/vertical-qa/${slug}-1440-hero.png`,
      });
      await page.locator(`[aria-labelledby="${themeId}-problem"]`).screenshot({
        path: `test-results/artifacts/vertical-qa/${slug}-1440-problem.png`,
      });
      await page.locator("#workflow").screenshot({
        path: `test-results/artifacts/vertical-qa/${slug}-1440-workflow.png`,
      });
      await page.locator(`[aria-labelledby="${themeId}-faq"]`).screenshot({
        path: `test-results/artifacts/vertical-qa/${slug}-1440-faq.png`,
      });
      await page.locator(`[aria-labelledby="${themeId}-cta"]`).screenshot({
        path: `test-results/artifacts/vertical-qa/${slug}-1440-cta.png`,
      });
    }

    for (const viewport of viewports) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await page.goto(marketingUrl("/dental"), { waitUntil: "load" });
      await page.screenshot({
        path: `test-results/artifacts/vertical-qa/dental-${viewport.name}.png`,
        fullPage: true,
      });
      await expectNoHorizontalOverflow(page);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(marketingUrl("/"), { waitUntil: "load" });
    await page.locator("header").screenshot({
      path: "test-results/artifacts/vertical-qa/shared-nav-1440.png",
    });
    await page.locator("footer").screenshot({
      path: "test-results/artifacts/vertical-qa/shared-footer-1440.png",
    });
  });

  test("oral surgery activation is public, static, and disclosed", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const manifest = JSON.parse(
      readFileSync(".next-e2e/prerender-manifest.json", "utf8")
    ) as { routes: Record<string, unknown> };
    const routeKeys = Object.keys(manifest.routes);
    expect(
      routeKeys.some(
        (key) => key === "/oral-surgery" || key.endsWith("/oral-surgery")
      )
    ).toBe(true);

    const response = await page.goto(marketingUrl("/oral-surgery"), {
      waitUntil: "load",
    });
    expect(response?.status()).toBe(200);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      marketingUrl("/oral-surgery")
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /\/marketing\/og\/oral-surgery\.png$/
    );
    const pathway = page.getByRole("complementary", {
      name: "How patients receive oral surgery instructions",
    });
    await expect(pathway).toBeVisible();
    await expect(pathway.getByText("Clinic approved")).toBeVisible();
    await expect(pathway.getByText("01")).toBeVisible();
    await expect(pathway.getByText("04")).toBeVisible();
    await expect(page.getByText("Your postoperative guide")).toHaveCount(0);
    const templateDisclosure = page
      .getByText(
        "Ready-made oral surgery templates are not currently available."
      )
      .first();
    await templateDisclosure.scrollIntoViewIfNeeded();
    await expect(templateDisclosure).toBeVisible();
    const positioning = page.getByText(
      "Your expertise. Your aftercare instructions."
    );
    await positioning.scrollIntoViewIfNeeded();
    await expect(positioning).toBeVisible();

    await page.getByRole("link", { name: "See how it works" }).first().click();
    await expect(page).toHaveURL(/\/oral-surgery#workflow$/);
    await expect(page.locator("#workflow")).toBeVisible();

    await page.getByRole("link", { name: "View plans" }).first().click();
    await expect(page).toHaveURL(marketingUrl("/pricing"));

    const shotDir = "test-results/artifacts/oral-surgery-activation";
    mkdirSync(shotDir, { recursive: true });

    async function showScheme(scheme: "light" | "dark") {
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

    for (const scheme of ["light", "dark"] as const) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(marketingUrl("/oral-surgery"), { waitUntil: "load" });
      await showScheme(scheme);
      await page.screenshot({
        path: `${shotDir}/landing-1440-${scheme}.png`,
        fullPage: true,
      });
      const header = page.getByRole("navigation", { name: "Marketing" });
      await header.getByRole("button", { name: "For clinics" }).click();
      await header.locator("[data-layout]").screenshot({
        path: `${shotDir}/clinics-nav-1440-${scheme}.png`,
      });
      await page.keyboard.press("Escape");
      await page.locator("footer").screenshot({
        path: `${shotDir}/footer-1440-${scheme}.png`,
      });

      await page.goto(marketingUrl("/"), { waitUntil: "load" });
      await showScheme(scheme);
      await page.locator("#clinic-types").screenshot({
        path: `${shotDir}/homepage-specialties-1440-${scheme}.png`,
      });

      await page.goto(marketingUrl("/clinics"), { waitUntil: "load" });
      await showScheme(scheme);
      await page.locator("#clinic-types").screenshot({
        path: `${shotDir}/clinics-hub-1440-${scheme}.png`,
      });

      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(marketingUrl("/oral-surgery"), { waitUntil: "load" });
      await showScheme(scheme);
      await page.screenshot({
        path: `${shotDir}/landing-390-${scheme}.png`,
        fullPage: false,
      });
      await page.getByRole("button", { name: "Site menu" }).click();
      await page.screenshot({
        path: `${shotDir}/clinics-nav-390-${scheme}.png`,
        fullPage: false,
      });
      await page.keyboard.press("Escape");

      await page.goto(marketingUrl("/"), { waitUntil: "load" });
      await showScheme(scheme);
      await page.locator("#clinic-types").screenshot({
        path: `${shotDir}/homepage-specialties-390-${scheme}.png`,
      });
      await page.locator("footer").screenshot({
        path: `${shotDir}/footer-390-${scheme}.png`,
      });
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.goto(staffUrl("/register?plan=essential&interval=monthly"), {
      waitUntil: "load",
    });
    await page.evaluate(() => {
      window.localStorage.setItem("aftercare-guide-portal-theme", "light");
    });
    await page.reload({ waitUntil: "load" });
    await expect(
      page.getByRole("checkbox", { name: "Oral surgery" })
    ).toBeVisible();
    await expect(
      page.getByRole("checkbox", { name: "Podiatry" })
    ).toBeVisible();
    await expect(
      page.getByRole("checkbox", { name: "Ophthalmology" })
    ).toBeVisible();
    await page.getByRole("checkbox", { name: "Oral surgery" }).check();
    await expect(
      page.getByText(
        "Ready-made oral surgery templates are not currently available."
      )
    ).toBeVisible();
    await page.screenshot({
      path: `${shotDir}/registration-disclosure-1440-light.png`,
      fullPage: true,
    });
    await page.evaluate(() => {
      window.localStorage.setItem("aftercare-guide-portal-theme", "dark");
    });
    await page.reload({ waitUntil: "load" });
    await page.getByRole("checkbox", { name: "Oral surgery" }).check();
    await expect(
      page.getByText(
        "Ready-made oral surgery templates are not currently available."
      )
    ).toBeVisible();
    await page.screenshot({
      path: `${shotDir}/registration-disclosure-1440-dark.png`,
      fullPage: true,
    });
  });
});
