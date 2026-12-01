import { existsSync, readFileSync, readdirSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { GettingStarted } from "@/app/(staff)/(clinic-portal)/dashboard/getting-started";
import { MarketingVerticalLanding } from "@/app/(marketing)/components/marketing-vertical-landing";
import {
  COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES,
  PUBLICLY_MARKETED_SERVICE_CATEGORIES,
  SERVICE_CATEGORY_CATALOGUE,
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
import {
  ORAL_SURGERY_EMPTY_LIBRARY,
  ORAL_SURGERY_TEMPLATE_DISCLOSURE,
} from "@/lib/marketing/oral-surgery-availability";
import { DERMATOLOGY_LANDING } from "@/lib/marketing/specialty-landing-copy";
import { specialtyDirectory } from "@/lib/marketing/specialty-directory";
import {
  isPubliclyServedMarketingPath,
  marketingSpecialtyPreviewEnabled,
} from "@/lib/marketing/specialty-release";
import {
  DERMATOLOGY_EMPTY_LIBRARY,
  DERMATOLOGY_TEMPLATE_DISCLOSURE,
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
    "DERMATOLOGY" | "ORAL_SURGERY" | "DENTAL" | "PODIATRY" | "OPHTHALMOLOGY"
  >
) {
  return validateRegistrationInput({
    email: "north-derm@example.test",
    password: "registration-secret-1",
    ownerName: "North Owner",
    practiceName: "North Dermatology",
    slug: "north-derm",
    serviceCategories,
    commercialPlan: plan,
    billingInterval: interval,
  });
}

function setup(input: {
  categories: Array<"DENTAL" | "ORAL_SURGERY" | "DERMATOLOGY" | "CHIROPRACTIC">;
  templates?: Array<{
    id: string;
    title: string;
    serviceCategory: "DENTAL" | "DERMATOLOGY";
    alreadyAdded: boolean;
  }>;
  customGuidePermitted?: boolean;
}) {
  return deriveOwnerSetup({
    audience: "admin",
    profile: {
      displayName: "North Dermatology",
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
    sitesHref: "/practice/sites/site_derm",
    templates: input.templates ?? [],
    guides: [],
    customGuidePermitted: input.customGuidePermitted ?? true,
  });
}

describe("dermatology commercial release candidate", () => {
  const previousRegistration = process.env.REGISTRATION_ENABLED;
  const previousRoot = process.env.CARE_GUIDE_ROOT_DOMAIN;
  const previousNodeEnv = process.env.NODE_ENV;
  const previousPreview = process.env.RIVER_MARKETING_SPECIALTY_PREVIEW;

  afterEach(() => {
    if (previousRegistration === undefined) {
      delete process.env.REGISTRATION_ENABLED;
    } else {
      process.env.REGISTRATION_ENABLED = previousRegistration;
    }
    if (previousRoot === undefined) {
      delete process.env.CARE_GUIDE_ROOT_DOMAIN;
    } else {
      process.env.CARE_GUIDE_ROOT_DOMAIN = previousRoot;
    }
    restoreEnv("NODE_ENV", previousNodeEnv);
    if (previousPreview === undefined) {
      delete process.env.RIVER_MARKETING_SPECIALTY_PREVIEW;
    } else {
      process.env.RIVER_MARKETING_SPECIALTY_PREVIEW = previousPreview;
    }
  });

  it("enables dermatology beside the five released specialties", () => {
    expect(COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES).toEqual([...RELEASED]);
    expect(PUBLICLY_MARKETED_SERVICE_CATEGORIES).toEqual([...RELEASED]);
    expect(
      SERVICE_CATEGORY_CATALOGUE.find((item) => item.id === "DERMATOLOGY")
    ).toMatchObject({
      commerciallySelectable: true,
      publiclyMarketed: true,
    });
    expect(
      SERVICE_CATEGORY_CATALOGUE.find((item) => item.id === "PODIATRY")
    ).toMatchObject({
      commerciallySelectable: true,
      publiclyMarketed: true,
    });
    expect(isPubliclyServedMarketingPath("/podiatry")).toBe(true);
    expect(
      SERVICE_CATEGORY_CATALOGUE.find((item) => item.id === "OPHTHALMOLOGY")
    ).toMatchObject({
      commerciallySelectable: true,
      publiclyMarketed: true,
    });
    expect(isPubliclyServedMarketingPath("/ophthalmology")).toBe(true);
    expect(isPubliclyServedMarketingPath("/dermatology")).toBe(true);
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
    expect(existsSync("public/marketing/og/dermatology.png")).toBe(true);
    expect(readFileSync("app/(marketing)/marketing.css", "utf8")).toContain(
      "--mk-specialty-derm-accent: light-dark(#337ba8, #5e9ec4)"
    );
    expect(CATALOGUE_TRIAL_PERIOD_DAYS).toBe(14);
    expect(ESSENTIAL_CUSTOM_GUIDE_LIMIT).toBe(2);
    expect(ESSENTIAL_TEMPLATE_ADAPTATION_LIMIT).toBe(2);
    expect(ESSENTIAL_COMBINED_GUIDE_LIMIT).toBe(4);
    expect(PRACTICE_CUSTOM_GUIDE_LIMIT).toBe(30);
    expect(PRACTICE_TEMPLATE_ADAPTATION_LIMIT).toBe(30);
    expect(PRACTICE_COMBINED_GUIDE_LIMIT).toBe(40);
    expect(readFileSync("lib/billing/checkout.ts", "utf8")).toContain(
      'payment_method_collection: "always"'
    );
    expect(PRACTITIONER_AUTHORED_SPECIALTIES).toEqual([
      "ORAL_SURGERY",
      "PODIATRY",
      "DERMATOLOGY",
      "OPHTHALMOLOGY",
    ]);
    expect(emptyLibraryNotice("PHYSIOTHERAPY")).toBeNull();
    expect(emptyLibraryNotice("DENTAL")).toBeNull();
    expect(emptyLibraryNotice("DERMATOLOGY")).toBe(DERMATOLOGY_EMPTY_LIBRARY);
  });

  it("accepts dermatology registration for each Essential and Practice interval", () => {
    for (const plan of ["ESSENTIAL", "PRACTICE"] as const) {
      for (const interval of ["MONTHLY", "YEARLY"] as const) {
        const result = registration(plan, interval, ["DERMATOLOGY"]);
        expect(result.ok).toBe(true);
        if (result.ok) {
          expect(result.value.serviceCategories).toEqual(["DERMATOLOGY"]);
          expect(result.value.commercialPlan).toBe(plan);
          expect(result.value.billingInterval).toBe(interval);
        }
      }
    }
    const both = registration("PRACTICE", "YEARLY", [
      "DERMATOLOGY",
      "ORAL_SURGERY",
    ]);
    expect(both.ok).toBe(true);
    if (both.ok) {
      expect(both.value.serviceCategories).toEqual([
        "ORAL_SURGERY",
        "DERMATOLOGY",
      ]);
    }
    expect(registration("ESSENTIAL", "MONTHLY", ["PODIATRY"]).ok).toBe(true);
    expect(registration("ESSENTIAL", "MONTHLY", ["OPHTHALMOLOGY"]).ok).toBe(
      true
    );
    expect(
      withServiceCategoryFlags(
        "OPHTHALMOLOGY",
        { commerciallySelectable: false, publiclyMarketed: false },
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
    expect(parseOriginatingSpecialty("dermatology")).toBe("dermatology");
    expect(parseOriginatingSpecialty("podiatry")).toBe("podiatry");
    expect(parseOriginatingSpecialty("ophthalmology")).toBe("ophthalmology");
    expect(parseOriginatingSpecialty("oral-surgery")).toBe("oral-surgery");
  });

  it("uses the eight-specialty column layout", () => {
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
    expect(live.items.map((item) => item.href)).toContain("/podiatry");
    expect(live.items.map((item) => item.href)).toContain("/ophthalmology");
  });

  it("discloses only the selected specialties that have no ready-made templates", () => {
    expect(templateAvailabilityDisclosures(["DERMATOLOGY"])).toEqual([
      DERMATOLOGY_TEMPLATE_DISCLOSURE,
    ]);
    expect(templateAvailabilityDisclosures(["ORAL_SURGERY"])).toEqual([
      ORAL_SURGERY_TEMPLATE_DISCLOSURE,
    ]);
    expect(
      templateAvailabilityDisclosures(["DERMATOLOGY", "ORAL_SURGERY", "DENTAL"])
    ).toEqual([
      ORAL_SURGERY_TEMPLATE_DISCLOSURE,
      DERMATOLOGY_TEMPLATE_DISCLOSURE,
    ]);
    expect(
      templateAvailabilityDisclosures(["DENTAL", "PHYSIOTHERAPY"])
    ).toEqual([]);
    expect(DERMATOLOGY_TEMPLATE_DISCLOSURE).not.toMatch(
      /coming soon|will be available|template release|20\d{2}/i
    );
    expect(practitionerAuthoredLibraryDetail(["DERMATOLOGY"])).toBe(
      DERMATOLOGY_EMPTY_LIBRARY
    );
    expect(practitionerAuthoredLibraryDetail(["ORAL_SURGERY"])).toBe(
      ORAL_SURGERY_EMPTY_LIBRARY
    );
    expect(
      practitionerAuthoredLibraryDetail(["DERMATOLOGY", "ORAL_SURGERY"])
    ).toBe(`${ORAL_SURGERY_EMPTY_LIBRARY} ${DERMATOLOGY_EMPTY_LIBRARY}`);
    expect(
      practitionerAuthoredLibraryDetail(["DENTAL", "DERMATOLOGY"])
    ).toBeNull();
    expect(practitionerAuthoredLibraryDetail(["DENTAL"])).toBeNull();

    const dermatologyOnly = setup({ categories: ["DERMATOLOGY"] });
    expect(
      dermatologyOnly.items.find((item) => item.id === "guide")?.detail
    ).toBe(DERMATOLOGY_EMPTY_LIBRARY);
    expect(JSON.stringify(dermatologyOnly)).not.toContain(
      ORAL_SURGERY_EMPTY_LIBRARY
    );

    const oralOnly = setup({ categories: ["ORAL_SURGERY"] });
    expect(oralOnly.items.find((item) => item.id === "guide")?.detail).toBe(
      ORAL_SURGERY_EMPTY_LIBRARY
    );
    expect(JSON.stringify(oralOnly)).not.toContain("dermatology");

    const both = setup({ categories: ["ORAL_SURGERY", "DERMATOLOGY"] });
    expect(both.items.find((item) => item.id === "guide")?.detail).toBe(
      `${ORAL_SURGERY_EMPTY_LIBRARY} ${DERMATOLOGY_EMPTY_LIBRARY}`
    );

    const dentalOnly = setup({ categories: ["DENTAL"] });
    expect(dentalOnly.items.find((item) => item.id === "guide")?.detail).toBe(
      "No published template is available for Dental. Create a custom guide. The clinic writes that clinical content."
    );
    expect(JSON.stringify(dentalOnly)).not.toContain("dermatology");

    const mixed = setup({
      categories: ["DENTAL", "DERMATOLOGY"],
      templates: [
        {
          id: "guide_tmpl_fictional_dental",
          title: "Fictional dental page",
          serviceCategory: "DENTAL",
          alreadyAdded: false,
        },
      ],
    });
    expect(mixed.items.find((item) => item.id === "guide")?.detail).toBe(
      "One published template matches this clinic. Create a guide when you choose it."
    );
    const mixedMarkup = renderToStaticMarkup(
      <GettingStarted summary={mixed} />
    );
    expect(mixedMarkup).toContain("Fictional dental page");
    expect(mixedMarkup).toContain(
      "Ready-made dermatology templates are not currently available."
    );
    expect(mixedMarkup).toContain('data-empty-category="DERMATOLOGY"');
    expect(mixedMarkup).not.toContain(
      "No published template is available for these categories"
    );
    expect(mixedMarkup).not.toContain(ORAL_SURGERY_EMPTY_LIBRARY);
    expect(mixedMarkup).toContain('data-empty-category="DERMATOLOGY"');

    const blocked = setup({
      categories: ["DERMATOLOGY"],
      customGuidePermitted: false,
    });
    expect(blocked.items.find((item) => item.id === "guide")?.detail).toMatch(
      /Dermatology/
    );
    expect(blocked.items.find((item) => item.id === "guide")?.detail).toMatch(
      /no custom-guide place/i
    );
    expect(blocked.items.find((item) => item.id === "guide")?.detail).not.toBe(
      DERMATOLOGY_EMPTY_LIBRARY
    );
  });

  it("keeps the dermatology page on practitioner-authored publishing", () => {
    expect(DERMATOLOGY_LANDING.hero.h1).toBe(
      "Clear guidance after skin procedures, in the practice's own brand."
    );
    expect(DEFAULT_MARKETING_PAGE_SEO["/dermatology"]).toMatchObject({
      seoTitle: "Dermatology Aftercare Software | River Aftercare",
      metaDescription:
        "Digital aftercare for dermatology practices. Share clinic-approved guidance after skin procedures that patients can reopen by link or QR code.",
      ogImagePath: "/marketing/og/dermatology.png",
      index: true,
      lastModified: "2026-11-30",
    });
    expect(
      DERMATOLOGY_LANDING.hero.panel.items.map((item) => item.title)
    ).toEqual([
      "Clinic approved",
      "Practice branded",
      "Reopen when needed",
      "No app or login",
    ]);
    expect(
      DERMATOLOGY_LANDING.hero.panel.items.map((item) => item.body)
    ).toEqual([
      "Procedure guidance your practice publishes",
      "Your identity stays with the instructions",
      "The same link, after the patient has left",
      "The page opens in the browser",
    ]);
    const copy = JSON.stringify(DERMATOLOGY_LANDING);
    expect(copy).toContain(DERMATOLOGY_TEMPLATE_DISCLOSURE);
    expect(copy).toContain(
      "Start from the procedure instructions your dermatology practice has already approved."
    );
    expect(copy).not.toContain("Use an available");
    expect(copy).not.toContain("confirmed during onboarding");
    expect(copy).not.toMatch(/coming soon|will be available|template release/i);
    expect(copy).not.toContain("punch-biopsy-skin-lesion");
    expect(copy).not.toContain("skin-lesion-excision");
    expect(copy).not.toContain(ORAL_SURGERY_TEMPLATE_DISCLOSURE);

    const resolved = resolveMarketingSeo({
      path: "/dermatology",
      origin: "https://riveraftercare.com.au",
    });
    expect(resolved.robots).toEqual({ index: true, follow: true });
    expect(resolved.canonicalUrl).toBe(
      "https://riveraftercare.com.au/dermatology"
    );
    expect(resolved.social.imagePath).toBe("/marketing/og/dermatology.png");
    expect(resolved.title).toBe(
      "Dermatology Aftercare Software | River Aftercare"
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

    expect(ROBOTS_ALLOW_PUBLIC).toContain("/dermatology");
    expect(ROBOTS_ALLOW_PUBLIC).toContain("/podiatry");
    expect(ROBOTS_ALLOW_PUBLIC).toContain("/ophthalmology");
    expect(ROBOTS_DISALLOW_INTERNAL).toEqual(
      expect.arrayContaining(["/login", "/register", "/_sites"])
    );
    const llms = buildLlmsTxt({
      identity: DEFAULT_PLATFORM_SEO,
      origin: "https://riveraftercare.com.au",
    });
    expect(llms).toContain("https://riveraftercare.com.au/dermatology");
    expect(llms).toContain("https://riveraftercare.com.au/podiatry");
    expect(llms).toContain("https://riveraftercare.com.au/ophthalmology");

    restoreEnv("NODE_ENV", "production");
    process.env.RIVER_MARKETING_SPECIALTY_PREVIEW = "1";
    expect(marketingSpecialtyPreviewEnabled()).toBe(false);
  });

  it("uses View plans and See how it works when registration is enabled", () => {
    process.env.REGISTRATION_ENABLED = "true";
    process.env.CARE_GUIDE_ROOT_DOMAIN = "localhost";
    const enabled = renderToStaticMarkup(
      <MarketingVerticalLanding
        content={DERMATOLOGY_LANDING}
        staffHref="http://app.localhost:3000/login"
        demoHref="http://localhost:3000"
        jsonLd={{ "@context": "https://schema.org", "@graph": [] }}
      />
    );
    expect(enabled).toContain("View plans");
    expect(enabled).toContain("See how it works");
    expect(enabled).toContain('data-originating-specialty="dermatology"');
    expect(enabled).toContain('href="/pricing"');
    expect(enabled).not.toContain("Request a demo");
    expect(enabled).toContain(
      "Clear guidance after skin procedures, in the practice"
    );
    expect(enabled).toContain("own brand.");
    expect(enabled).toContain("How patients receive dermatology instructions");
    expect(enabled).toContain("01");
    expect(enabled).toContain("04");
    expect(enabled).not.toContain("/marketing/iphone-frame.webp");
    expect(enabled).toContain(
      "Ready-made dermatology templates are not currently available."
    );
    expect(enabled).toContain(
      "Are ready-made dermatology templates available?"
    );
  });
});
