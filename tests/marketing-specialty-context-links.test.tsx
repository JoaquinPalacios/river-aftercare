import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MarketingVerticalLanding } from "@/app/(marketing)/components/marketing-vertical-landing";
import { CLINICAL_REVIEW_HOLD_SLUGS } from "@/lib/canonical-templates/clinical-review-hold";
import { PRODUCT_NAME } from "@/lib/branding/product-name";
import { PUBLIC_PLAN_ALLOWANCE_SUMMARY } from "@/lib/marketing/plans";
import {
  DERMATOLOGY_LANDING,
  OPHTHALMOLOGY_LANDING,
  ORAL_SURGERY_LANDING,
  PODIATRY_LANDING,
} from "@/lib/marketing/specialty-landing-copy";
import {
  DERMATOLOGY_TEMPLATE_DISCLOSURE,
  OPHTHALMOLOGY_TEMPLATE_DISCLOSURE,
  PODIATRY_TEMPLATE_DISCLOSURE,
} from "@/lib/marketing/specialty-template-availability";
import { ORAL_SURGERY_TEMPLATE_DISCLOSURE } from "@/lib/marketing/oral-surgery-availability";
import {
  VERTICAL_LANDINGS,
  type VerticalContextLink,
  type VerticalLandingContent,
} from "@/lib/marketing/vertical-landing";
import { DEFAULT_MARKETING_PAGE_SEO } from "@/lib/seo/defaults";
import { marketingCanonicalUrl } from "@/lib/seo/resolve-marketing-seo";
import { buildMarketingSitemap } from "@/lib/seo/sitemap";
import { MARKETING_SEO_PATHS } from "@/lib/seo/types";

const CONTENT_DATE = "2026-12-06";
const DENTAL_AND_ORAL_SURGERY_DATE = "2026-12-31";

const REVISED_PATHS = [
  "/about",
  "/dental",
  "/oral-surgery",
  "/physiotherapy",
  "/podiatry",
  "/cosmetic-clinics",
  "/dermatology",
  "/ophthalmology",
] as const;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderLanding(content: VerticalLandingContent): string {
  return renderToStaticMarkup(
    <MarketingVerticalLanding
      content={content}
      staffHref="http://app.localhost:3000/login"
      demoHref="http://localhost:3000"
      jsonLd={{ "@context": "https://schema.org", "@graph": [] }}
    />
  );
}

function expectContextAnchor(html: string, link: VerticalContextLink) {
  expect(MARKETING_SEO_PATHS).toContain(link.href);
  const anchor = new RegExp(
    `${escapeRegExp(link.before)}<a\\b(?=[^>]*href="${escapeRegExp(link.href)}")(?=[^>]*legalInlineLink)(?![^>]*tabindex="-1")(?![^>]*rel="nofollow")[^>]*>${escapeRegExp(link.label)}</a>${escapeRegExp(link.after)}`
  );
  expect(html).toMatch(anchor);
  expect(
    html.match(new RegExp(`>${escapeRegExp(link.label)}</a>`, "g"))
  ).toHaveLength(1);
}

describe("specialty commercial context links", () => {
  it("links clinically related specialties once, with crawlable anchors", () => {
    expect(VERTICAL_LANDINGS["/dental"].contextLink).toEqual({
      placement: "solution",
      before: "For practices focused on surgical procedures, explore our ",
      href: "/oral-surgery",
      label: "oral surgery aftercare",
      after: " solution.",
    });
    expect(VERTICAL_LANDINGS["/oral-surgery"].contextLink).toEqual({
      placement: "fit",
      before: `${PRODUCT_NAME} also supports `,
      href: "/dental",
      label: "routine dental aftercare",
      after: " through its dedicated dental practice workflow.",
    });
    expect(VERTICAL_LANDINGS["/physiotherapy"].contextLink).toEqual({
      placement: "solution",
      before:
        "For practices focused on foot care and orthotic guidance, explore ",
      href: "/podiatry",
      label: "River Aftercare for podiatry",
      after: ".",
    });
    expect(VERTICAL_LANDINGS["/podiatry"].contextLink).toEqual({
      placement: "fit",
      before: `${PRODUCT_NAME} also supports written recovery and home-care guidance for `,
      href: "/physiotherapy",
      label: "physiotherapy clinics",
      after: ".",
    });
    expect(VERTICAL_LANDINGS["/cosmetic-clinics"].contextLink).toEqual({
      placement: "solution",
      before:
        "For medical skin procedures and clinician-approved wound-care guidance, explore our ",
      href: "/dermatology",
      label: "dermatology aftercare",
      after: " solution.",
    });
    expect(VERTICAL_LANDINGS["/dermatology"].contextLink).toEqual({
      placement: "fit",
      before: `${PRODUCT_NAME} also supports post-treatment guidance for `,
      href: "/cosmetic-clinics",
      label: "cosmetic and aesthetic clinics",
      after: ".",
    });
    expect(VERTICAL_LANDINGS["/ophthalmology"].contextLink).toEqual({
      placement: "fit",
      before: "See the full range of ",
      href: "/clinics",
      label: "treatment-based practices",
      after: ` ${PRODUCT_NAME} supports.`,
    });
    expect(VERTICAL_LANDINGS["/chiropractic"].contextLink).toBeUndefined();

    for (const landing of Object.values(VERTICAL_LANDINGS)) {
      if (!landing.contextLink) {
        continue;
      }
      expectContextAnchor(renderLanding(landing), landing.contextLink);
    }
  });

  it("keeps practitioner-authored disclosures, plan limits and distinct headings", () => {
    expect(ORAL_SURGERY_LANDING.hero.h1).toBe(
      "Digital post-operative instructions for oral surgery practices."
    );
    expect(PODIATRY_LANDING.hero.h1).toBe(
      "Home-care guidance that stays available between appointments."
    );
    expect(DERMATOLOGY_LANDING.hero.h1).toBe(
      "Clear guidance after skin procedures, in the practice's own brand."
    );
    expect(OPHTHALMOLOGY_LANDING.hero.h1).toBe(
      "Recovery guidance patients and carers can reopen."
    );
    expect(ORAL_SURGERY_LANDING.extras[0]).toMatchObject({
      h2: "Extend your surgical care beyond the procedure",
    });
    expect(PODIATRY_LANDING.extras[0]).toMatchObject({
      h2: "Keep your practice's foot-care guidance connected to patients",
    });
    expect(DERMATOLOGY_LANDING.solution.h2).toBe(
      "A professional digital home for skin-procedure aftercare"
    );
    expect(OPHTHALMOLOGY_LANDING.extras[0]).toMatchObject({
      h2: "Clear recovery guidance for patients and the people supporting them",
    });

    for (const [landing, disclosure] of [
      [ORAL_SURGERY_LANDING, ORAL_SURGERY_TEMPLATE_DISCLOSURE],
      [PODIATRY_LANDING, PODIATRY_TEMPLATE_DISCLOSURE],
      [DERMATOLOGY_LANDING, DERMATOLOGY_TEMPLATE_DISCLOSURE],
      [OPHTHALMOLOGY_LANDING, OPHTHALMOLOGY_TEMPLATE_DISCLOSURE],
    ] as const) {
      expect(landing.guidance.note).toContain(PUBLIC_PLAN_ALLOWANCE_SUMMARY);
      expect(landing.guidance.note).toContain(disclosure);
      expect(landing.guidance.note).toContain(
        "Your practice remains responsible for approving all clinical content."
      );
      expect(landing.solution.body).toContain(
        "Your expertise. Your aftercare instructions."
      );
      expect(landing.solution.body).toContain(
        `using ${PRODUCT_NAME}'s guide editor`
      );
      const copy = JSON.stringify(landing);
      expect(copy).not.toMatch(
        /coming soon|will be available|template release/i
      );
      expect(copy).not.toMatch(/eight (clinical )?specialt/i);
      for (const slug of CLINICAL_REVIEW_HOLD_SLUGS) {
        expect(copy).not.toContain(slug);
      }
    }

    expect(JSON.stringify(ORAL_SURGERY_LANDING)).not.toContain(
      "Separate from routine dentistry"
    );
    expect(JSON.stringify(DERMATOLOGY_LANDING)).not.toContain(
      "not a cosmetic brochure"
    );
    expect(JSON.stringify(OPHTHALMOLOGY_LANDING)).toContain(
      "has not been certified for low vision"
    );
    expect(JSON.stringify(OPHTHALMOLOGY_LANDING)).toContain(
      "does not schedule eye drops"
    );
    expect(OPHTHALMOLOGY_LANDING.contextLink?.href).toBe("/clinics");
    expect(OPHTHALMOLOGY_LANDING.contextLink?.href).not.toMatch(
      /dental|physiotherapy|podiatry|dermatology|chiropractic|cosmetic/
    );
  });

  it("keeps sitemap dates and SEO fields for revised pages", () => {
    expect(DEFAULT_MARKETING_PAGE_SEO["/oral-surgery"]).toMatchObject({
      seoTitle: "Oral Surgery Aftercare Software | River Aftercare",
      metaDescription:
        "Digital aftercare software for oral and maxillofacial surgery practices. Share clinic-branded post-operative instructions by link or QR code.",
      ogTitle: "Oral Surgery Aftercare Software | River Aftercare",
      ogImagePath: "/marketing/og/oral-surgery.png",
      index: true,
      follow: true,
      lastModified: DENTAL_AND_ORAL_SURGERY_DATE,
    });
    expect(DEFAULT_MARKETING_PAGE_SEO["/about"]).toMatchObject({
      seoTitle: "About River Aftercare | Digital Patient Aftercare",
      metaDescription: `${PRODUCT_NAME} helps clinics and practices deliver clear, branded treatment, recovery and home-care instructions after the appointment.`,
      index: true,
      follow: true,
      lastModified: CONTENT_DATE,
    });
    expect(DEFAULT_MARKETING_PAGE_SEO["/clinics"].lastModified).toBe(
      "2026-11-25"
    );
    expect(DEFAULT_MARKETING_PAGE_SEO["/chiropractic"].lastModified).toBe(
      "2026-11-25"
    );
    expect(DEFAULT_MARKETING_PAGE_SEO["/"].lastModified).toBe("2026-11-25");

    for (const path of REVISED_PATHS) {
      const expectedDate =
        path === "/dental" || path === "/oral-surgery"
          ? DENTAL_AND_ORAL_SURGERY_DATE
          : CONTENT_DATE;
      expect(DEFAULT_MARKETING_PAGE_SEO[path].lastModified).toBe(expectedDate);
      expect(DEFAULT_MARKETING_PAGE_SEO[path].index).toBe(true);
      expect(DEFAULT_MARKETING_PAGE_SEO[path].follow).toBe(true);
      expect(marketingCanonicalUrl(path, "https://riveraftercare.com.au")).toBe(
        `https://riveraftercare.com.au${path}`
      );
    }

    const sitemap = buildMarketingSitemap({
      origin: "https://riveraftercare.com.au",
    });
    expect(sitemap).toHaveLength(MARKETING_SEO_PATHS.length);
    for (const path of REVISED_PATHS) {
      expect(
        sitemap.find((entry) => entry.url.endsWith(path))?.lastModified
      ).toBe(
        path === "/dental" || path === "/oral-surgery"
          ? DENTAL_AND_ORAL_SURGERY_DATE
          : CONTENT_DATE
      );
    }
    expect(
      sitemap.find((entry) => entry.url.endsWith("/chiropractic"))?.lastModified
    ).toBe("2026-11-25");
    expect(
      sitemap.find((entry) => entry.url === "https://riveraftercare.com.au/")
        ?.lastModified
    ).toBe("2026-11-25");
  });
});
