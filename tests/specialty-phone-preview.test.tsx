import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MarketingSpecialtyPhone } from "@/app/(marketing)/components/marketing-specialty-phone";
import { SpecialtyAcquisitionLink } from "@/app/(marketing)/components/specialty-acquisition-link";
import { MarketingVerticalHero } from "@/app/(marketing)/components/marketing-vertical-hero";
import {
  DERMATOLOGY_LANDING,
  OPHTHALMOLOGY_LANDING,
  ORAL_SURGERY_LANDING,
  PODIATRY_LANDING,
} from "@/lib/marketing/specialty-landing-copy";
import { DENTAL_LANDING } from "@/lib/marketing/vertical-landing";

const PREVIEWS = [
  ORAL_SURGERY_LANDING,
  PODIATRY_LANDING,
  DERMATOLOGY_LANDING,
  OPHTHALMOLOGY_LANDING,
] as const;

describe("specialty demonstration phones", () => {
  it("shows a non-clinical patient-page layout for each new specialty", () => {
    for (const landing of PREVIEWS) {
      expect(landing.phonePreview).toBeDefined();
      const html = renderToStaticMarkup(
        <MarketingSpecialtyPhone preview={landing.phonePreview!} />
      );
      expect(html).toContain(landing.phonePreview!.title);
      expect(html).toContain(">Sample<");
      expect(html).toContain("Sample practice");
      expect(html).toContain("/marketing/iphone-frame.webp");
      expect(html).toContain('aria-hidden="true"');
      expect(html.toLowerCase()).not.toMatch(
        /biopsy|implant|toenail|orthotic|excision|cataract|eyelid|medication/
      );
    }
  });

  it("keeps the original dental pathway and replaces the new hero with the phone", () => {
    const dental = renderToStaticMarkup(
      <MarketingVerticalHero
        content={DENTAL_LANDING}
        secondary={<a href="#workflow">See how it works</a>}
      />
    );
    expect(dental).toContain("How patients receive dental guidance");
    expect(dental).not.toContain("data-specialty-phone");

    const oral = renderToStaticMarkup(
      <MarketingVerticalHero
        content={ORAL_SURGERY_LANDING}
        secondary={<a href="#workflow">See how it works</a>}
        visual={
          <MarketingSpecialtyPhone
            preview={ORAL_SURGERY_LANDING.phonePreview!}
          />
        }
      />
    );
    expect(oral).toContain("Your postoperative guide");
    expect(oral).toContain(
      "Demonstration of the patient page. Not a published clinical template."
    );
    expect(oral).not.toContain(
      "How patients receive oral surgery instructions"
    );
    expect(oral).toContain(ORAL_SURGERY_LANDING.hero.h1);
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
