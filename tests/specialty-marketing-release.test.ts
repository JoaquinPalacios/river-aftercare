import { describe, expect, it } from "vitest";

import {
  COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES,
  PUBLICLY_MARKETED_SERVICE_CATEGORIES,
  SERVICE_CATEGORY_CATALOGUE,
} from "@/lib/aftercare/service-category";
import {
  REGISTRATION_CATEGORY_INVALID_MESSAGE,
  validateRegistrationInput,
} from "@/lib/auth/registration-intent";
import {
  CLINIC_VERTICAL_NAV,
  CLINIC_VERTICAL_PATHS,
} from "@/lib/marketing/clinic-verticals";
import { usesClassicClinicsHubCopy } from "@/lib/marketing/clinics-hub";
import { specialtyDirectory } from "@/lib/marketing/specialty-directory";
import { marketingSpecialtyPreviewEnabled } from "@/lib/marketing/specialty-release";
import { VERTICAL_LANDINGS } from "@/lib/marketing/vertical-landing";
import {
  DEFAULT_PLATFORM_SEO,
  marketingPageSeoFields,
} from "@/lib/seo/defaults";
import { buildLlmsTxt } from "@/lib/seo/llms-txt";
import { resolveMarketingSeo } from "@/lib/seo/resolve-marketing-seo";
import { buildMarketingSitemap } from "@/lib/seo/sitemap";
import { withServiceCategoryFlags } from "./helpers/service-category-flag-fixture";

const NEW_LANDINGS = [
  "/oral-surgery",
  "/podiatry",
  "/dermatology",
  "/ophthalmology",
] as const;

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

describe("specialty marketing release gate", () => {
  it("markets all eight specialties", () => {
    expect(PUBLICLY_MARKETED_SERVICE_CATEGORIES).toEqual([...RELEASED]);
    expect(COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES).toEqual([...RELEASED]);
    expect(CLINIC_VERTICAL_PATHS).toContain("/oral-surgery");
    expect(CLINIC_VERTICAL_PATHS).toContain("/ophthalmology");
    expect(VERTICAL_LANDINGS["/ophthalmology"].hero.h1.length).toBeGreaterThan(
      10
    );
    expect(
      new Set(NEW_LANDINGS.map((path) => VERTICAL_LANDINGS[path].hero.h1)).size
    ).toBe(4);
    expect(VERTICAL_LANDINGS["/oral-surgery"].hero.h1).toBe(
      "Postoperative instructions patients can reopen after they leave."
    );
  });

  it("groups the public menu without empty columns or unreleased links", () => {
    const directory = specialtyDirectory("/dental");
    expect(directory.layout).toBe("columns");
    expect(directory.groups.map((group) => group.label)).toEqual([
      "Dental & oral health",
      "Allied health",
      "Medical & aesthetic",
    ]);
    expect(
      directory.groups.map((group) => group.items.map((item) => item.label))
    ).toEqual([
      ["Dental", "Oral surgery"],
      ["Physiotherapy", "Chiropractic", "Podiatry"],
      ["Cosmetic & aesthetic", "Dermatology", "Ophthalmology"],
    ]);
    expect(directory.items.map((item) => item.href)).toEqual([
      ...CLINIC_VERTICAL_PATHS,
    ]);
    expect(CLINIC_VERTICAL_NAV.map((item) => item.navLabel)).toContain(
      "Oral surgery"
    );
    expect(CLINIC_VERTICAL_NAV.map((item) => item.navLabel)).toContain(
      "Podiatry"
    );
    expect(CLINIC_VERTICAL_NAV.map((item) => item.navLabel)).toContain(
      "Ophthalmology"
    );
  });

  it("shows every specialty in catalogue order when the platform view is used", () => {
    const directory = specialtyDirectory("/", "platform");
    expect(directory.layout).toBe("columns");
    expect(directory.items.map((item) => item.href)).toEqual([
      "/dental",
      "/oral-surgery",
      "/physiotherapy",
      "/chiropractic",
      "/podiatry",
      "/cosmetic-clinics",
      "/dermatology",
      "/ophthalmology",
    ]);
    expect(directory.groups).toHaveLength(3);
    expect(directory.groups[0]?.items.map((item) => item.label)).toEqual([
      "Dental",
      "Oral surgery",
    ]);
    expect(directory.groups[2]?.items.map((item) => item.label)).toEqual([
      "Cosmetic & aesthetic",
      "Dermatology",
      "Ophthalmology",
    ]);
  });

  it("omits a group that has no marketed specialty", () => {
    const dentalOnly = SERVICE_CATEGORY_CATALOGUE.map((item) => ({
      ...item,
      publiclyMarketed: item.id === "DENTAL",
    }));
    const directory = specialtyDirectory("/", "public", dentalOnly);
    expect(directory.groups.map((group) => group.id)).toEqual([
      "DENTAL_AND_ORAL_HEALTH",
    ]);
    expect(directory.layout).toBe("stack");
    expect(directory.items.map((item) => item.href)).toEqual(["/dental"]);
  });

  it("lets a marketed specialty appear without making it commercially selectable", () => {
    const marketedOphthalmology = SERVICE_CATEGORY_CATALOGUE.map((item) =>
      item.id === "OPHTHALMOLOGY"
        ? { ...item, publiclyMarketed: true, commerciallySelectable: false }
        : item
    );
    const directory = specialtyDirectory("/", "public", marketedOphthalmology);
    expect(directory.items.map((item) => item.href)).toContain(
      "/ophthalmology"
    );
    const registration = withServiceCategoryFlags(
      "OPHTHALMOLOGY",
      { commerciallySelectable: false, publiclyMarketed: true },
      () =>
        validateRegistrationInput({
          email: "ophthalmology-gate@example.test",
          password: "registration-secret-1",
          ownerName: "River Owner",
          practiceName: "Harbour Eye Clinic",
          slug: "harbour-eye",
          serviceCategories: ["OPHTHALMOLOGY"],
          commercialPlan: "ESSENTIAL",
          billingInterval: "MONTHLY",
        })
    );
    expect(registration).toEqual({
      ok: false,
      error: {
        status: "invalid",
        field: "serviceCategories",
        message: REGISTRATION_CATEGORY_INVALID_MESSAGE,
      },
    });
  });

  it("keeps the four flag combinations independent", () => {
    const oral = SERVICE_CATEGORY_CATALOGUE.find(
      (item) => item.id === "ORAL_SURGERY"
    );
    expect(oral).toMatchObject({
      commerciallySelectable: true,
      publiclyMarketed: true,
    });

    const hidden = specialtyDirectory(
      "/",
      "public",
      catalogueMarketed([])
    ).items.map((item) => item.href);
    expect(hidden).not.toContain("/oral-surgery");

    const selectableOnly = SERVICE_CATEGORY_CATALOGUE.map((item) =>
      item.id === "PODIATRY"
        ? { ...item, commerciallySelectable: true, publiclyMarketed: false }
        : item
    );
    expect(
      specialtyDirectory("/", "public", selectableOnly).items.map(
        (item) => item.href
      )
    ).not.toContain("/podiatry");
    expect(
      specialtyDirectory("/", "platform", selectableOnly).items.map(
        (item) => item.href
      )
    ).toContain("/podiatry");

    const marketedOnly = SERVICE_CATEGORY_CATALOGUE.map((item) =>
      item.id === "DERMATOLOGY"
        ? { ...item, commerciallySelectable: false, publiclyMarketed: true }
        : item
    );
    expect(
      specialtyDirectory("/", "public", marketedOnly).items.map(
        (item) => item.href
      )
    ).toContain("/dermatology");

    const released = SERVICE_CATEGORY_CATALOGUE.map((item) =>
      item.id === "OPHTHALMOLOGY"
        ? { ...item, commerciallySelectable: true, publiclyMarketed: true }
        : item
    );
    expect(
      specialtyDirectory("/", "public", released).items.map((item) => item.href)
    ).toContain("/ophthalmology");
  });

  it("keeps an indexing override from publishing an unreleased specialty", () => {
    const released = resolveMarketingSeo({
      path: "/oral-surgery",
      origin: "https://riveraftercare.com.au",
    });
    expect(released.robots).toEqual({ index: true, follow: true });
    expect(released.canonicalUrl).toBe(
      "https://riveraftercare.com.au/oral-surgery"
    );
    expect(released.title).toBe(
      "Oral Surgery Aftercare Software | River Aftercare"
    );
    expect(released.social.imagePath).toBe("/marketing/og/oral-surgery.png");

    const noindex = resolveMarketingSeo({
      path: "/oral-surgery",
      origin: "https://riveraftercare.com.au",
      page: {
        path: "/oral-surgery",
        ...marketingPageSeoFields("/oral-surgery"),
        index: false,
        follow: true,
        updatedAt: null,
      },
    });
    expect(noindex.robots.index).toBe(false);
    expect(noindex.canonicalUrl).toBe(
      "https://riveraftercare.com.au/oral-surgery"
    );

    const published = resolveMarketingSeo({
      path: "/ophthalmology",
      origin: "https://riveraftercare.com.au",
    });
    expect(published.robots.index).toBe(true);

    const held = withServiceCategoryFlags(
      "OPHTHALMOLOGY",
      { publiclyMarketed: false, commerciallySelectable: false },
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

    const urls = withServiceCategoryFlags(
      "OPHTHALMOLOGY",
      { publiclyMarketed: false, commerciallySelectable: false },
      () =>
        buildMarketingSitemap({
          origin: "https://riveraftercare.com.au",
          paths: [
            "/",
            "/oral-surgery",
            "/dental",
            "/podiatry",
            "/ophthalmology",
          ],
          pages: [
            {
              path: "/oral-surgery",
              ...marketingPageSeoFields("/oral-surgery"),
              index: false,
              follow: true,
              updatedAt: null,
            },
            {
              path: "/podiatry",
              ...marketingPageSeoFields("/podiatry"),
              index: true,
              follow: true,
              updatedAt: null,
            },
            {
              path: "/ophthalmology",
              ...marketingPageSeoFields("/ophthalmology"),
              index: true,
              follow: true,
              updatedAt: null,
            },
          ],
        }).map((entry) => entry.url)
    );
    expect(urls).toEqual([
      "https://riveraftercare.com.au/",
      "https://riveraftercare.com.au/dental",
      "https://riveraftercare.com.au/podiatry",
    ]);

    const llms = withServiceCategoryFlags(
      "OPHTHALMOLOGY",
      { publiclyMarketed: false },
      () =>
        buildLlmsTxt({
          identity: DEFAULT_PLATFORM_SEO,
          origin: "https://riveraftercare.com.au",
          publishedPaths: [
            "/",
            "/dental",
            "/oral-surgery",
            "/podiatry",
            "/ophthalmology",
          ],
        })
    );
    expect(llms).toContain("/dental");
    expect(llms).toContain("/oral-surgery");
    expect(llms).toContain("/podiatry");
    expect(llms).not.toContain("/ophthalmology");
  });

  it("removes a noindex marketed page from the sitemap", () => {
    const urls = buildMarketingSitemap({
      origin: "https://riveraftercare.com.au",
      paths: ["/dental", "/physiotherapy"],
      pages: [
        {
          path: "/dental",
          ...marketingPageSeoFields("/dental"),
          index: false,
          follow: true,
          updatedAt: null,
        },
      ],
    }).map((entry) => entry.url);
    expect(urls).toEqual(["https://riveraftercare.com.au/physiotherapy"]);
  });

  it("does not enable the local preview unless the non-production switch is set", () => {
    const previous = process.env.RIVER_MARKETING_SPECIALTY_PREVIEW;
    try {
      delete process.env.RIVER_MARKETING_SPECIALTY_PREVIEW;
      expect(marketingSpecialtyPreviewEnabled()).toBe(false);
      process.env.RIVER_MARKETING_SPECIALTY_PREVIEW = "1";
      if (process.env.NODE_ENV === "production") {
        expect(marketingSpecialtyPreviewEnabled()).toBe(false);
      } else {
        expect(marketingSpecialtyPreviewEnabled()).toBe(true);
      }
    } finally {
      if (previous === undefined) {
        delete process.env.RIVER_MARKETING_SPECIALTY_PREVIEW;
      } else {
        process.env.RIVER_MARKETING_SPECIALTY_PREVIEW = previous;
      }
    }
  });
});

function catalogueMarketed(ids: readonly string[]) {
  return SERVICE_CATEGORY_CATALOGUE.map((item) => ({
    ...item,
    publiclyMarketed: ids.includes(item.id),
    commerciallySelectable: item.commerciallySelectable,
  }));
}

describe("partial specialty release", () => {
  it("keeps hub wording accurate for one, three, four, five, six, and eight", () => {
    const cases = [
      {
        ids: ["DENTAL"],
        groups: ["DENTAL_AND_ORAL_HEALTH"],
        layout: "stack" as const,
        classic: false,
      },
      {
        ids: ["DENTAL", "PHYSIOTHERAPY", "CHIROPRACTIC"],
        groups: ["DENTAL_AND_ORAL_HEALTH", "ALLIED_HEALTH"],
        layout: "stack" as const,
        classic: false,
      },
      {
        ids: ["DENTAL", "PHYSIOTHERAPY", "CHIROPRACTIC", "COSMETIC_AESTHETIC"],
        groups: [
          "DENTAL_AND_ORAL_HEALTH",
          "ALLIED_HEALTH",
          "MEDICAL_AND_AESTHETIC",
        ],
        layout: "stack" as const,
        classic: true,
      },
      {
        ids: [
          "DENTAL",
          "ORAL_SURGERY",
          "PHYSIOTHERAPY",
          "CHIROPRACTIC",
          "COSMETIC_AESTHETIC",
        ],
        groups: [
          "DENTAL_AND_ORAL_HEALTH",
          "ALLIED_HEALTH",
          "MEDICAL_AND_AESTHETIC",
        ],
        layout: "stack" as const,
        classic: false,
      },
      {
        ids: [
          "DENTAL",
          "ORAL_SURGERY",
          "PHYSIOTHERAPY",
          "CHIROPRACTIC",
          "PODIATRY",
          "COSMETIC_AESTHETIC",
        ],
        groups: [
          "DENTAL_AND_ORAL_HEALTH",
          "ALLIED_HEALTH",
          "MEDICAL_AND_AESTHETIC",
        ],
        layout: "columns" as const,
        classic: false,
      },
    ];

    for (const item of cases) {
      const directory = specialtyDirectory(
        "/",
        "public",
        catalogueMarketed(item.ids)
      );
      expect(directory.groups.map((group) => group.id)).toEqual(item.groups);
      expect(directory.layout).toBe(item.layout);
      expect(directory.items).toHaveLength(item.ids.length);
      expect(
        usesClassicClinicsHubCopy(directory.items.map((entry) => entry.href))
      ).toBe(item.classic);
      expect(directory.groups.every((group) => group.items.length > 0)).toBe(
        true
      );
    }

    const eight = specialtyDirectory("/", "platform");
    expect(eight.items).toHaveLength(8);
    expect(eight.layout).toBe("columns");
    expect(eight.groups).toHaveLength(3);
    expect(
      usesClassicClinicsHubCopy(eight.items.map((entry) => entry.href))
    ).toBe(false);
  });
});
