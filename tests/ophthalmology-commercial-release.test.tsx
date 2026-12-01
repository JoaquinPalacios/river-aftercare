import { existsSync, readFileSync, readdirSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { GettingStarted } from "@/app/(staff)/(clinic-portal)/dashboard/getting-started";
import { MarketingVerticalLanding } from "@/app/(marketing)/components/marketing-vertical-landing";
import {
  COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES,
  PUBLICLY_MARKETED_SERVICE_CATEGORIES,
  SERVICE_CATEGORY_CATALOGUE,
  mergeSiteServiceCategoryEdit,
} from "@/lib/aftercare/service-category";
import { validateRegistrationInput } from "@/lib/auth/registration-intent";
import { CATALOGUE_TRIAL_PERIOD_DAYS } from "@/lib/billing/trial";
import { CLINICAL_REVIEW_HOLD_SLUGS } from "@/lib/canonical-templates/clinical-review-hold";
import { deriveOwnerSetup } from "@/lib/clinic-portal/owner-setup";
import {
  ESSENTIAL_COMBINED_GUIDE_LIMIT,
  ESSENTIAL_CUSTOM_GUIDE_LIMIT,
  ESSENTIAL_TEMPLATE_ADAPTATION_LIMIT,
  PRACTICE_COMBINED_GUIDE_LIMIT,
  PRACTICE_CUSTOM_GUIDE_LIMIT,
  PRACTICE_TEMPLATE_ADAPTATION_LIMIT,
} from "@/lib/entitlements/plan-policy";
import { parseOriginatingSpecialty } from "@/lib/marketing/originating-specialty";
import { OPHTHALMOLOGY_LANDING } from "@/lib/marketing/specialty-landing-copy";
import { specialtyDirectory } from "@/lib/marketing/specialty-directory";
import {
  isPubliclyServedMarketingPath,
  marketingSpecialtyPreviewEnabled,
} from "@/lib/marketing/specialty-release";
import {
  DERMATOLOGY_EMPTY_LIBRARY,
  DERMATOLOGY_TEMPLATE_DISCLOSURE,
  OPHTHALMOLOGY_EMPTY_LIBRARY,
  OPHTHALMOLOGY_TEMPLATE_DISCLOSURE,
  ORAL_SURGERY_EMPTY_LIBRARY,
  ORAL_SURGERY_POSITIONING,
  ORAL_SURGERY_TEMPLATE_DISCLOSURE,
  PODIATRY_EMPTY_LIBRARY,
  PODIATRY_TEMPLATE_DISCLOSURE,
  PRACTITIONER_AUTHORED_SPECIALTIES,
  emptyLibraryNotice,
  practitionerAuthoredLibraryDetail,
  templateAvailabilityDisclosures,
} from "@/lib/marketing/specialty-template-availability";
import {
  DEFAULT_MARKETING_PAGE_SEO,
  DEFAULT_PLATFORM_SEO,
} from "@/lib/seo/defaults";
import { buildLlmsTxt } from "@/lib/seo/llms-txt";
import { resolveMarketingSeo } from "@/lib/seo/resolve-marketing-seo";
import {
  ROBOTS_ALLOW_PUBLIC,
  ROBOTS_DISALLOW_INTERNAL,
} from "@/lib/seo/robots-policy";
import { buildMarketingSitemap } from "@/lib/seo/sitemap";

import { withServiceCategoryFlags } from "./helpers/service-category-flag-fixture";

const RELEASED = [
  "DENTAL",
  "ORAL_SURGERY",
  "PHYSIOTHERAPY",
  "CHIROPRACTIC",
  "PODIATRY",
  "COSMETIC_AESTHETIC",
  "DERMATOLOGY",
  "OPHTHALMOLOGY",
] as const;

function restoreEnv(name: string, value: string | undefined) {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

function registration(
  plan: "ESSENTIAL" | "PRACTICE",
  interval: "MONTHLY" | "YEARLY",
  serviceCategories: Array<
    | "OPHTHALMOLOGY"
    | "DERMATOLOGY"
    | "COSMETIC_AESTHETIC"
    | "DENTAL"
    | "ORAL_SURGERY"
    | "PODIATRY"
  >
) {
  return validateRegistrationInput({
    email: "harbour-eye@example.test",
    password: "registration-secret-1",
    ownerName: "Harbour Owner",
    practiceName: "Harbour Eye Clinic",
    slug: "harbour-eye",
    serviceCategories,
    commercialPlan: plan,
    billingInterval: interval,
  });
}

function setup(input: {
  categories: Array<
    | "OPHTHALMOLOGY"
    | "DERMATOLOGY"
    | "COSMETIC_AESTHETIC"
    | "DENTAL"
    | "ORAL_SURGERY"
    | "PODIATRY"
  >;
  templates?: Array<{
    id: string;
    title: string;
    serviceCategory: "DENTAL" | "COSMETIC_AESTHETIC" | "DERMATOLOGY";
    alreadyAdded: boolean;
  }>;
}) {
  return deriveOwnerSetup({
    audience: "admin",
    profile: {
      displayName: "Harbour Eye Clinic",
      logoUrl: null,
      primaryColor: null,
      accentColor: null,
      themeMode: "SYSTEM",
      phone: null,
      contactUrl: null,
      emergencyInstructions: null,
      publishedGuideCount: 0,
    },
    serviceCategories: input.categories,
    sitesHref: "/practice/sites/site_eye",
    templates: input.templates ?? [],
    guides: [],
    customGuidePermitted: true,
  });
}

describe("ophthalmology commercial release candidate", () => {
  const previousRegistration = process.env.REGISTRATION_ENABLED;
  const previousRoot = process.env.CARE_GUIDE_ROOT_DOMAIN;
  const previousNodeEnv = process.env.NODE_ENV;
  const previousPreview = process.env.RIVER_MARKETING_SPECIALTY_PREVIEW;

  afterEach(() => {
    restoreEnv("REGISTRATION_ENABLED", previousRegistration);
    restoreEnv("CARE_GUIDE_ROOT_DOMAIN", previousRoot);
    restoreEnv("NODE_ENV", previousNodeEnv);
    restoreEnv("RIVER_MARKETING_SPECIALTY_PREVIEW", previousPreview);
  });

  it("enables ophthalmology beside the seven released specialties", () => {
    expect(COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES).toEqual([...RELEASED]);
    expect(PUBLICLY_MARKETED_SERVICE_CATEGORIES).toEqual([...RELEASED]);
    expect(
      SERVICE_CATEGORY_CATALOGUE.find((item) => item.id === "OPHTHALMOLOGY")
    ).toMatchObject({
      commerciallySelectable: true,
      publiclyMarketed: true,
      group: "MEDICAL_AND_AESTHETIC",
      label: "Ophthalmology",
    });
    expect(isPubliclyServedMarketingPath("/ophthalmology")).toBe(true);
    expect([...CLINICAL_REVIEW_HOLD_SLUGS]).toEqual([
      "oral-soft-tissue-biopsy",
      "dental-implant-surgery",
      "ingrown-toenail-procedure",
      "orthotic-home-care",
      "punch-biopsy-skin-lesion",
      "skin-lesion-excision",
      "cataract-surgery-recovery",
      "minor-eyelid-procedure",
    ]);
    expect(
      readdirSync("content/canonical-templates").filter((name) =>
        name.endsWith(".json")
      )
    ).toEqual([]);
    expect(existsSync("public/marketing/og/ophthalmology.png")).toBe(true);
    const styles = readFileSync("app/(marketing)/marketing.css", "utf8");
    expect(styles).toContain(
      "--mk-specialty-ophth-accent: light-dark(#5097bf, #96c8de)"
    );
    expect(styles).toContain(
      "--mk-specialty-ophth-text: light-dark(#1a7c96, #96c8de)"
    );
    expect(CATALOGUE_TRIAL_PERIOD_DAYS).toBe(14);
    expect(ESSENTIAL_CUSTOM_GUIDE_LIMIT).toBe(2);
    expect(ESSENTIAL_TEMPLATE_ADAPTATION_LIMIT).toBe(2);
    expect(ESSENTIAL_COMBINED_GUIDE_LIMIT).toBe(4);
    expect(PRACTICE_CUSTOM_GUIDE_LIMIT).toBe(30);
    expect(PRACTICE_TEMPLATE_ADAPTATION_LIMIT).toBe(30);
    expect(PRACTICE_COMBINED_GUIDE_LIMIT).toBe(40);
    expect(PRACTITIONER_AUTHORED_SPECIALTIES).toEqual([
      "ORAL_SURGERY",
      "PODIATRY",
      "DERMATOLOGY",
      "OPHTHALMOLOGY",
    ]);
    expect(emptyLibraryNotice("OPHTHALMOLOGY")).toBe(
      OPHTHALMOLOGY_EMPTY_LIBRARY
    );
    expect(emptyLibraryNotice("DENTAL")).toBeNull();
    expect(emptyLibraryNotice("COSMETIC_AESTHETIC")).toBeNull();
    expect(
      withServiceCategoryFlags(
        "OPHTHALMOLOGY",
        { commerciallySelectable: false },
        () => mergeSiteServiceCategoryEdit(["DENTAL"], ["OPHTHALMOLOGY"])
      )
    ).toEqual({
      ok: true,
      categories: ["DENTAL", "OPHTHALMOLOGY"],
    });
    expect(
      mergeSiteServiceCategoryEdit(["DENTAL"], ["DENTAL", "OPHTHALMOLOGY"])
    ).toEqual({
      ok: true,
      categories: ["DENTAL"],
    });
  });

  it("accepts ophthalmology registration for each Essential and Practice interval", () => {
    for (const plan of ["ESSENTIAL", "PRACTICE"] as const) {
      for (const interval of ["MONTHLY", "YEARLY"] as const) {
        const result = registration(plan, interval, ["OPHTHALMOLOGY"]);
        expect(result.ok).toBe(true);
        if (result.ok) {
          expect(result.value.serviceCategories).toEqual(["OPHTHALMOLOGY"]);
          expect(result.value.commercialPlan).toBe(plan);
          expect(result.value.billingInterval).toBe(interval);
        }
      }
    }
    expect(parseOriginatingSpecialty("ophthalmology")).toBe("ophthalmology");
    expect(parseOriginatingSpecialty("not-a-specialty")).toBeNull();
    expect(
      withServiceCategoryFlags(
        "OPHTHALMOLOGY",
        { publiclyMarketed: false },
        () => parseOriginatingSpecialty("ophthalmology")
      )
    ).toBeNull();
  });

  it("groups eight public specialties as 2, 3, and 3", () => {
    const live = specialtyDirectory("/");
    expect(live.layout).toBe("columns");
    expect(
      live.groups.map((group) => ({
        label: group.label,
        hrefs: group.items.map((item) => item.href),
      }))
    ).toEqual([
      {
        label: "Dental & oral health",
        hrefs: ["/dental", "/oral-surgery"],
      },
      {
        label: "Allied health",
        hrefs: ["/physiotherapy", "/chiropractic", "/podiatry"],
      },
      {
        label: "Medical & aesthetic",
        hrefs: ["/cosmetic-clinics", "/dermatology", "/ophthalmology"],
      },
    ]);
    const hidden = withServiceCategoryFlags(
      "OPHTHALMOLOGY",
      { publiclyMarketed: false },
      () => specialtyDirectory("/")
    );
    expect(hidden.items.map((item) => item.href)).not.toContain(
      "/ophthalmology"
    );
    expect(hidden.groups.at(-1)?.items.map((item) => item.href)).toEqual([
      "/cosmetic-clinics",
      "/dermatology",
    ]);
  });

  it("names only the practitioner-authored specialties a clinic selected", () => {
    expect(templateAvailabilityDisclosures(["OPHTHALMOLOGY"])).toEqual([
      OPHTHALMOLOGY_TEMPLATE_DISCLOSURE,
    ]);
    expect(
      templateAvailabilityDisclosures(["OPHTHALMOLOGY", "DERMATOLOGY"])
    ).toEqual([
      DERMATOLOGY_TEMPLATE_DISCLOSURE,
      OPHTHALMOLOGY_TEMPLATE_DISCLOSURE,
    ]);
    expect(
      templateAvailabilityDisclosures(["OPHTHALMOLOGY", "COSMETIC_AESTHETIC"])
    ).toEqual([OPHTHALMOLOGY_TEMPLATE_DISCLOSURE]);
    expect(
      templateAvailabilityDisclosures(["OPHTHALMOLOGY", "DENTAL"])
    ).toEqual([OPHTHALMOLOGY_TEMPLATE_DISCLOSURE]);
    expect(
      templateAvailabilityDisclosures([
        "ORAL_SURGERY",
        "PODIATRY",
        "DERMATOLOGY",
        "OPHTHALMOLOGY",
      ])
    ).toEqual([
      ORAL_SURGERY_TEMPLATE_DISCLOSURE,
      PODIATRY_TEMPLATE_DISCLOSURE,
      DERMATOLOGY_TEMPLATE_DISCLOSURE,
      OPHTHALMOLOGY_TEMPLATE_DISCLOSURE,
    ]);
    expect(templateAvailabilityDisclosures(["DENTAL"])).toEqual([]);
    expect(OPHTHALMOLOGY_TEMPLATE_DISCLOSURE).not.toMatch(
      /coming soon|will be available|template release|20\d{2}/i
    );
    expect(ORAL_SURGERY_TEMPLATE_DISCLOSURE).toContain(
      "Ready-made oral surgery templates are not currently available."
    );
    expect(PODIATRY_TEMPLATE_DISCLOSURE).toContain(
      "Ready-made podiatry templates are not currently available."
    );
    expect(DERMATOLOGY_TEMPLATE_DISCLOSURE).toContain(
      "Ready-made dermatology templates are not currently available."
    );

    const four = [
      ORAL_SURGERY_EMPTY_LIBRARY,
      PODIATRY_EMPTY_LIBRARY,
      DERMATOLOGY_EMPTY_LIBRARY,
      OPHTHALMOLOGY_EMPTY_LIBRARY,
    ].join(" ");
    expect(
      practitionerAuthoredLibraryDetail([
        "ORAL_SURGERY",
        "PODIATRY",
        "DERMATOLOGY",
        "OPHTHALMOLOGY",
      ])
    ).toBe(four);
    expect(four.split("Ready-made").length - 1).toBe(4);
    expect(
      practitionerAuthoredLibraryDetail(["OPHTHALMOLOGY", "DERMATOLOGY"])
    ).toBe(`${DERMATOLOGY_EMPTY_LIBRARY} ${OPHTHALMOLOGY_EMPTY_LIBRARY}`);
    expect(
      practitionerAuthoredLibraryDetail(["OPHTHALMOLOGY", "COSMETIC_AESTHETIC"])
    ).toBeNull();
    expect(
      practitionerAuthoredLibraryDetail(["OPHTHALMOLOGY", "DENTAL"])
    ).toBeNull();
    expect(practitionerAuthoredLibraryDetail(["DENTAL"])).toBeNull();

    const only = setup({ categories: ["OPHTHALMOLOGY"] });
    expect(only.items.find((item) => item.id === "guide")?.detail).toBe(
      OPHTHALMOLOGY_EMPTY_LIBRARY
    );
    expect(JSON.stringify(only)).not.toContain(DERMATOLOGY_EMPTY_LIBRARY);
    expect(JSON.stringify(only)).not.toContain("cataract-surgery-recovery");
    expect(JSON.stringify(only)).not.toContain("minor-eyelid-procedure");

    const withDermatology = setup({
      categories: ["DERMATOLOGY", "OPHTHALMOLOGY"],
      templates: [
        {
          id: "guide_tmpl_fictional_derm",
          title: "Fictional dermatology page",
          serviceCategory: "DERMATOLOGY",
          alreadyAdded: false,
        },
      ],
    });
    const dermMarkup = renderToStaticMarkup(
      <GettingStarted summary={withDermatology} />
    );
    expect(dermMarkup).toContain("Fictional dermatology page");
    expect(dermMarkup).toContain(
      "Ready-made ophthalmology templates are not currently available."
    );
    expect(dermMarkup).toContain('data-empty-category="OPHTHALMOLOGY"');
    expect(dermMarkup).not.toContain(
      "No published template is available for these categories"
    );

    const withCosmetic = setup({
      categories: ["COSMETIC_AESTHETIC", "OPHTHALMOLOGY"],
    });
    expect(
      withCosmetic.items.find((item) => item.id === "guide")?.detail
    ).not.toContain(OPHTHALMOLOGY_EMPTY_LIBRARY);
    const cosmeticMarkup = renderToStaticMarkup(
      <GettingStarted summary={withCosmetic} />
    );
    expect(cosmeticMarkup).toContain('data-empty-category="OPHTHALMOLOGY"');
    expect(cosmeticMarkup).toContain(
      'data-empty-category="COSMETIC_AESTHETIC"'
    );

    const withDental = setup({
      categories: ["DENTAL", "OPHTHALMOLOGY"],
      templates: [
        {
          id: "guide_tmpl_fictional_dental",
          title: "Fictional dental page",
          serviceCategory: "DENTAL",
          alreadyAdded: false,
        },
      ],
    });
    const dentalMarkup = renderToStaticMarkup(
      <GettingStarted summary={withDental} />
    );
    expect(dentalMarkup).toContain("Fictional dental page");
    expect(dentalMarkup).toContain('data-empty-category="OPHTHALMOLOGY"');
    expect(dentalMarkup).not.toContain(
      "No published template is available for these categories"
    );

    const allAuthored = setup({
      categories: ["ORAL_SURGERY", "PODIATRY", "DERMATOLOGY", "OPHTHALMOLOGY"],
    });
    expect(allAuthored.items.find((item) => item.id === "guide")?.detail).toBe(
      four
    );
    const allMarkup = renderToStaticMarkup(
      <GettingStarted summary={allAuthored} />
    );
    expect(allMarkup).toContain('data-empty-category="ORAL_SURGERY"');
    expect(allMarkup).toContain('data-empty-category="PODIATRY"');
    expect(allMarkup).toContain('data-empty-category="DERMATOLOGY"');
    expect(allMarkup).toContain('data-empty-category="OPHTHALMOLOGY"');

    const dentalOnly = setup({ categories: ["DENTAL"] });
    expect(JSON.stringify(dentalOnly)).not.toContain(
      OPHTHALMOLOGY_EMPTY_LIBRARY
    );
  });

  it("keeps the ophthalmology page on the approved pathway and disclosure", () => {
    expect(OPHTHALMOLOGY_LANDING.hero.h1).toBe(
      "Recovery guidance patients and carers can reopen."
    );
    expect(OPHTHALMOLOGY_LANDING.hero.body).toBe(
      "Share clinician-approved recovery and post-procedure instructions that patients and their carers can revisit, by link or QR code, with no app or patient login."
    );
    expect(DEFAULT_MARKETING_PAGE_SEO["/ophthalmology"]).toMatchObject({
      seoTitle: "Ophthalmology Patient Aftercare Software | River Aftercare",
      metaDescription:
        "Digital aftercare for ophthalmology practices. Share clinician-approved recovery guidance patients and carers can reopen by link or QR code.",
      ogImagePath: "/marketing/og/ophthalmology.png",
      index: true,
      lastModified: "2026-12-01",
    });
    expect(
      OPHTHALMOLOGY_LANDING.hero.panel.items.map((item) => item.title)
    ).toEqual([
      "Clinician approved",
      "Practice branded",
      "For patients and carers",
      "No app or login",
    ]);
    expect(
      OPHTHALMOLOGY_LANDING.hero.panel.items.map((item) => item.body)
    ).toEqual([
      "Recovery guidance your practice publishes",
      "Your clinic's name and contacts stay visible",
      "The same page can be opened again later",
      "The page opens in the browser",
    ]);
    const copy = JSON.stringify(OPHTHALMOLOGY_LANDING);
    expect(copy).toContain(ORAL_SURGERY_POSITIONING);
    expect(copy).toContain(OPHTHALMOLOGY_TEMPLATE_DISCLOSURE);
    expect(copy).toContain(
      "Start from the recovery instructions your ophthalmology practice has already approved."
    );
    expect(copy).not.toContain("Use an available");
    expect(copy).not.toContain("confirmed during onboarding");
    expect(copy).not.toMatch(/coming soon|will be available|template release/i);
    expect(copy).not.toContain("cataract-surgery-recovery");
    expect(copy).not.toContain("minor-eyelid-procedure");

    const resolved = resolveMarketingSeo({
      path: "/ophthalmology",
      origin: "https://riveraftercare.com.au",
    });
    expect(resolved.robots).toEqual({ index: true, follow: true });
    expect(resolved.canonicalUrl).toBe(
      "https://riveraftercare.com.au/ophthalmology"
    );
    expect(resolved.social.imagePath).toBe("/marketing/og/ophthalmology.png");
    expect(resolved.title).toBe(
      "Ophthalmology Patient Aftercare Software | River Aftercare"
    );
    const urls = buildMarketingSitemap({
      origin: "https://riveraftercare.com.au",
    }).map((entry) => entry.url);
    expect(urls).toContain("https://riveraftercare.com.au/ophthalmology");
    const ophthalmologyEntry = buildMarketingSitemap({
      origin: "https://riveraftercare.com.au",
    }).find((entry) => entry.url.endsWith("/ophthalmology"));
    expect(ophthalmologyEntry?.lastModified).toBe("2026-12-01");
    expect(ROBOTS_ALLOW_PUBLIC).toContain("/ophthalmology");
    expect(ROBOTS_DISALLOW_INTERNAL).toEqual(
      expect.arrayContaining(["/login", "/register", "/_sites", "/operator"])
    );
    const llms = buildLlmsTxt({
      identity: DEFAULT_PLATFORM_SEO,
      origin: "https://riveraftercare.com.au",
    });
    expect(llms).toContain("https://riveraftercare.com.au/ophthalmology");

    const held = withServiceCategoryFlags(
      "OPHTHALMOLOGY",
      { publiclyMarketed: false },
      () => {
        const seo = resolveMarketingSeo({
          path: "/ophthalmology",
          origin: "https://riveraftercare.com.au",
          page: {
            path: "/ophthalmology",
            seoTitle: "Override",
            metaDescription: "Override",
            ogTitle: null,
            ogDescription: null,
            ogImagePath: null,
            index: true,
            follow: true,
            updatedAt: null,
          },
        });
        const sitemap = buildMarketingSitemap({
          origin: "https://riveraftercare.com.au",
        }).map((entry) => entry.url);
        return { index: seo.robots.index, sitemap };
      }
    );
    expect(held.index).toBe(false);
    expect(held.sitemap).not.toContain(
      "https://riveraftercare.com.au/ophthalmology"
    );

    restoreEnv("NODE_ENV", "production");
    process.env.RIVER_MARKETING_SPECIALTY_PREVIEW = "1";
    expect(marketingSpecialtyPreviewEnabled()).toBe(false);
  });

  it("uses View plans and See how it works when registration is enabled", () => {
    process.env.REGISTRATION_ENABLED = "true";
    process.env.CARE_GUIDE_ROOT_DOMAIN = "localhost";
    const enabled = renderToStaticMarkup(
      <MarketingVerticalLanding
        content={OPHTHALMOLOGY_LANDING}
        staffHref="http://app.localhost:3000/login"
        demoHref="http://localhost:3000"
        jsonLd={{ "@context": "https://schema.org", "@graph": [] }}
      />
    );
    expect(enabled).toContain("View plans");
    expect(enabled).toContain("See how it works");
    expect(enabled).toContain('data-originating-specialty="ophthalmology"');
    expect(enabled).toContain('href="/pricing"');
    expect(enabled).not.toContain("Request a demo");
    expect(enabled).toContain(
      "Recovery guidance patients and carers can reopen."
    );
    expect(enabled).toContain(
      "How patients receive ophthalmology instructions"
    );
    expect(enabled).toContain("01");
    expect(enabled).toContain("04");
    expect(enabled).not.toContain("/marketing/iphone-frame.webp");
    expect(enabled).toContain(
      "Ready-made ophthalmology templates are not currently available."
    );
    expect(enabled).toContain(
      "Are ready-made ophthalmology templates available?"
    );
    expect(enabled).toContain("Your expertise. Your aftercare instructions.");
  });
});
