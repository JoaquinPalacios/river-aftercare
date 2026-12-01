import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SpecialtyAcquisitionLink } from "@/app/(marketing)/components/specialty-acquisition-link";
import { MarketingVerticalHero } from "@/app/(marketing)/components/marketing-vertical-hero";
import { CLINICAL_REVIEW_HOLD_SLUGS } from "@/lib/canonical-templates/clinical-review-hold";
import {
  COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES,
  PUBLICLY_MARKETED_SERVICE_CATEGORIES,
} from "@/lib/aftercare/service-category";
import { VERTICAL_LANDINGS } from "@/lib/marketing/vertical-landing";

const PATHWAYS = Object.values(VERTICAL_LANDINGS);

function visibleText(html: string) {
  return html
    .replaceAll("&#x27;", "'")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"');
}

describe("specialty hero pathways", () => {
  it("renders the same numbered pathway architecture on every specialty", () => {
    expect(PATHWAYS).toHaveLength(8);
    for (const landing of PATHWAYS) {
      expect(landing.hero.panel.items).toHaveLength(4);
      const html = renderToStaticMarkup(
        <MarketingVerticalHero
          content={landing}
          secondary={<a href="#workflow">See how it works</a>}
        />
      );
      const text = visibleText(html);
      expect(text).toContain(landing.hero.panel.label);
      expect(html).toContain(`id="${landing.themeId}-hero"`);
      for (const [index, item] of landing.hero.panel.items.entries()) {
        expect(text).toContain(String(index + 1).padStart(2, "0"));
        expect(text).toContain(item.title);
        expect(text).toContain(item.body);
      }
      expect(html).not.toContain("data-specialty-phone");
      expect(html).not.toContain(
        "Demonstration of the patient page. Not a published clinical template."
      );
      expect(html).not.toContain("/marketing/iphone-frame.webp");
    }
  });

  it("keeps the homepage phone and does not keep a specialty phone component", () => {
    const homepage = readFileSync(
      "app/(marketing)/components/marketing-product-preview.tsx",
      "utf8"
    );
    expect(homepage).toContain("/marketing/iphone-frame.webp");
    expect(homepage).toContain("phoneShell");
    expect(() =>
      readFileSync(
        "app/(marketing)/components/marketing-specialty-phone.tsx",
        "utf8"
      )
    ).toThrow();
    const hero = readFileSync(
      "app/(marketing)/components/marketing-vertical-hero.tsx",
      "utf8"
    );
    expect(hero).toContain("verticalHeroPathway");
    expect(hero).not.toContain("phonePreview");
  });

  it("keeps the live specialty release and the clinical holds", () => {
    expect(PUBLICLY_MARKETED_SERVICE_CATEGORIES).toEqual([
      "DENTAL",
      "ORAL_SURGERY",
      "PHYSIOTHERAPY",
      "CHIROPRACTIC",
      "PODIATRY",
      "COSMETIC_AESTHETIC",
      "DERMATOLOGY",
      "OPHTHALMOLOGY",
    ]);
    expect(COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES).toEqual(
      PUBLICLY_MARKETED_SERVICE_CATEGORIES
    );
    expect([...CLINICAL_REVIEW_HOLD_SLUGS].sort()).toEqual(
      [
        "oral-soft-tissue-biopsy",
        "dental-implant-surgery",
        "ingrown-toenail-procedure",
        "orthotic-home-care",
        "punch-biopsy-skin-lesion",
        "skin-lesion-excision",
        "cataract-surgery-recovery",
        "minor-eyelid-procedure",
      ].sort()
    );
  });

  it("marks the specialty on the pricing link without a tracking query", () => {
    const html = renderToStaticMarkup(
      <SpecialtyAcquisitionLink specialty="oral-surgery" href="/pricing">
        View plans
      </SpecialtyAcquisitionLink>
    );
    expect(html).toContain('href="/pricing"');
    expect(html).toContain('data-originating-specialty="oral-surgery"');
    expect(html).not.toContain("?");
  });
});
