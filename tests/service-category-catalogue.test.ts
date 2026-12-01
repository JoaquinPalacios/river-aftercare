import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  APPENDED_SERVICE_CATEGORIES,
  COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES,
  PUBLICLY_MARKETED_SERVICE_CATEGORIES,
  SERVICE_CATEGORIES,
  SERVICE_CATEGORY_CATALOGUE,
  SERVICE_CATEGORY_GROUP_LABELS,
  SERVICE_CATEGORY_LABELS,
  isCommerciallySelectableServiceCategory,
  isPubliclyMarketedServiceCategory,
  isServiceCategory,
  mergeSiteServiceCategoryEdit,
  serviceCategoryDefinition,
  uniqueServiceCategories,
} from "@/lib/aftercare/service-category";
import { filterEligibleCanonicalTemplates } from "@/lib/clinic-portal/list-canonical-templates";
import { createCustomGuideSchema } from "@/lib/clinic-portal/guide-schemas";
import {
  createSiteSchema,
  siteServiceCategoriesSchema,
} from "@/lib/clinics/site-location-schemas";
import { canonicalServiceCategorySchema } from "@/lib/canonical-templates/schemas";
import {
  REGISTRATION_CATEGORY_INVALID_MESSAGE,
  validateRegistrationInput,
} from "@/lib/auth/registration-intent";
import {
  OPERATOR_CLINIC_CATEGORY_INVALID_MESSAGE,
  createOperatorClinicSchema,
} from "@/lib/operator/create-operator-clinic";
import { CLINIC_VERTICAL_PATHS } from "@/lib/marketing/clinic-verticals";
import { buildMarketingSitemap } from "@/lib/seo/sitemap";
import { MARKETING_SEO_PATHS } from "@/lib/seo/types";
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

const ADDED = [
  "ORAL_SURGERY",
  "PODIATRY",
  "DERMATOLOGY",
  "OPHTHALMOLOGY",
] as const;

describe("practice specialty catalogue", () => {
  it("keeps the original identifiers and labels and appends four specialties", () => {
    expect(SERVICE_CATEGORY_LABELS.DENTAL).toBe("Dental");
    expect(SERVICE_CATEGORY_LABELS.PHYSIOTHERAPY).toBe("Physiotherapy");
    expect(SERVICE_CATEGORY_LABELS.CHIROPRACTIC).toBe("Chiropractic");
    expect(SERVICE_CATEGORY_LABELS.COSMETIC_AESTHETIC).toBe(
      "Cosmetic & Aesthetic"
    );
    expect(SERVICE_CATEGORIES).toEqual([
      "DENTAL",
      "ORAL_SURGERY",
      "PHYSIOTHERAPY",
      "CHIROPRACTIC",
      "PODIATRY",
      "COSMETIC_AESTHETIC",
      "DERMATOLOGY",
      "OPHTHALMOLOGY",
    ]);
    expect(SERVICE_CATEGORY_CATALOGUE.map((item) => item.id)).toEqual([
      ...SERVICE_CATEGORIES,
    ]);
    for (const category of ADDED) {
      expect(isServiceCategory(category)).toBe(true);
      expect(serviceCategoryDefinition(category).label).toBe(
        SERVICE_CATEGORY_LABELS[category]
      );
    }
  });

  it("groups specialties for navigation without treating the group as a product", () => {
    expect(
      SERVICE_CATEGORY_CATALOGUE.filter(
        (item) => item.group === "DENTAL_AND_ORAL_HEALTH"
      ).map((item) => item.id)
    ).toEqual(["DENTAL", "ORAL_SURGERY"]);
    expect(
      SERVICE_CATEGORY_CATALOGUE.filter(
        (item) => item.group === "ALLIED_HEALTH"
      ).map((item) => item.id)
    ).toEqual(["PHYSIOTHERAPY", "CHIROPRACTIC", "PODIATRY"]);
    expect(
      SERVICE_CATEGORY_CATALOGUE.filter(
        (item) => item.group === "MEDICAL_AND_AESTHETIC"
      ).map((item) => item.id)
    ).toEqual(["COSMETIC_AESTHETIC", "DERMATOLOGY", "OPHTHALMOLOGY"]);
    expect(SERVICE_CATEGORY_GROUP_LABELS.ALLIED_HEALTH).toBe("Allied health");
  });

  it("offers eight specialties for onboarding and public marketing", () => {
    expect(COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES).toEqual([...RELEASED]);
    expect(PUBLICLY_MARKETED_SERVICE_CATEGORIES).toEqual([...RELEASED]);
    for (const category of RELEASED) {
      expect(isCommerciallySelectableServiceCategory(category)).toBe(true);
      expect(isPubliclyMarketedServiceCategory(category)).toBe(true);
      expect(MARKETING_SEO_PATHS).toContain(
        serviceCategoryDefinition(category).marketingPath
      );
      expect(CLINIC_VERTICAL_PATHS).toContain(
        serviceCategoryDefinition(category).marketingPath
      );
    }
    const urls = buildMarketingSitemap({
      origin: "https://riveraftercare.com.au",
    }).map((entry) => entry.url);
    expect(urls).toContain("https://riveraftercare.com.au/dental");
    expect(urls).toContain("https://riveraftercare.com.au/oral-surgery");
    expect(urls).toContain("https://riveraftercare.com.au/cosmetic-clinics");
    expect(urls).toContain("https://riveraftercare.com.au/dermatology");
    expect(urls).toContain("https://riveraftercare.com.au/podiatry");
    expect(urls).toContain("https://riveraftercare.com.au/ophthalmology");
  });

  it("keeps catalogue order when both old and new categories are present", () => {
    expect(
      uniqueServiceCategories(["OPHTHALMOLOGY", "DENTAL", "DENTAL", "PODIATRY"])
    ).toEqual(["DENTAL", "PODIATRY", "OPHTHALMOLOGY"]);
  });

  it("accepts ophthalmology and still rejects a temporarily disabled specialty", () => {
    const registration = validateRegistrationInput({
      email: "specialty-gate@example.test",
      password: "registration-secret-1",
      ownerName: "River Owner",
      practiceName: "River Practice",
      slug: "specialty-gate",
      serviceCategories: ["OPHTHALMOLOGY"],
      commercialPlan: "ESSENTIAL",
      billingInterval: "MONTHLY",
    });
    expect(registration.ok).toBe(true);
    if (registration.ok) {
      expect(registration.value.serviceCategories).toEqual(["OPHTHALMOLOGY"]);
    }
    const podiatry = validateRegistrationInput({
      email: "specialty-gate@example.test",
      password: "registration-secret-1",
      ownerName: "River Owner",
      practiceName: "River Practice",
      slug: "specialty-gate",
      serviceCategories: ["PODIATRY"],
      commercialPlan: "ESSENTIAL",
      billingInterval: "MONTHLY",
    });
    expect(podiatry.ok).toBe(true);
    if (podiatry.ok) {
      expect(podiatry.value.serviceCategories).toEqual(["PODIATRY"]);
    }

    const oral = validateRegistrationInput({
      email: "specialty-gate@example.test",
      password: "registration-secret-1",
      ownerName: "River Owner",
      practiceName: "River Practice",
      slug: "specialty-gate",
      serviceCategories: ["ORAL_SURGERY"],
      commercialPlan: "ESSENTIAL",
      billingInterval: "MONTHLY",
    });
    expect(oral.ok).toBe(true);
    if (oral.ok) {
      expect(oral.value.serviceCategories).toEqual(["ORAL_SURGERY"]);
    }

    expect(
      createOperatorClinicSchema.safeParse({
        name: "Harbour Eye Clinic",
        slug: "harbour-eye",
        serviceCategories: ["OPHTHALMOLOGY"],
      }).success
    ).toBe(true);
    expect(
      createOperatorClinicSchema.safeParse({
        name: "Harbour Oral Surgery",
        slug: "harbour-oral",
        serviceCategories: ["ORAL_SURGERY"],
      }).success
    ).toBe(true);

    expect(
      siteServiceCategoriesSchema.safeParse({
        serviceCategories: ["OPHTHALMOLOGY"],
      }).success
    ).toBe(true);
    expect(
      siteServiceCategoriesSchema.safeParse({
        serviceCategories: ["PODIATRY"],
      }).success
    ).toBe(true);
    const siteFields = {
      locationDisplayName: "",
      phone: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      region: "",
      postalCode: "",
      country: "",
      contactUrl: "",
      contactEmail: "",
      bookingUrl: "",
      emergencyInstructions: "",
    };
    expect(
      createSiteSchema.safeParse({
        siteName: "Skin clinic",
        siteSlug: "skin-clinic",
        locationName: "Rooms",
        serviceCategories: ["DERMATOLOGY"],
        ...siteFields,
      }).success
    ).toBe(true);
    expect(
      createSiteSchema.safeParse({
        siteName: "Eye clinic",
        siteSlug: "eye-clinic",
        locationName: "Rooms",
        serviceCategories: ["OPHTHALMOLOGY"],
        ...siteFields,
      }).success
    ).toBe(true);
    withServiceCategoryFlags(
      "OPHTHALMOLOGY",
      { commerciallySelectable: false, publiclyMarketed: false },
      () => {
        const disabled = validateRegistrationInput({
          email: "specialty-gate@example.test",
          password: "registration-secret-1",
          ownerName: "River Owner",
          practiceName: "River Practice",
          slug: "specialty-gate",
          serviceCategories: ["OPHTHALMOLOGY"],
          commercialPlan: "ESSENTIAL",
          billingInterval: "MONTHLY",
        });
        expect(disabled).toEqual({
          ok: false,
          error: {
            status: "invalid",
            field: "serviceCategories",
            message: REGISTRATION_CATEGORY_INVALID_MESSAGE,
          },
        });
        const operator = createOperatorClinicSchema.safeParse({
          name: "Harbour Eye Clinic",
          slug: "harbour-eye",
          serviceCategories: ["OPHTHALMOLOGY"],
        });
        expect(operator.success).toBe(false);
        if (!operator.success) {
          expect(operator.error.issues[0]?.message).toBe(
            OPERATOR_CLINIC_CATEGORY_INVALID_MESSAGE
          );
        }
        expect(
          siteServiceCategoriesSchema.safeParse({
            serviceCategories: ["OPHTHALMOLOGY"],
          }).success
        ).toBe(false);
        expect(isCommerciallySelectableServiceCategory("OPHTHALMOLOGY")).toBe(
          false
        );
        expect(isPubliclyMarketedServiceCategory("OPHTHALMOLOGY")).toBe(false);
      }
    );
    expect(
      siteServiceCategoriesSchema.safeParse({
        serviceCategories: ["DERMATOLOGY"],
      }).success
    ).toBe(true);
    expect(
      siteServiceCategoriesSchema.safeParse({
        serviceCategories: ["DENTAL", "PHYSIOTHERAPY"],
      }).success
    ).toBe(true);
  });

  it("accepts a platform specialty on a template and a custom guide", () => {
    expect(
      canonicalServiceCategorySchema.safeParse("OPHTHALMOLOGY").success
    ).toBe(true);
    expect(canonicalServiceCategorySchema.safeParse("DENTISTRY").success).toBe(
      false
    );
    expect(
      createCustomGuideSchema.safeParse({
        title: "After a skin biopsy",
        publicSlug: "skin-biopsy",
        serviceCategory: "DERMATOLOGY",
      }).success
    ).toBe(true);
  });

  it("does not offer a dental template to an oral-surgery-only account", () => {
    const dental = {
      id: "tpl_dental",
      slug: "surgical-extraction-care",
      title: "Surgical extraction care",
      serviceCategory: "DENTAL" as const,
      isSample: false,
      revisions: [
        { id: "rev_dental", version: 1, status: "PUBLISHED" as const },
      ],
    };
    const oral = {
      id: "tpl_oral",
      slug: "oral-biopsy-care",
      title: "Oral biopsy care",
      serviceCategory: "ORAL_SURGERY" as const,
      isSample: false,
      revisions: [{ id: "rev_oral", version: 1, status: "PUBLISHED" as const }],
    };
    expect(
      filterEligibleCanonicalTemplates({
        clinicSlug: "harbour-oral",
        serviceCategories: ["ORAL_SURGERY"],
        templates: [dental, oral],
      }).map((template) => template.id)
    ).toEqual(["tpl_oral"]);
    expect(
      filterEligibleCanonicalTemplates({
        clinicSlug: "harbour-dental",
        serviceCategories: ["DENTAL"],
        templates: [dental, oral],
      }).map((template) => template.id)
    ).toEqual(["tpl_dental"]);
  });

  it("keeps a stored specialty when commercial selection is turned off", () => {
    expect(APPENDED_SERVICE_CATEGORIES).toEqual([
      "ORAL_SURGERY",
      "PODIATRY",
      "DERMATOLOGY",
      "OPHTHALMOLOGY",
    ]);
    expect(isCommerciallySelectableServiceCategory("ORAL_SURGERY")).toBe(true);
    expect(isPubliclyMarketedServiceCategory("ORAL_SURGERY")).toBe(true);
    expect(isCommerciallySelectableServiceCategory("OPHTHALMOLOGY")).toBe(true);
    withServiceCategoryFlags(
      "OPHTHALMOLOGY",
      { commerciallySelectable: false, publiclyMarketed: false },
      () => {
        expect(isCommerciallySelectableServiceCategory("OPHTHALMOLOGY")).toBe(
          false
        );
        expect(isPubliclyMarketedServiceCategory("OPHTHALMOLOGY")).toBe(false);
        expect(
          mergeSiteServiceCategoryEdit(
            ["PHYSIOTHERAPY"],
            ["DENTAL", "ORAL_SURGERY", "OPHTHALMOLOGY"]
          )
        ).toEqual({
          ok: true,
          categories: ["PHYSIOTHERAPY", "OPHTHALMOLOGY"],
        });
        expect(
          mergeSiteServiceCategoryEdit(["DENTAL"], ["DENTAL", "CHIROPRACTIC"])
        ).toEqual({ ok: true, categories: ["DENTAL"] });
        expect(mergeSiteServiceCategoryEdit([], ["OPHTHALMOLOGY"])).toEqual({
          ok: true,
          categories: ["OPHTHALMOLOGY"],
        });
        expect(mergeSiteServiceCategoryEdit(["PODIATRY"], ["DENTAL"])).toEqual({
          ok: true,
          categories: ["PODIATRY"],
        });
        expect(
          mergeSiteServiceCategoryEdit(
            ["PODIATRY"],
            ["DENTAL", "OPHTHALMOLOGY"]
          )
        ).toEqual({
          ok: true,
          categories: ["PODIATRY", "OPHTHALMOLOGY"],
        });
        expect(mergeSiteServiceCategoryEdit([], ["PODIATRY"])).toEqual({
          ok: true,
          categories: [],
        });
        expect(
          mergeSiteServiceCategoryEdit(["DERMATOLOGY"], ["DENTAL"])
        ).toEqual({
          ok: true,
          categories: ["DERMATOLOGY"],
        });
        expect(
          mergeSiteServiceCategoryEdit(
            ["DERMATOLOGY"],
            ["DENTAL", "OPHTHALMOLOGY"]
          )
        ).toEqual({
          ok: true,
          categories: ["DERMATOLOGY", "OPHTHALMOLOGY"],
        });
        expect(
          mergeSiteServiceCategoryEdit(["DENTAL", "DERMATOLOGY"], ["DENTAL"])
        ).toEqual({
          ok: true,
          categories: ["DENTAL", "DERMATOLOGY"],
        });
        expect(mergeSiteServiceCategoryEdit([], ["DERMATOLOGY"])).toEqual({
          ok: true,
          categories: [],
        });
        expect(
          mergeSiteServiceCategoryEdit(["DENTAL", "ORAL_SURGERY"], ["DENTAL"])
        ).toEqual({
          ok: true,
          categories: ["DENTAL", "ORAL_SURGERY"],
        });
        expect(
          mergeSiteServiceCategoryEdit(["OPHTHALMOLOGY"], ["OPHTHALMOLOGY"]).ok
        ).toBe(false);
      }
    );
    expect(
      mergeSiteServiceCategoryEdit(["OPHTHALMOLOGY"], ["OPHTHALMOLOGY"])
    ).toEqual({
      ok: true,
      categories: ["OPHTHALMOLOGY"],
    });
  });

  it("does not classify the shared demo with a new specialty", () => {
    const seed = readFileSync("lib/clinics/primary-site-location.mjs", "utf8");
    const configure = readFileSync("lib/dev/shared-demo-config.ts", "utf8");
    for (const source of [seed, configure]) {
      expect(source).toMatch(
        /DENTAL",\s*"PHYSIOTHERAPY",\s*"CHIROPRACTIC",\s*"COSMETIC_AESTHETIC/
      );
      expect(source).not.toContain("ORAL_SURGERY");
      expect(source).not.toContain("PODIATRY");
      expect(source).not.toContain("DERMATOLOGY");
      expect(source).not.toContain("OPHTHALMOLOGY");
    }
  });
});
