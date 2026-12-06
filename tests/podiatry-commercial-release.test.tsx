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
import {
  REGISTRATION_CATEGORY_INVALID_MESSAGE,
  validateRegistrationInput,
} from "@/lib/auth/registration-intent";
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
import { PODIATRY_LANDING } from "@/lib/marketing/specialty-landing-copy";
import { specialtyDirectory } from "@/lib/marketing/specialty-directory";
import {
  isPubliclyServedMarketingPath,
  marketingSpecialtyPreviewEnabled,
} from "@/lib/marketing/specialty-release";
import {
  DERMATOLOGY_EMPTY_LIBRARY,
  DERMATOLOGY_TEMPLATE_DISCLOSURE,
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
  marketingPageSeoFields,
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
    | "PODIATRY"
    | "PHYSIOTHERAPY"
    | "CHIROPRACTIC"
    | "DENTAL"
    | "DERMATOLOGY"
    | "ORAL_SURGERY"
    | "OPHTHALMOLOGY"
  >
) {
  return validateRegistrationInput({
    email: "harbour-foot@example.test",
    password: "registration-secret-1",
    ownerName: "Harbour Owner",
    practiceName: "Harbour Podiatry",
    slug: "harbour-foot",
    serviceCategories,
    commercialPlan: plan,
    billingInterval: interval,
  });
}

function setup(input: {
  categories: Array<
    | "PODIATRY"
    | "PHYSIOTHERAPY"
    | "CHIROPRACTIC"
    | "DENTAL"
    | "DERMATOLOGY"
    | "ORAL_SURGERY"
  >;
  templates?: Array<{
    id: string;
    title: string;
    serviceCategory: "PHYSIOTHERAPY" | "DENTAL" | "CHIROPRACTIC";
    alreadyAdded: boolean;
  }>;
}) {
  return deriveOwnerSetup({
    audience: "admin",
    profile: {
      displayName: "Harbour Podiatry",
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
    sitesHref: "/practice/sites/site_pod",
    templates: input.templates ?? [],
    guides: [],
    customGuidePermitted: true,
  });
}

describe("podiatry commercial release candidate", () => {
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

  it("enables podiatry beside the other released specialties", () => {
    expect(COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES).toEqual([...RELEASED]);
    expect(PUBLICLY_MARKETED_SERVICE_CATEGORIES).toEqual([...RELEASED]);
    expect(
      SERVICE_CATEGORY_CATALOGUE.find((item) => item.id === "PODIATRY")
    ).toMatchObject({
      commerciallySelectable: true,
      publiclyMarketed: true,
      group: "ALLIED_HEALTH",
    });
    expect(
      SERVICE_CATEGORY_CATALOGUE.find((item) => item.id === "OPHTHALMOLOGY")
    ).toMatchObject({
      commerciallySelectable: true,
      publiclyMarketed: true,
    });
    expect(isPubliclyServedMarketingPath("/podiatry")).toBe(true);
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
    expect(existsSync("public/marketing/og/podiatry.png")).toBe(true);
    expect(readFileSync("app/(marketing)/marketing.css", "utf8")).toContain(
      "--mk-specialty-podiatry-accent: light-dark(#6ec3c6, #90d3cf)"
    );
    expect(readFileSync("app/(marketing)/marketing.css", "utf8")).toContain(
      "--mk-specialty-podiatry-text: light-dark(#1e8188, #90d3cf)"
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
    expect(emptyLibraryNotice("PODIATRY")).toBe(PODIATRY_EMPTY_LIBRARY);
    expect(emptyLibraryNotice("PHYSIOTHERAPY")).toBeNull();
    expect(emptyLibraryNotice("CHIROPRACTIC")).toBeNull();
    expect(emptyLibraryNotice("DENTAL")).toBeNull();
    expect(
      withServiceCategoryFlags(
        "OPHTHALMOLOGY",
        { commerciallySelectable: false },
        () => mergeSiteServiceCategoryEdit([], ["OPHTHALMOLOGY"])
      )
    ).toEqual({
      ok: true,
      categories: ["OPHTHALMOLOGY"],
    });
    expect(mergeSiteServiceCategoryEdit([], ["OPHTHALMOLOGY"])).toEqual({
      ok: true,
      categories: [],
    });
    expect(mergeSiteServiceCategoryEdit([], ["PODIATRY"])).toEqual({
      ok: true,
      categories: [],
    });
  });

  it("accepts podiatry registration for each Essential and Practice interval", () => {
    for (const plan of ["ESSENTIAL", "PRACTICE"] as const) {
      for (const interval of ["MONTHLY", "YEARLY"] as const) {
        const result = registration(plan, interval, ["PODIATRY"]);
        expect(result.ok).toBe(true);
        if (result.ok) {
          expect(result.value.serviceCategories).toEqual(["PODIATRY"]);
          expect(result.value.commercialPlan).toBe(plan);
          expect(result.value.billingInterval).toBe(interval);
        }
      }
    }
    const mixed = registration("PRACTICE", "YEARLY", [
      "PODIATRY",
      "PHYSIOTHERAPY",
      "DERMATOLOGY",
    ]);
    expect(mixed.ok).toBe(true);
    if (mixed.ok) {
      expect(mixed.value.serviceCategories).toEqual([
        "PHYSIOTHERAPY",
        "PODIATRY",
        "DERMATOLOGY",
      ]);
    }
    expect(registration("ESSENTIAL", "MONTHLY", ["OPHTHALMOLOGY"]).ok).toBe(
      true
    );
    expect(
      withServiceCategoryFlags(
        "OPHTHALMOLOGY",
        { commerciallySelectable: false },
        () => registration("ESSENTIAL", "MONTHLY", ["OPHTHALMOLOGY"])
      )
    ).toEqual({
      ok: false,
      error: {
        status: "invalid",
        field: "serviceCategories",
        message: REGISTRATION_CATEGORY_INVALID_MESSAGE,
      },
    });
    expect(parseOriginatingSpecialty("podiatry")).toBe("podiatry");
    expect(parseOriginatingSpecialty("ophthalmology")).toBe("ophthalmology");
    expect(parseOriginatingSpecialty("dermatology")).toBe("dermatology");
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
    expect(live.groups.every((group) => group.items.length > 0)).toBe(true);
    expect(live.items.map((item) => item.href)).toContain("/ophthalmology");
  });

  it("names only the practitioner-authored specialties a clinic selected", () => {
    expect(templateAvailabilityDisclosures(["PODIATRY"])).toEqual([
      PODIATRY_TEMPLATE_DISCLOSURE,
    ]);
    expect(
      templateAvailabilityDisclosures(["PODIATRY", "PHYSIOTHERAPY"])
    ).toEqual([PODIATRY_TEMPLATE_DISCLOSURE]);
    expect(
      templateAvailabilityDisclosures(["PODIATRY", "CHIROPRACTIC"])
    ).toEqual([PODIATRY_TEMPLATE_DISCLOSURE]);
    expect(templateAvailabilityDisclosures(["PODIATRY", "DENTAL"])).toEqual([
      PODIATRY_TEMPLATE_DISCLOSURE,
    ]);
    expect(
      templateAvailabilityDisclosures(["PODIATRY", "DERMATOLOGY"])
    ).toEqual([PODIATRY_TEMPLATE_DISCLOSURE, DERMATOLOGY_TEMPLATE_DISCLOSURE]);
    expect(
      templateAvailabilityDisclosures([
        "ORAL_SURGERY",
        "PODIATRY",
        "DERMATOLOGY",
      ])
    ).toEqual([
      ORAL_SURGERY_TEMPLATE_DISCLOSURE,
      PODIATRY_TEMPLATE_DISCLOSURE,
      DERMATOLOGY_TEMPLATE_DISCLOSURE,
    ]);
    expect(
      templateAvailabilityDisclosures(["DENTAL", "PHYSIOTHERAPY"])
    ).toEqual([]);
    expect(PODIATRY_TEMPLATE_DISCLOSURE).not.toMatch(
      /coming soon|will be available|template release|20\d{2}/i
    );
    expect(ORAL_SURGERY_TEMPLATE_DISCLOSURE).toContain(
      "Ready-made oral surgery templates are not currently available."
    );
    expect(DERMATOLOGY_TEMPLATE_DISCLOSURE).toContain(
      "Ready-made dermatology templates are not currently available."
    );

    expect(practitionerAuthoredLibraryDetail(["PODIATRY"])).toBe(
      PODIATRY_EMPTY_LIBRARY
    );
    expect(
      practitionerAuthoredLibraryDetail([
        "DERMATOLOGY",
        "PODIATRY",
        "ORAL_SURGERY",
      ])
    ).toBe(
      `${ORAL_SURGERY_EMPTY_LIBRARY} ${PODIATRY_EMPTY_LIBRARY} ${DERMATOLOGY_EMPTY_LIBRARY}`
    );
    expect(
      practitionerAuthoredLibraryDetail(["PODIATRY", "PHYSIOTHERAPY"])
    ).toBeNull();
    expect(
      practitionerAuthoredLibraryDetail(["PODIATRY", "DENTAL"])
    ).toBeNull();
    expect(practitionerAuthoredLibraryDetail(["DENTAL"])).toBeNull();

    const only = setup({ categories: ["PODIATRY"] });
    expect(only.items.find((item) => item.id === "guide")?.detail).toBe(
      PODIATRY_EMPTY_LIBRARY
    );
    expect(JSON.stringify(only)).not.toContain(ORAL_SURGERY_EMPTY_LIBRARY);
    expect(JSON.stringify(only)).not.toContain(DERMATOLOGY_EMPTY_LIBRARY);

    const withPhysio = setup({
      categories: ["PHYSIOTHERAPY", "PODIATRY"],
      templates: [
        {
          id: "guide_tmpl_fictional_physio",
          title: "Fictional physiotherapy page",
          serviceCategory: "PHYSIOTHERAPY",
          alreadyAdded: false,
        },
      ],
    });
    expect(withPhysio.items.find((item) => item.id === "guide")?.detail).toBe(
      "One published template matches this clinic. Create a guide when you choose it."
    );
    const physioMarkup = renderToStaticMarkup(
      <GettingStarted summary={withPhysio} />
    );
    expect(physioMarkup).toContain("Fictional physiotherapy page");
    expect(physioMarkup).toContain(
      "Ready-made podiatry templates are not currently available."
    );
    expect(physioMarkup).toContain('data-empty-category="PODIATRY"');
    expect(physioMarkup).not.toContain(
      "No published template is available for these categories"
    );
    expect(physioMarkup).not.toContain(DERMATOLOGY_EMPTY_LIBRARY);

    const dentalOnly = setup({
      categories: ["DENTAL"],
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
      <GettingStarted summary={dentalOnly} />
    );
    expect(dentalMarkup).toContain("Fictional dental page");
    expect(dentalMarkup).not.toContain("podiatry");
    expect(dentalMarkup).not.toContain(PODIATRY_EMPTY_LIBRARY);
  });

  it("keeps the podiatry page on the approved pathway and practitioner-authored disclosure", () => {
    expect(PODIATRY_LANDING.hero.h1).toBe(
      "Home-care guidance that stays available between appointments."
    );
    expect(PODIATRY_LANDING.hero.body).toBe(
      "Share clinic-branded post-treatment, foot-care and home-care guidance that patients can revisit between appointments, by link or QR code, with no app or patient login."
    );
    expect(DEFAULT_MARKETING_PAGE_SEO["/podiatry"]).toMatchObject({
      seoTitle: "Podiatry Patient Aftercare Software | River Aftercare",
      metaDescription:
        "Digital aftercare for podiatry practices. Share clinic-branded post-treatment and home-care guidance patients can revisit between appointments.",
      ogImagePath: "/marketing/og/podiatry.png",
      index: true,
      lastModified: "2026-12-06",
    });
    expect(PODIATRY_LANDING.hero.panel.items.map((item) => item.title)).toEqual(
      [
        "Clinic approved",
        "Practice branded",
        "Between appointments",
        "No app or login",
      ]
    );
    expect(PODIATRY_LANDING.hero.panel.items.map((item) => item.body)).toEqual([
      "Guidance your podiatry practice publishes",
      "Your logo and wording stay on the page",
      "Patients reopen the same link when they need it",
      "The page opens in the browser",
    ]);
    const copy = JSON.stringify(PODIATRY_LANDING);
    expect(copy).toContain(ORAL_SURGERY_POSITIONING);
    expect(copy).toContain(PODIATRY_TEMPLATE_DISCLOSURE);
    expect(copy).toContain(
      "Start from the home-care instructions your podiatry practice has already approved."
    );
    expect(copy).not.toContain("Use an available");
    expect(copy).not.toContain("confirmed during onboarding");
    expect(copy).not.toMatch(/coming soon|will be available|template release/i);
    expect(copy).not.toContain("ingrown-toenail-procedure");
    expect(copy).not.toContain("orthotic-home-care");
    expect(copy).not.toContain(ORAL_SURGERY_TEMPLATE_DISCLOSURE);
    expect(copy).not.toContain(DERMATOLOGY_TEMPLATE_DISCLOSURE);

    const resolved = resolveMarketingSeo({
      path: "/podiatry",
      origin: "https://riveraftercare.com.au",
    });
    expect(resolved.robots).toEqual({ index: true, follow: true });
    expect(resolved.canonicalUrl).toBe(
      "https://riveraftercare.com.au/podiatry"
    );
    expect(resolved.social.imagePath).toBe("/marketing/og/podiatry.png");
    expect(resolved.title).toBe(
      "Podiatry Patient Aftercare Software | River Aftercare"
    );

    const held = withServiceCategoryFlags(
      "OPHTHALMOLOGY",
      { publiclyMarketed: false },
      () =>
        resolveMarketingSeo({
          path: "/ophthalmology",
          origin: "https://riveraftercare.com.au",
          page: {
            path: "/ophthalmology",
            ...marketingPageSeoFields("/ophthalmology"),
            index: true,
            follow: true,
            updatedAt: null,
          },
        })
    );
    expect(held.robots.index).toBe(false);
    const urls = buildMarketingSitemap({
      origin: "https://riveraftercare.com.au",
    }).map((entry) => entry.url);
    expect(urls).toContain("https://riveraftercare.com.au/podiatry");
    expect(urls).toContain("https://riveraftercare.com.au/ophthalmology");
    expect(ROBOTS_ALLOW_PUBLIC).toContain("/podiatry");
    expect(ROBOTS_ALLOW_PUBLIC).toContain("/ophthalmology");
    expect(ROBOTS_DISALLOW_INTERNAL).toEqual(
      expect.arrayContaining(["/login", "/register", "/_sites", "/operator"])
    );
    const llms = buildLlmsTxt({
      identity: DEFAULT_PLATFORM_SEO,
      origin: "https://riveraftercare.com.au",
    });
    expect(llms).toContain("https://riveraftercare.com.au/podiatry");
    expect(llms).toContain("https://riveraftercare.com.au/ophthalmology");

    restoreEnv("NODE_ENV", "production");
    process.env.RIVER_MARKETING_SPECIALTY_PREVIEW = "1";
    expect(marketingSpecialtyPreviewEnabled()).toBe(false);
    expect(isPubliclyServedMarketingPath("/ophthalmology")).toBe(true);
  });

  it("uses View plans and See how it works when registration is enabled", () => {
    process.env.REGISTRATION_ENABLED = "true";
    process.env.CARE_GUIDE_ROOT_DOMAIN = "localhost";
    const enabled = renderToStaticMarkup(
      <MarketingVerticalLanding
        content={PODIATRY_LANDING}
        staffHref="http://app.localhost:3000/login"
        demoHref="http://localhost:3000"
        jsonLd={{ "@context": "https://schema.org", "@graph": [] }}
      />
    );
    expect(enabled).toContain("View plans");
    expect(enabled).toContain("See how it works");
    expect(enabled).toContain('data-originating-specialty="podiatry"');
    expect(enabled).toContain('href="/pricing"');
    expect(enabled).not.toContain("Request a demo");
    expect(enabled).toContain(
      "Home-care guidance that stays available between appointments."
    );
    expect(enabled).toContain("How patients receive podiatry guidance");
    expect(enabled).toContain("01");
    expect(enabled).toContain("04");
    expect(enabled).not.toContain("/marketing/iphone-frame.webp");
    expect(enabled).toContain(
      "Ready-made podiatry templates are not currently available."
    );
    expect(enabled).toContain("Are ready-made podiatry templates available?");
    expect(enabled).toContain("Your expertise. Your aftercare instructions.");
  });
});
