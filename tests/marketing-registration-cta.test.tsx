import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/headers", () => ({
  headers: async () =>
    new Headers({
      host: "localhost:3000",
      "x-forwarded-proto": "http",
    }),
}));

import MarketingAboutPage from "@/app/(marketing)/%5Fmarketing/about/page";
import MarketingClinicsPage from "@/app/(marketing)/%5Fmarketing/clinics/page";
import MarketingDentalPage from "@/app/(marketing)/%5Fmarketing/dental/page";
import MarketingHomePage from "@/app/(marketing)/%5Fmarketing/page";
import MarketingPricingPage from "@/app/(marketing)/%5Fmarketing/pricing/page";
import {
  cataloguePlanCta,
  EXPLORE_PLANS_LABEL,
  GET_STARTED_LABEL,
  SELECT_PLAN_LABEL,
  VIEW_PLANS_LABEL,
} from "@/lib/marketing/registration-cta";
import { marketingRegistrationOffer } from "@/lib/marketing/registration-offer";
import { registrationPlanHref } from "@/lib/marketing/registration-selection";
import { staffAppOrigin } from "@/lib/tenancy/staff-app-origin";

const GET_STARTED = `>${GET_STARTED_LABEL}<`;

function planCard(html: string, id: string): string {
  const marker = `data-plan-card="${id}"`;
  const start = html.indexOf(marker);
  expect(start, id).toBeGreaterThan(-1);
  const end = html.indexOf("</article>", start);
  expect(end, id).toBeGreaterThan(start);
  return html.slice(start, end);
}

function between(html: string, startMarker: string, endMarker: string): string {
  const start = html.indexOf(startMarker);
  const end = html.indexOf(endMarker, start + startMarker.length);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return html.slice(start, end);
}

describe("self-service registration CTAs", () => {
  const previousRoot = process.env.CARE_GUIDE_ROOT_DOMAIN;
  const previousRegistration = process.env.REGISTRATION_ENABLED;

  afterEach(() => {
    if (previousRoot === undefined) {
      delete process.env.CARE_GUIDE_ROOT_DOMAIN;
    } else {
      process.env.CARE_GUIDE_ROOT_DOMAIN = previousRoot;
    }
    if (previousRegistration === undefined) {
      delete process.env.REGISTRATION_ENABLED;
    } else {
      process.env.REGISTRATION_ENABLED = previousRegistration;
    }
  });

  it("keeps the offer off unless REGISTRATION_ENABLED is exactly true", () => {
    const env = (values: Record<string, string>): NodeJS.ProcessEnv =>
      values as unknown as NodeJS.ProcessEnv;

    expect(marketingRegistrationOffer(env({})).enabled).toBe(false);
    expect(
      marketingRegistrationOffer(env({ REGISTRATION_ENABLED: "false" })).enabled
    ).toBe(false);
    expect(
      marketingRegistrationOffer(env({ REGISTRATION_ENABLED: "1" })).enabled
    ).toBe(false);

    const enabled = marketingRegistrationOffer(
      env({
        REGISTRATION_ENABLED: " TRUE ",
        CARE_GUIDE_ROOT_DOMAIN: "riveraftercare.com.au",
      })
    );
    expect(enabled).toEqual({
      enabled: true,
      registerHref: "https://app.riveraftercare.com.au/register",
    });
  });

  it("puts the selected plan and interval on Essential and Practice only", () => {
    const offer = {
      enabled: true,
      registerHref: "https://app.example.com/register",
    } as const;
    expect(
      cataloguePlanCta(
        { id: "essential", ctaLabel: "Request a demo", ctaHref: "/contact" },
        offer,
        "yearly"
      )
    ).toEqual({
      label: SELECT_PLAN_LABEL,
      href: registrationPlanHref(offer.registerHref, "essential", "yearly"),
      assisted: null,
    });
    expect(
      cataloguePlanCta(
        { id: "practice", ctaLabel: "Request a demo", ctaHref: "/contact" },
        offer,
        "monthly"
      ).href
    ).toBe(registrationPlanHref(offer.registerHref, "practice", "monthly"));

    expect(
      cataloguePlanCta(
        { id: "group", ctaLabel: "Talk to us", ctaHref: "/contact" },
        offer,
        "yearly"
      )
    ).toEqual({
      label: "Talk to us",
      href: "/contact",
      assisted: null,
    });

    const disabled = { enabled: false as const };
    expect(
      cataloguePlanCta(
        { id: "practice", ctaLabel: "Request a demo", ctaHref: "/contact" },
        disabled,
        "yearly"
      )
    ).toEqual({
      label: "Request a demo",
      href: "/contact",
      assisted: null,
    });
  });

  it("reads the flag at build time without a request or a second flag", () => {
    const offer = readFileSync("lib/marketing/registration-offer.ts", "utf8");
    const registerPage = readFileSync("app/(staff)/register/page.tsx", "utf8");

    expect(offer).toContain("isRegistrationEnabled");
    expect(offer).toContain('import "server-only"');
    expect(offer).not.toContain("headers(");
    expect(offer).not.toContain("cookies(");
    expect(offer).not.toContain("NEXT_PUBLIC_");
    expect(offer).not.toContain("getPrisma");
    expect(registerPage).toContain("searchParams");
    expect(registerPage).toContain("registrationSelectionFromSearch");
    expect(registerPage).not.toContain("getPrisma");
    expect(
      readFileSync("app/(marketing)/marketing.module.css", "utf8")
    ).toContain(".nav a.navCommercial");
    expect(
      readFileSync("lib/marketing/registration-cta.ts", "utf8")
    ).not.toContain("Start free trial");
  });

  it("preserves the current marketing CTAs while registration is disabled", async () => {
    process.env.CARE_GUIDE_ROOT_DOMAIN = "localhost";
    delete process.env.REGISTRATION_ENABLED;

    const home = renderToStaticMarkup(await MarketingHomePage());
    const pricing = renderToStaticMarkup(await MarketingPricingPage());
    const clinics = renderToStaticMarkup(await MarketingClinicsPage());
    const dental = renderToStaticMarkup(await MarketingDentalPage());

    for (const html of [home, pricing, clinics, dental]) {
      expect(html).not.toContain("Start free trial");
      expect(html).not.toContain(">Get started</a>");
      expect(html).not.toContain(VIEW_PLANS_LABEL);
      expect(html).not.toContain(SELECT_PLAN_LABEL);
      expect(html).not.toContain("/register");
    }

    expect(home).toContain("View the demo");
    expect(home).toContain("See how it works");
    expect(home).toContain("Request a demo");
    expect(home).toContain(">Bring your aftercare online.<");
    expect(home).toContain(
      "Create your clinic&#x27;s branded aftercare experience. Choose the plan that fits your practice and start sharing clear, accessible guidance with your patients."
    );
    expect(home).not.toContain(
      "Tell us how your clinic currently shares treatment"
    );

    expect(pricing).toContain(
      "Professional aftercare, built around your practice."
    );
    expect(pricing).toContain(
      "All new clinics on Essential and Practice receive a 14-day free trial."
    );
    expect(planCard(pricing, "essential")).toContain("Request a demo");
    expect(planCard(pricing, "essential")).toContain('href="/contact"');
    expect(planCard(pricing, "practice")).toContain("Request a demo");
    expect(planCard(pricing, "group")).toContain("Talk to us");
    expect(planCard(pricing, "group")).toContain('href="/contact"');
    expect(pricing).toContain(">Tell us about your practice.<");
    expect(pricing).not.toContain("Need help choosing a plan?");
    expect(pricing).not.toContain("Billing interval");
    expect(pricing).toContain(
      "Group is arranged with River Aftercare and does not include this trial."
    );

    expect(clinics).toContain("Request a demo");
    expect(clinics).toContain("Tell us about your clinic");
    expect(dental).toContain("Request a demo");
    expect(dental).toContain("View pricing");
  });

  it("links Essential and Practice to registration and leaves Group assisted", async () => {
    process.env.CARE_GUIDE_ROOT_DOMAIN = "localhost";
    process.env.REGISTRATION_ENABLED = "true";
    const registerHref = `${staffAppOrigin()}/register`;

    const home = renderToStaticMarkup(await MarketingHomePage());
    const pricing = renderToStaticMarkup(await MarketingPricingPage());
    const clinics = renderToStaticMarkup(await MarketingClinicsPage());
    const dental = renderToStaticMarkup(await MarketingDentalPage());
    const about = renderToStaticMarkup(await MarketingAboutPage());

    const homeHero = between(home, "<main", 'data-mk-chapter="closing"');
    const heroActions = between(homeHero, 'data-mk-hero-actions=""', "</div>");
    expect(heroActions).toContain(VIEW_PLANS_LABEL);
    expect(heroActions).toContain('href="/pricing"');
    expect(heroActions).toContain("See how it works");
    expect(heroActions).toContain('href="#how-it-works"');
    expect(heroActions).toContain("secondary");
    expect((heroActions.match(/<a\b/g) ?? []).length).toBe(2);
    expect(heroActions).not.toContain("Request a demo");
    expect(heroActions).not.toContain("View the demo");
    expect(heroActions).not.toContain("textLink");
    expect(homeHero).not.toContain("heroQuiet");
    expect(homeHero).not.toContain("Request a demo");
    expect(homeHero).not.toContain("/register");
    expect(home).toContain(
      "Digital patient aftercare for clinics and practices"
    );
    expect(home).toContain("Aftercare that still feels like your clinic.");
    expect(home).not.toContain("14-day free trial");

    const homeClose = between(home, 'data-mk-chapter="closing"', "<footer");
    expect(homeClose).toContain(GET_STARTED);
    expect(homeClose).toContain('href="/pricing"');
    expect(homeClose).toContain("closingCtaAction");
    expect(homeClose).toContain(
      "Create your clinic&#x27;s branded aftercare experience. Choose the plan that fits your practice and start sharing clear, accessible guidance with your patients."
    );
    expect(homeClose).not.toContain("Request a demo");
    expect(homeClose).not.toContain('href="/contact"');
    expect(homeClose).not.toContain("verticalCtaActions");
    expect(homeClose).not.toContain("/register");
    expect(home.slice(home.lastIndexOf("<footer"))).not.toContain(
      ">Get started</a>"
    );
    expect((home.match(/>Get started<\/a>/g) ?? []).length).toBe(3);

    expect(pricing).toContain(
      "Professional aftercare, built around your practice."
    );
    expect(pricing).toContain(
      "All new clinics on Essential and Practice receive a 14-day free trial."
    );
    expect(pricing).not.toContain("eligible new clinics");
    expect(pricing).toContain(
      "The trial is not available to clinics that have already started a trial or previously subscribed to River Aftercare."
    );
    expect(pricing).toContain("A valid payment method is required.");
    expect(pricing).toContain(
      "You can cancel before the trial ends to avoid the first subscription charge."
    );
    expect(pricing).toContain(
      "Group is arranged with River Aftercare and does not include this trial."
    );
    expect(pricing).not.toContain("Need help choosing a plan?");
    expect(pricing).not.toContain("Request a demo");
    expect(pricing).toContain("Billing interval");
    expect(pricing).not.toContain(">Tell us about your practice.<");

    for (const id of ["essential", "practice"] as const) {
      const card = planCard(pricing, id);
      expect(card).toContain(SELECT_PLAN_LABEL);
      expect(card).toContain(
        `href="${registrationPlanHref(registerHref, id, "monthly").replaceAll("&", "&amp;")}"`
      );
      expect(card).not.toContain("Request a demo");
      expect(card).not.toContain('href="/contact"');
    }

    const group = planCard(pricing, "group");
    expect(group).toContain("Talk to us");
    expect(group).toContain('href="/contact"');
    expect(group).not.toContain(SELECT_PLAN_LABEL);
    expect(group).not.toContain("/register");

    const dentalMain = between(dental, "<main", 'data-mk-chapter="closing"');
    expect(dentalMain).toContain(VIEW_PLANS_LABEL);
    expect(dentalMain).not.toContain("Request a demo");
    expect(dentalMain).toContain("View the dental demo");
    expect(dentalMain).not.toContain("/register");
    const dentalClose = between(dental, 'data-mk-chapter="closing"', "<footer");
    expect(dentalClose).toContain(VIEW_PLANS_LABEL);
    expect(dentalClose).not.toContain("View the dental demo");
    expect(dentalClose).toContain(
      "Choose a plan and publish the instructions your practice approves."
    );
    expect(dentalClose).not.toContain("Request a demo");
    expect(dentalClose).not.toContain("View pricing");
    expect(dentalClose).not.toContain("/register");

    const clinicsMain = between(clinics, "<main", 'data-mk-chapter="closing"');
    expect(clinicsMain).toContain(EXPLORE_PLANS_LABEL);
    expect(clinicsMain).not.toContain("Request a demo");
    expect(clinicsMain).toContain("Explore clinic types");
    expect(clinicsMain).toContain("Tell us about your clinic");
    expect(clinicsMain).not.toContain("/register");
    const clinicsClose = between(
      clinics,
      'data-mk-chapter="closing"',
      "<footer"
    );
    expect(clinicsClose).toContain(EXPLORE_PLANS_LABEL);
    expect(clinicsClose).not.toContain("Request a demo");
    expect(clinicsClose).not.toContain("/register");

    const aboutClose = between(about, 'data-mk-chapter="closing"', "<footer");
    expect(aboutClose).toContain(VIEW_PLANS_LABEL);
    expect(aboutClose).not.toContain("Request a demo");
    expect(aboutClose).not.toContain("View pricing");
    expect(aboutClose).not.toContain(">Get started</a>");
    expect((about.match(/>Get started<\/a>/g) ?? []).length).toBe(2);

    for (const html of [home, clinics, dental, about]) {
      expect(html).not.toContain("/register");
      expect(html).not.toContain("commercialPlan=");
      expect(html).not.toContain("billingInterval=");
    }
    expect(pricing).toContain(
      `href="${registerHref}?plan=essential&amp;interval=monthly"`
    );
    expect(pricing).toContain(
      `href="${registerHref}?plan=practice&amp;interval=monthly"`
    );
    expect(pricing).not.toContain("plan=group");
  });
});
