import { JSDOM } from "jsdom";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MarketingVerticalLanding } from "@/app/(marketing)/components/marketing-vertical-landing";
import { VERTICAL_LANDINGS } from "@/lib/marketing/vertical-landing";

const DEMO_HREF = "http://demodental.localhost:3000/extraction";
const PRICING_LABEL = "Plans from A$39/month";
const PRICING_LINE =
  "Plans from A$39/month. Essential and Practice include a 14-day free trial for eligible new clinics. A valid payment method is required.";

const cases = [
  {
    path: "/dental",
    h1: "Digital post-operative instructions for dental practices.",
    previewH1:
      "Make post-treatment instructions part of your dental experience.",
    procedure:
      "Create and share practice-approved post-operative instructions for dental extractions and other treatments your practice provides. Your clinicians remain in control of the guidance published for patients.",
    precedingTag: "P",
    secondary: ["View the dental demo", DEMO_HREF],
  },
  {
    path: "/oral-surgery",
    h1: "Digital post-operative instructions for oral surgery practices.",
    previewH1:
      "Postoperative instructions patients can reopen after they leave.",
    procedure:
      "Publish your practice's approved post-operative instructions for surgical extractions and other oral surgery procedures, using guidance written and approved by your clinicians.",
    precedingTag: "UL",
    secondary: ["See how it works", "#workflow"],
  },
] as const;

function renderLanding(
  path: keyof typeof VERTICAL_LANDINGS,
  releaseView: "public" | "platform" = "public"
) {
  const content = VERTICAL_LANDINGS[path];
  return new JSDOM(
    renderToStaticMarkup(
      <MarketingVerticalLanding
        content={content}
        staffHref="http://app.localhost:3000/login"
        demoHref={DEMO_HREF}
        jsonLd={{ "@context": "https://schema.org", "@graph": [] }}
        releaseView={releaseView}
      />
    )
  ).window.document;
}

function linksIn(element: Element) {
  return Array.from(element.querySelectorAll("a"));
}

describe("dental and oral surgery marketing", () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each(cases)("$path renders approved copy and CTAs", (page) => {
    vi.stubEnv("REGISTRATION_ENABLED", "true");
    vi.stubEnv("CARE_GUIDE_ROOT_DOMAIN", "localhost");
    const document = renderLanding(page.path);
    const hero = document.querySelector("[data-mk-vertical-hero]")!;
    const heroActions = hero.querySelector("[data-mk-hero-actions]")!;
    const close = document.querySelector('[data-mk-chapter="closing"]')!;
    const guidance = document.querySelector(
      `[aria-labelledby="${page.path.slice(1)}-guidance"]`
    )!;

    expect(
      Array.from(document.querySelectorAll("h1"), (h) => h.textContent)
    ).toEqual([page.h1]);
    const paragraph = Array.from(guidance.querySelectorAll("p")).find(
      (p) => p.textContent === page.procedure
    );
    expect(paragraph?.previousElementSibling?.tagName).toBe(page.precedingTag);
    expect(paragraph?.nextElementSibling).toBeNull();
    expect(guidance.querySelector("h3")).toBeNull();
    expect(document.body.textContent).not.toMatch(/implant|wisdom/i);

    expect(
      linksIn(heroActions).map((a) => [a.textContent, a.getAttribute("href")])
    ).toEqual([
      ["View plans", "/pricing"],
      page.secondary,
    ]);
    expect(
      linksIn(close).map((a) => [a.textContent, a.getAttribute("href")])
    ).toEqual([["View plans", "/pricing"]]);

    for (const [section, location] of [
      [heroActions, "hero"],
      [close, "close"],
    ] as const) {
      const plans = linksIn(section)[0];
      expect(plans.getAttribute("data-river-analytics-event")).toBe(
        "pricing_cta_click"
      );
      expect(plans.getAttribute("data-river-analytics-cta-type")).toBe(
        "view_plans"
      );
      expect(plans.getAttribute("data-river-analytics-cta-location")).toBe(
        location
      );
    }
    if (page.path === "/dental") {
      const demo = linksIn(heroActions)[1];
      expect(demo.getAttribute("data-river-analytics-event")).toBe(
        "demo_view_click"
      );
      expect(demo.getAttribute("data-river-analytics-cta-type")).toBe("view_demo");
      expect(demo.getAttribute("data-river-analytics-cta-location")).toBe("hero");
    }

    const pricing = heroActions.nextElementSibling!;
    expect(pricing.tagName).toBe("P");
    expect(pricing.textContent).toBe(PRICING_LINE);
    expect(pricing.querySelector("a, button, [role], [tabindex]")).toBeNull();
    expect(
      pricing.getAttributeNames().filter((name) =>
        name.startsWith("data-river-analytics-")
      )
    ).toEqual([]);
    expect(close.textContent).not.toContain(PRICING_LABEL);
  });

  it.each(cases)(
    "$path leaves the internal specialty preview unchanged",
    (page) => {
      vi.stubEnv("REGISTRATION_ENABLED", "true");
      vi.stubEnv("CARE_GUIDE_ROOT_DOMAIN", "localhost");
      const preview = renderLanding(page.path, "platform");
      expect(preview.querySelector("h1")?.textContent).toBe(page.previewH1);
      expect(preview.body.textContent).not.toContain(page.procedure);
      expect(preview.body.textContent).not.toContain(PRICING_LABEL);
      expect(
        linksIn(preview.body).some((a) => a.textContent === "Request a demo")
      ).toBe(false);
    }
  );

  it.each([
    "/cosmetic-clinics",
    "/physiotherapy",
    "/chiropractic",
    "/podiatry",
    "/dermatology",
    "/ophthalmology",
  ] as const)("%s does not get the new demo links or pricing line", (path) => {
    vi.stubEnv("REGISTRATION_ENABLED", "true");
    vi.stubEnv("CARE_GUIDE_ROOT_DOMAIN", "localhost");
    const document = renderLanding(path);
    expect(
      linksIn(document.body).some((a) => a.textContent === "Request a demo")
    ).toBe(false);
    expect(document.body.textContent).not.toContain(PRICING_LABEL);
  });
});
