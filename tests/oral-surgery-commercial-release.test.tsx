import { readFileSync, readdirSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { MarketingVerticalLanding } from "@/app/(marketing)/components/marketing-vertical-landing";
import {
  COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES,
  PUBLICLY_MARKETED_SERVICE_CATEGORIES,
  SERVICE_CATEGORY_CATALOGUE,
} from "@/lib/aftercare/service-category";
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
import { CATALOGUE_TRIAL_PERIOD_DAYS } from "@/lib/billing/trial";
import { parseOriginatingSpecialty } from "@/lib/marketing/originating-specialty";
import { usesClassicClinicsHubCopy } from "@/lib/marketing/clinics-hub";
import {
  ORAL_SURGERY_EMPTY_LIBRARY,
  ORAL_SURGERY_POSITIONING,
  ORAL_SURGERY_TEMPLATE_DISCLOSURE,
} from "@/lib/marketing/oral-surgery-availability";
import { ORAL_SURGERY_LANDING } from "@/lib/marketing/specialty-landing-copy";
import { marketingCanonicalUrl } from "@/lib/seo/resolve-marketing-seo";
import { specialtyDirectory } from "@/lib/marketing/specialty-directory";
import {
  REGISTRATION_CATEGORY_INVALID_MESSAGE,
  validateRegistrationInput,
} from "@/lib/auth/registration-intent";
import { DEFAULT_MARKETING_PAGE_SEO } from "@/lib/seo/defaults";
import { withServiceCategoryFlags } from "./helpers/service-category-flag-fixture";

const HELD_CLINICAL_WORDS =
  /biopsy|implant|toenail|orthotic|excision|cataract|eyelid|oral-soft-tissue|dental-implant/;

const ORIGINAL_FOUR = [
  "DENTAL",
  "PHYSIOTHERAPY",
  "CHIROPRACTIC",
  "COSMETIC_AESTHETIC",
] as const;

const FIVE = [
  "DENTAL",
  "ORAL_SURGERY",
  "PHYSIOTHERAPY",
  "CHIROPRACTIC",
  "COSMETIC_AESTHETIC",
] as const;

const EIGHT = [
  "DENTAL",
  "ORAL_SURGERY",
  "PHYSIOTHERAPY",
  "CHIROPRACTIC",
  "PODIATRY",
  "COSMETIC_AESTHETIC",
  "DERMATOLOGY",
  "OPHTHALMOLOGY",
] as const;

function catalogueWith(
  id: "ORAL_SURGERY",
  flags: { commerciallySelectable: boolean; publiclyMarketed: boolean }
) {
  return SERVICE_CATEGORY_CATALOGUE.map((item) =>
    item.id === id ? { ...item, ...flags } : item
  );
}

function registration(
  plan: "ESSENTIAL" | "PRACTICE",
  interval: "MONTHLY" | "YEARLY"
) {
  return validateRegistrationInput({
    email: "harbour-oral@example.test",
    password: "registration-secret-1",
    ownerName: "Harbour Owner",
    practiceName: "Harbour Oral Surgery",
    slug: "harbour-oral",
    serviceCategories: ["ORAL_SURGERY"],
    commercialPlan: plan,
    billingInterval: interval,
  });
}

describe("oral surgery commercial release candidate", () => {
  const previousRegistration = process.env.REGISTRATION_ENABLED;
  const previousRoot = process.env.CARE_GUIDE_ROOT_DOMAIN;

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
  });

  it("enables oral surgery and keeps the other release safeguards in place", () => {
    expect(COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES).toEqual([...EIGHT]);
    expect(PUBLICLY_MARKETED_SERVICE_CATEGORIES).toEqual([...EIGHT]);
    expect(
      SERVICE_CATEGORY_CATALOGUE.find((item) => item.id === "ORAL_SURGERY")
    ).toMatchObject({
      commerciallySelectable: true,
      publiclyMarketed: true,
    });
    expect(
      SERVICE_CATEGORY_CATALOGUE.find((item) => item.id === "OPHTHALMOLOGY")
    ).toMatchObject({
      commerciallySelectable: true,
      publiclyMarketed: true,
    });
    for (const id of ORIGINAL_FOUR) {
      expect(
        SERVICE_CATEGORY_CATALOGUE.find((item) => item.id === id)
      ).toMatchObject({
        commerciallySelectable: true,
        publiclyMarketed: true,
      });
    }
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
  });

  it("accepts oral surgery registration for each Essential and Practice interval", () => {
    for (const plan of ["ESSENTIAL", "PRACTICE"] as const) {
      for (const interval of ["MONTHLY", "YEARLY"] as const) {
        const result = registration(plan, interval);
        expect(result.ok).toBe(true);
        if (result.ok) {
          expect(result.value.serviceCategories).toEqual(["ORAL_SURGERY"]);
          expect(result.value.commercialPlan).toBe(plan);
          expect(result.value.billingInterval).toBe(interval);
        }
      }
    }
    expect(
      validateRegistrationInput({
        email: "harbour-oral@example.test",
        password: "registration-secret-1",
        ownerName: "Harbour Owner",
        practiceName: "Harbour Oral Surgery",
        slug: "harbour-oral",
        serviceCategories: ["OPHTHALMOLOGY"],
        commercialPlan: "ESSENTIAL",
        billingInterval: "MONTHLY",
      }).ok
    ).toBe(true);
    expect(parseOriginatingSpecialty("oral-surgery")).toBe("oral-surgery");
    expect(parseOriginatingSpecialty("podiatry")).toBe("podiatry");
    expect(parseOriginatingSpecialty("ophthalmology")).toBe("ophthalmology");
    expect(parseOriginatingSpecialty("dental")).toBe("dental");
    expect(parseOriginatingSpecialty("not-a-specialty")).toBeNull();
    const disabled = withServiceCategoryFlags(
      "OPHTHALMOLOGY",
      { commerciallySelectable: false, publiclyMarketed: false },
      () =>
        validateRegistrationInput({
          email: "harbour-oral@example.test",
          password: "registration-secret-1",
          ownerName: "Harbour Owner",
          practiceName: "Harbour Oral Surgery",
          slug: "harbour-oral",
          serviceCategories: ["OPHTHALMOLOGY"],
          commercialPlan: "ESSENTIAL",
          billingInterval: "MONTHLY",
        })
    );
    expect(disabled).toEqual({
      ok: false,
      error: {
        status: "invalid",
        field: "serviceCategories",
        message: REGISTRATION_CATEGORY_INVALID_MESSAGE,
      },
    });
    expect(
      withServiceCategoryFlags(
        "OPHTHALMOLOGY",
        { publiclyMarketed: false },
        () => parseOriginatingSpecialty("ophthalmology")
      )
    ).toBeNull();
  });

  it("describes the four release combinations and the five-specialty layout", () => {
    const hidden = specialtyDirectory(
      "/",
      "public",
      catalogueWith("ORAL_SURGERY", {
        commerciallySelectable: false,
        publiclyMarketed: false,
      })
    );
    expect(hidden.items.map((item) => item.href)).not.toContain(
      "/oral-surgery"
    );

    const selectableOnly = specialtyDirectory(
      "/",
      "public",
      catalogueWith("ORAL_SURGERY", {
        commerciallySelectable: true,
        publiclyMarketed: false,
      })
    );
    expect(selectableOnly.items.map((item) => item.href)).not.toContain(
      "/oral-surgery"
    );

    const marketedOnly = specialtyDirectory(
      "/",
      "public",
      catalogueWith("ORAL_SURGERY", {
        commerciallySelectable: false,
        publiclyMarketed: true,
      })
    );
    expect(marketedOnly.items.map((item) => item.href)).toContain(
      "/oral-surgery"
    );

    const released = specialtyDirectory(
      "/",
      "public",
      SERVICE_CATEGORY_CATALOGUE.map((item) =>
        (FIVE as readonly string[]).includes(item.id)
          ? { ...item, commerciallySelectable: true, publiclyMarketed: true }
          : { ...item, commerciallySelectable: false, publiclyMarketed: false }
      )
    );
    expect(released.items.map((item) => item.href)).toEqual([
      "/dental",
      "/oral-surgery",
      "/physiotherapy",
      "/chiropractic",
      "/cosmetic-clinics",
    ]);
    expect(released.layout).toBe("stack");
    expect(released.groups.map((group) => group.items.length)).toEqual([
      2, 2, 1,
    ]);
    expect(released.groups.every((group) => group.items.length > 0)).toBe(true);
    expect(
      usesClassicClinicsHubCopy(released.items.map((item) => item.href))
    ).toBe(false);
    expect(released.items.length > 5).toBe(false);
    expect(released.items.map((item) => item.href)).not.toEqual(
      expect.arrayContaining(["/podiatry", "/dermatology", "/ophthalmology"])
    );
  });

  it("names the empty oral surgery library and keeps the custom-guide path", () => {
    const summary = deriveOwnerSetup({
      audience: "admin",
      profile: {
        displayName: "Harbour Oral Surgery",
        logoUrl: null,
        primaryColor: null,
        accentColor: null,
        themeMode: "SYSTEM",
        phone: null,
        contactUrl: null,
        emergencyInstructions: null,
        publishedGuideCount: 0,
      },
      serviceCategories: ["ORAL_SURGERY"],
      sitesHref: "/practice/sites/site_oral",
      templates: [],
      guides: [],
      customGuidePermitted: true,
    });
    const guide = summary.items.find((item) => item.id === "guide");
    expect(guide?.detail).toBe(ORAL_SURGERY_EMPTY_LIBRARY);
    expect(guide?.actions).toEqual([
      { href: "/guides/new#custom-guide", label: "Create a custom guide" },
    ]);
    expect(summary.templateGroups).toEqual([
      { serviceCategory: "ORAL_SURGERY", label: "Oral surgery", templates: [] },
    ]);
    expect(JSON.stringify(summary)).not.toMatch(HELD_CLINICAL_WORDS);

    const blocked = deriveOwnerSetup({
      audience: "admin",
      profile: {
        displayName: "Harbour Oral Surgery",
        logoUrl: null,
        primaryColor: null,
        accentColor: null,
        themeMode: "SYSTEM",
        phone: null,
        contactUrl: null,
        emergencyInstructions: null,
        publishedGuideCount: 0,
      },
      serviceCategories: ["ORAL_SURGERY"],
      sitesHref: "/practice/sites/site_oral",
      templates: [],
      guides: [],
      customGuidePermitted: false,
    });
    expect(blocked.items.find((item) => item.id === "guide")?.actions).toEqual(
      []
    );
    expect(blocked.items.find((item) => item.id === "guide")?.detail).toMatch(
      /Oral surgery/
    );
    expect(blocked.items.find((item) => item.id === "guide")?.detail).toMatch(
      /no custom-guide place/i
    );
  });

  it("keeps the oral surgery page on practitioner-authored publishing", () => {
    expect(ORAL_SURGERY_LANDING.hero.h1).toBe(
      "Postoperative instructions patients can reopen after they leave."
    );
    expect(DEFAULT_MARKETING_PAGE_SEO["/oral-surgery"]).toMatchObject({
      seoTitle: "Oral Surgery Aftercare Software | River Aftercare",
      metaDescription:
        "Digital aftercare for oral surgery practices. Share clinic-branded postoperative instructions patients can reopen by link or QR code, without an app or login.",
      ogImagePath: "/marketing/og/oral-surgery.png",
      lastModified: "2026-11-30",
    });
    const copy = JSON.stringify(ORAL_SURGERY_LANDING);
    expect(copy).toContain(ORAL_SURGERY_POSITIONING);
    expect(copy).toContain(ORAL_SURGERY_TEMPLATE_DISCLOSURE);
    expect(copy).toContain(
      "Start from the postoperative instructions your practice has already approved."
    );
    expect(copy).not.toContain("Start from an available");
    expect(copy).not.toContain("available yet");
    expect(copy).not.toMatch(/template release|coming soon|will be available/i);
    expect(
      marketingCanonicalUrl("/oral-surgery", "https://riveraftercare.com.au")
    ).toBe("https://riveraftercare.com.au/oral-surgery");
    expect(copy).not.toMatch(HELD_CLINICAL_WORDS);
    expect(copy).not.toMatch(
      /reviewed template library|clinically approved templates/i
    );
    expect(
      ORAL_SURGERY_LANDING.hero.panel.items.map((item) => item.title)
    ).toEqual([
      "Clinic approved",
      "Practice branded",
      "Reopen after leaving",
      "No app or login",
    ]);
    expect(ORAL_SURGERY_LANDING.hero.panel.items[0]?.body).toBe(
      "Instructions your practice chooses to publish"
    );
  });

  it("uses View plans and See how it works when registration is enabled", () => {
    process.env.REGISTRATION_ENABLED = "true";
    process.env.CARE_GUIDE_ROOT_DOMAIN = "localhost";
    const enabled = renderToStaticMarkup(
      <MarketingVerticalLanding
        content={ORAL_SURGERY_LANDING}
        staffHref="http://app.localhost:3000/login"
        demoHref="http://localhost:3000"
        jsonLd={{ "@context": "https://schema.org", "@graph": [] }}
      />
    );
    expect(enabled).toContain("View plans");
    expect(enabled).toContain("See how it works");
    expect(enabled).toContain('data-originating-specialty="oral-surgery"');
    expect(enabled).toContain('href="/pricing"');
    expect(enabled).not.toContain("Request a demo");
    expect(enabled).toContain(ORAL_SURGERY_LANDING.hero.h1);
    expect(enabled).toContain("How patients receive oral surgery instructions");
    expect(enabled).toContain("Clinic approved");
    expect(enabled).not.toContain("Your postoperative guide");

    process.env.REGISTRATION_ENABLED = "false";
    const assisted = renderToStaticMarkup(
      <MarketingVerticalLanding
        content={ORAL_SURGERY_LANDING}
        staffHref="http://app.localhost:3000/login"
        demoHref="http://localhost:3000"
        jsonLd={{ "@context": "https://schema.org", "@graph": [] }}
      />
    );
    expect(assisted).toContain("Request a demo");
    expect(assisted).not.toContain('data-originating-specialty="oral-surgery"');
  });
});
