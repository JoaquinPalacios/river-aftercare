import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/headers", () => ({
  headers: async () =>
    new Headers({
      host: "localhost:3000",
      "x-forwarded-proto": "http",
    }),
}));

import MarketingPricingPage from "@/app/(marketing)/%5Fmarketing/pricing/page";
import { MarketingPlanCards } from "@/app/(marketing)/components/marketing-plan-cards";
import {
  annualSavingFraction,
  formatAudInclGst,
  LAUNCH_PLANS,
  PLAN_COMPARISON_CONTROL_LABEL,
  PLAN_COMPARISON_PANEL_ID,
  PLAN_COMPARISON_ROWS,
  PLAN_COMPARISON_SUPPORT_FEATURE,
  PLAN_PRICES,
  PRICING_NOTES,
  PRICING_PRIORITY_SUPPORT_LABEL,
  PRICING_SHARING_FEATURE_LABEL,
  PRICING_STANDARD_SUPPORT_LABEL,
  PRICING_TYPOGRAPHY_FEATURE_LABEL,
} from "@/lib/marketing/plans";

const PRICING_TRIAL_SELECTION_NOTE =
  "14-day free trial for new clinics. A valid payment method is required. The subscription converts to this paid plan unless you cancel before the trial ends.";

const UNSUPPORTED_SUPPORT_COPY = [
  "same-day support",
  "24-hour response",
  "2-hour response",
  "dedicated support",
  "guaranteed turnaround",
  "24/7 support",
  "emergency support",
  "clinical support",
  "phone support",
  "dedicated account management",
  "Premium support",
  "VIP support",
  "Enterprise support",
  "Account manager",
] as const;

describe("marketing pricing page", () => {
  const previousRoot = process.env.CARE_GUIDE_ROOT_DOMAIN;

  beforeEach(() => {
    process.env.CARE_GUIDE_ROOT_DOMAIN = "localhost";
  });

  afterEach(() => {
    if (previousRoot === undefined) {
      delete process.env.CARE_GUIDE_ROOT_DOMAIN;
    } else {
      process.env.CARE_GUIDE_ROOT_DOMAIN = previousRoot;
    }
  });

  it("publishes production launch plans without roadmap or provisional copy", async () => {
    const html = renderToStaticMarkup(await MarketingPricingPage());

    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain(
      "Professional aftercare, built around your practice."
    );
    expect(html).toContain(
      "Choose the River Aftercare plan that suits your clinic, from branded digital patient guidance for a single location to flexible content management and multi-location support. All new clinics on Essential and Practice receive a 14-day free trial."
    );
    const heroStart = html.indexOf('data-mk-page-hero="pricing"');
    const heroEnd = html.indexOf('data-mk-chapter="soft"');
    const hero = html.slice(heroStart, heroEnd);
    expect(heroStart).toBeGreaterThan(-1);
    expect(heroEnd).toBeGreaterThan(heroStart);
    expect(hero).toContain(
      "All new clinics on Essential and Practice receive a 14-day free trial."
    );
    expect(hero).not.toMatch(/payment details|starts charging|cancel/i);
    expect(html).toContain('data-mk-page-hero="pricing"');
    expect(html).toContain("mkPageWaveInnerPage");
    expect(html).not.toContain("mkPageWavePricing");
    expect(html).toContain("headingBlock");
    expect(html).toContain("headingFollow");
    expect(html).toContain("noteCard");
    expect((html.match(/noteCard/g) ?? []).length).toBe(3);
    expect(html).toContain("Subscription benefits");
    expect(html).not.toContain("Clear pricing");
    expect(html).not.toContain("Annual billing");
    expect(html).toContain("What these prices include");
    expect(html).not.toContain("pricingNotesBand");
    expect(html).not.toContain("laterList");
    expect(html).not.toContain("Coming after launch");
    expect(html).not.toContain("Commercial notes");
    expect(html).not.toContain("working pricing");
    expect(html).not.toContain("Working Australian pricing");
    expect(html).not.toContain("provisional");
    expect(html).not.toContain("still being finalised");
    expect(html).not.toContain("self-serve billing");
    expect(html).not.toContain("coming soon");

    const styles = readFileSync("app/(marketing)/marketing.module.css", "utf8");
    const tokens = readFileSync("app/(marketing)/marketing.css", "utf8");
    expect(tokens).toContain(
      "--mk-intro-content-gap: clamp(1.25rem, 2vw, 1.5rem)"
    );
    expect(styles).toContain(".noteCard");
    const noteGridRule = styles.slice(
      styles.indexOf("  .noteGrid {"),
      styles.indexOf("  .contactFormRow {")
    );
    expect(noteGridRule).toContain(
      "grid-template-columns: repeat(3, minmax(0, 1fr))"
    );
    const intervalRule = styles.slice(
      styles.indexOf(".planInterval {"),
      styles.indexOf(".planInterval legend")
    );
    expect(intervalRule).toContain(
      "margin: var(--mk-heading-content-gap) 0 1.35rem"
    );
    expect(intervalRule).toContain("align-items: center");
    expect(intervalRule).toContain("gap: 0.45rem 0.65rem");
    expect(styles).toContain(".planFootnote");
    expect(styles).toContain(".planCompare");
    expect(styles).toContain(".planCompareTrigger");
    expect(styles).toContain("min-height: 2.75rem");
    const compareCss = styles.slice(
      styles.indexOf(".planCompare {"),
      styles.indexOf(".noteCard,")
    );
    expect(compareCss).not.toContain("overflow-x: auto");
    expect(compareCss).not.toContain("overflow-x: scroll");
    expect(compareCss).toContain("display: block");
    expect(compareCss).toContain("@media (min-width: 64rem)");
    expect(compareCss).toContain("display: table");
    expect(compareCss).toContain("margin: 2.5rem 0 0");
    expect(compareCss).not.toContain("margin: 1.15rem 0 0");
    expect(compareCss).toMatch(
      /@media \(min-width: 64rem\)\s*\{\s*\.planCompare\s*\{\s*margin-top:\s*3rem;/
    );
    const footnoteRule = styles.slice(
      styles.indexOf(".planFootnote {"),
      styles.indexOf(".planCompare {")
    );
    expect(footnoteRule).toContain("margin: 0.75rem 0 0");
    const planFeaturesRule = styles.slice(
      styles.indexOf(".planFeatures {"),
      styles.indexOf(".planFeatures li")
    );
    expect(planFeaturesRule).toContain("align-content: start");
    expect(planFeaturesRule).toContain("gap: 1rem");
    expect(planFeaturesRule).toContain("flex: none");
    expect(planFeaturesRule).not.toContain("flex: 1");
    expect(planFeaturesRule).not.toContain("space-between");
    expect(planFeaturesRule).not.toContain("space-around");
    expect(planFeaturesRule).not.toContain("space-evenly");
    const planCtaRule = styles.slice(
      styles.indexOf(".planCta {"),
      styles.indexOf(".planFootnoteRef {")
    );
    expect(planCtaRule).toContain("margin-top: auto");
    expect(styles).toContain("font-size: 1rem");
    expect(styles).toContain("inset 0 1px 0");
    expect(styles).toContain(
      "color-mix(in srgb, var(--mk-brand) 20%, var(--mk-card-line))"
    );

    expect(html).toContain(
      formatAudInclGst(PLAN_PRICES.essential.monthlyAudInclGst)
    );
    expect(html).toContain("per month");
    expect(html).not.toContain(
      formatAudInclGst(PLAN_PRICES.essential.annualAudInclGst)
    );
    expect(html).toContain(
      formatAudInclGst(PLAN_PRICES.practice.monthlyAudInclGst)
    );
    expect(html).not.toContain(
      formatAudInclGst(PLAN_PRICES.practice.annualAudInclGst)
    );
    expect(html).not.toContain("Second location:");
    expect(html).not.toContain("Third and subsequent");
    expect(html).not.toContain("Additional location");
    expect(html).not.toContain("A$49");
    expect(html).not.toContain("A$59");
    expect(html).not.toContain("A$129");
    expect(html).not.toContain("A$490");
    expect(html).not.toContain("A$590");
    expect(html).not.toContain("A$1,290");
    expect(html).not.toContain("A$79");
    expect(html).not.toContain("A$790");
    expect(html).not.toContain("A$40");
    expect(html).not.toContain("A$359");
    expect(html).not.toContain("A$3,590");
    expect(html).not.toContain("A$399");
    expect(html).not.toContain("A$3,990");
    expect(html).not.toContain("A$449");
    expect(html).not.toContain("A$4,490");
    expect(html).toContain("All prices are in Australian dollars.");
    expect(html).not.toContain("All prices include GST.");
    expect(html).not.toContain("GST included");
    expect(html).not.toContain("include GST");
    expect(html).not.toContain("includes GST");
    expect(html).not.toContain("plus GST");
    expect(html).not.toMatch(/\bGST\b/);
    expect(html).not.toContain("2 months free");
    expect(html).not.toContain("A$390/year");
    expect(html).not.toContain("A$990/year");
    expect(html).not.toContain("12 months for the price of 10");
    expect(html).toContain(PRICING_TRIAL_SELECTION_NOTE);
    expect(html).not.toContain("billed annually");
    expect(html).not.toContain("16.7%");
    expect(html).not.toContain("Additional site");
    expect(html).toContain("Custom pricing");
    expect(html).toContain("Recommended");
    expect(html).toContain(LAUNCH_PLANS[0].name);
    expect(html).toContain(LAUNCH_PLANS[1].name);
    expect(html).toContain(LAUNCH_PLANS[2].name);
    expect(html).toContain("River Aftercare guide templates");
    expect(html).toContain("Print / Save PDF");
    expect(html).toContain("Create and edit up to 2 custom clinic guides");
    expect(html).not.toContain(">Up to 2 custom clinic guides<");
    expect(html).toContain("Up to 30 custom clinic guides");
    expect(html).toContain("Up to 2 clinic team members");
    expect(html).toContain("Up to 5 clinic team members");
    expect(html).not.toContain("active custom");
    expect(html).toContain(
      "Multi-location practice? Talk to us about your setup."
    );
    expect(html).not.toContain("Need a larger guide library? Talk to us.");
    expect(html).not.toContain("Create and adapt clinic aftercare");
    expect(html).not.toContain("Guide and section controls");
    expect(html).not.toContain("Local clinic instructions");
    expect(html).not.toContain("Create and edit your own aftercare guides");
    expect(html).toContain("Edit up to 2 River Aftercare templates");
    expect(html).toContain("Edit up to 30 River Aftercare templates");
    expect(html).toContain("Up to 4 clinic-owned guides in total");
    expect(html).toContain(
      "Up to 40 clinic-owned guides across custom guides and edited River Aftercare templates"
    );
    expect(html).not.toContain("Up to 40 clinic-owned guides in total");
    expect(html).not.toContain("Up to 60");
    expect(html).not.toContain("Add clinic-specific instructions");
    expect(html).not.toContain("Richer branding");
    expect(html).not.toContain("hide River Aftercare attribution");
    expect(html).not.toContain("Shared guides");
    expect(html).toContain(PRICING_TYPOGRAPHY_FEATURE_LABEL);
    expect(html).toContain(PRICING_SHARING_FEATURE_LABEL);
    expect(html).toContain("Durable patient guide URLs");
    expect(html).not.toContain("Permanent guide URLs");
    expect(html).not.toContain("named seats");
    expect(html).not.toContain("per-seat");
    expect(html).not.toContain("extra seat");
    expect(html).not.toContain("extra-seat");
    expect(html).not.toContain("Extra seats");
    expect(html).not.toContain("per-guide");
    expect(html).not.toContain("extra guide");
    expect(html).not.toContain("extra-guide");
    expect(html).not.toContain("Additional guides");
    expect(html).not.toContain("operator extra");
    expect(html).not.toContain("users billed separately");
    expect(html).toContain('id="pricing-typography-note"');
    expect(html).toContain("planFootnote");
    expect(html).toContain("planFootnoteRef");
    expect(html).toContain(
      "* Choose from six curated professional typefaces. Need another? Ask us — additional options can be reviewed subject to availability."
    );
    expect(html).not.toContain("Choose from a curated set of professional");
    expect(html).not.toContain("Open Sans");
    expect(html).not.toContain("Montserrat");
    expect(html).not.toContain("Poppins");
    expect(html).not.toContain("Curated dental guide library");
    expect(html).not.toContain("Broader dental template library");
    expect(html).not.toContain("Patient check-ins");
    expect(html).not.toContain("Choose the shape that matches your practice");
    expect(html).toContain("Choose the plan that fits your practice");
    expect(html).not.toContain("Connected aftercare plans");
    expect(html).not.toContain("Connected recovery plans");
    expect(html).toContain("Start with trusted guidance, then make it yours");
    expect(html).toContain("Clinics remain responsible for approving");
    expect(html).toContain("numberedStepIndex");
    expect(html).toContain("numberedStepRule");
    expect(html).toContain("numberedStepTitle");
    expect(html).not.toContain("Wisdom Teeth");
    expect(html).not.toContain("Dental Implant");
    expect(html).not.toContain("Periodontal Deep Cleaning");
    expect(html).not.toContain("Root Canal");
    expect(html).not.toContain("storyIndex");
    expect(html).not.toContain("frictionIndex");
    expect(html).not.toContain("A$249");
    expect(html).not.toContain("A$499");
    expect(html).not.toContain("A$298");
    expect(html).not.toContain("298");
    expect(html).not.toContain("pay for 10 months");
    expect(html).toContain('href="/contact"');
    expect(html).not.toContain("analytics dashboard");
    expect(html).not.toContain("SMS");
    expect(html).not.toContain("custom domain");
    expect(html).toContain(
      "monitoring, persisted patient check-ins, CRM, messaging, or PMS integrations"
    );
    expect(html).toContain("or PMS integrations");
    expect(html).not.toContain("<form");
    expect(html).not.toContain("/_marketing");
    expect(html).not.toContain("/_sites");
    expect(html).not.toContain("Riverside Dental Demo —");

    const essentialBlock = html.slice(
      html.indexOf('id="plan-essential"'),
      html.indexOf('id="plan-practice"')
    );
    const practiceBlock = html.slice(
      html.indexOf('id="plan-practice"'),
      html.indexOf('id="plan-group"')
    );
    const groupBlock = html.slice(
      html.indexOf('id="plan-group"'),
      html.indexOf('id="pricing-typography-note"')
    );
    const comparisonBlock = html.slice(html.indexOf("data-mk-plan-comparison"));
    expect(essentialBlock).toContain("1 practice / location");
    expect(essentialBlock).toContain("River Aftercare guide templates");
    expect(essentialBlock).toContain(
      "Create and edit up to 2 custom clinic guides"
    );
    expect(essentialBlock).not.toContain(">Up to 2 custom clinic guides<");
    expect(essentialBlock).toContain("Up to 2 clinic team members");
    expect(essentialBlock).toContain(PRICING_TYPOGRAPHY_FEATURE_LABEL);
    expect(essentialBlock).toContain(PRICING_SHARING_FEATURE_LABEL);
    expect(essentialBlock).toContain('<sup aria-hidden="true">*</sup>');
    expect(essentialBlock).toContain('href="#pricing-typography-note"');
    expect(essentialBlock).not.toContain("Permanent guide URLs");
    expect(essentialBlock).not.toContain("QR-ready sharing");
    expect(essentialBlock).not.toContain("Print / Save PDF");
    expect(essentialBlock).not.toContain(
      "Clinic contact and emergency information"
    );
    expect(essentialBlock).not.toContain(
      "Light, Dark and System patient presentation"
    );
    expect(essentialBlock).not.toContain("Branded patient aftercare pages");
    expect(essentialBlock).not.toContain("Patient check-ins");
    expect(essentialBlock).not.toContain("Connected aftercare");
    expect(essentialBlock).not.toContain("Additional locations");
    expect(practiceBlock).toContain("Everything in Essential");
    expect(practiceBlock).toContain("Up to 30 custom clinic guides");
    expect(practiceBlock).toContain("Edit up to 30 River Aftercare templates");
    expect(practiceBlock).toContain(
      "Up to 40 clinic-owned guides across custom guides and edited River Aftercare templates"
    );
    expect(essentialBlock).not.toContain("Assisted setup");
    expect(practiceBlock).toContain("Up to 5 clinic team members");
    expect(practiceBlock).toContain("Assisted setup");
    expect(practiceBlock).toContain(PRICING_PRIORITY_SUPPORT_LABEL);
    expect(practiceBlock).not.toContain(PRICING_STANDARD_SUPPORT_LABEL);
    expect(essentialBlock).not.toContain(PRICING_STANDARD_SUPPORT_LABEL);
    expect(essentialBlock).not.toContain(PRICING_PRIORITY_SUPPORT_LABEL);
    expect(groupBlock).not.toContain(PRICING_STANDARD_SUPPORT_LABEL);
    expect(practiceBlock).not.toContain(
      "Create and edit your own aftercare guides"
    );
    expect(practiceBlock).not.toContain("Add clinic-specific instructions");
    expect(practiceBlock).not.toContain("Create and adapt clinic aftercare");
    expect(practiceBlock).not.toContain("Guide and section controls");
    expect(practiceBlock).not.toContain("Local clinic instructions");
    expect(practiceBlock).not.toContain(PRICING_TYPOGRAPHY_FEATURE_LABEL);
    expect(practiceBlock).toContain(
      "Multi-location practice? Talk to us about your setup."
    );
    expect(practiceBlock).not.toContain("Need a larger guide library");
    expect(practiceBlock).not.toContain("A$49");
    expect(practiceBlock).not.toContain("A$490");
    expect(practiceBlock).not.toContain("A$59");
    expect(practiceBlock).not.toContain("A$590");
    expect(groupBlock).toContain("Custom pricing");
    expect(groupBlock).not.toContain("A$");
    expect(groupBlock).toContain("Talk to us");
    expect(groupBlock).toContain(
      "For organisations that need coordinated rollout and tailored support across their practices."
    );
    expect(groupBlock).not.toContain("central management");
    expect(groupBlock).toContain("Coordinated rollout across practices");
    expect(groupBlock).toContain("Custom onboarding");
    expect(groupBlock).toContain("Priority support");
    expect(groupBlock).toContain("Tailored account setup");
    expect(groupBlock).not.toContain("central permissions");
    expect(groupBlock).not.toContain("master guide governance");
    expect(html).toContain('data-plan-card="essential"');
    expect(html).toContain('data-plan-card="practice"');
    expect(html).toContain('data-plan-card="group"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain(`aria-controls="${PLAN_COMPARISON_PANEL_ID}"`);
    expect(html).toMatch(
      new RegExp(`id="${PLAN_COMPARISON_PANEL_ID}"[^>]*\\bhidden\\b`)
    );
    expect(comparisonBlock).toContain("Custom clinic guides");
    expect(comparisonBlock).toContain("Clinic team members");
    expect(comparisonBlock).toContain("Up to 2");
    expect(comparisonBlock).toContain("Up to 30");
    expect(comparisonBlock).toContain("Up to 5");
    expect(comparisonBlock).toContain("Editable River Aftercare templates");
    expect(comparisonBlock).toContain("Clinic-owned guides in total");
    expect(comparisonBlock).toContain("Up to 40");
    expect(comparisonBlock).not.toContain(
      "Create and edit clinic-owned guides"
    );
    expect(comparisonBlock).not.toContain(
      'data-comparison-row="create-edit-guides"'
    );
    expect(comparisonBlock).toContain("Print / Save PDF");
    expect(comparisonBlock).toContain("QR sharing");
    expect(comparisonBlock).toContain(
      "Clinic contact and emergency information"
    );
    expect(comparisonBlock).toContain(
      "Light / Dark / System patient presentation"
    );
    expect(comparisonBlock).toContain("Branded patient aftercare pages");
    expect(comparisonBlock).toContain("Durable patient guide URLs");
    expect(comparisonBlock).not.toContain("Permanent guide URLs");
    expect(comparisonBlock).not.toContain("central permissions");
    expect(comparisonBlock).not.toContain("master guide governance");
    expect(comparisonBlock).not.toContain("named-seat");
    expect(comparisonBlock).toContain('data-comparison-row="support"');
    expect(comparisonBlock).not.toContain(
      'data-comparison-row="priority-support"'
    );
    expect(comparisonBlock).toContain(
      `scope="row">${PLAN_COMPARISON_SUPPORT_FEATURE}<`
    );
    expect(comparisonBlock).toContain(PRICING_STANDARD_SUPPORT_LABEL);
    expect(comparisonBlock).toContain(PRICING_PRIORITY_SUPPORT_LABEL);
    const assistedRow = comparisonBlock.slice(
      comparisonBlock.indexOf('data-comparison-row="assisted-setup"')
    );
    const assistedEssential = assistedRow.slice(
      assistedRow.indexOf('data-plan="essential"'),
      assistedRow.indexOf('data-plan="practice"')
    );
    const assistedPractice = assistedRow.slice(
      assistedRow.indexOf('data-plan="practice"'),
      assistedRow.indexOf('data-plan="group"')
    );
    const assistedGroup = assistedRow.slice(
      assistedRow.indexOf('data-plan="group"'),
      assistedRow.indexOf("</tr>")
    );
    expect(assistedEssential).toContain("Not included");
    expect(assistedEssential).not.toContain("planCompareValueIncluded");
    expect(assistedPractice).toContain("Included");
    expect(assistedPractice).toContain("planCompareValueIncluded");
    expect(assistedPractice).not.toContain("Not included");
    expect(assistedGroup).toContain("Custom onboarding");
    expect(html).toContain(
      "Practice includes assisted setup for branding, guidance and patient-facing launch. Group includes custom onboarding."
    );
    expect(html).not.toMatch(/Essential includes assisted setup/i);
    for (const copy of UNSUPPORTED_SUPPORT_COPY) {
      expect(html.toLowerCase()).not.toContain(copy.toLowerCase());
    }
    expect(html).not.toMatch(/\bSLA\b/);
    expect(html).not.toContain("self-serve billing");
    expect(html).not.toContain("Stripe");
  });

  it("includes the onboarding product-truth note as the final reveal item", async () => {
    const html = renderToStaticMarkup(await MarketingPricingPage());
    const marker =
      "Where an appropriate River Aftercare template exists, the clinic can use it as a starting point.";
    const at = html.indexOf(marker);
    expect(at).toBeGreaterThan(-1);
    const around = html.slice(Math.max(0, at - 280), at);
    expect(around).toContain("mkReveal");
    expect(html).toContain("onboardingLayout");
    expect(html).toContain("onboardingSteps");
    expect(html).toContain("onboardingNote");
    expect(html).toContain("data-mk-numbered-steps");
    const layoutAt = html.indexOf("onboardingLayout");
    const stepsAt = html.indexOf("data-mk-numbered-steps");
    const stepsEnd = html.indexOf("</ol>", stepsAt);
    expect(layoutAt).toBeGreaterThan(-1);
    expect(stepsAt).toBeGreaterThan(layoutAt);
    expect(stepsEnd).toBeGreaterThan(stepsAt);
    expect(stepsEnd).toBeLessThan(at);
    expect(html.slice(stepsAt, stepsEnd)).not.toContain("onboardingNote");
    expect(html.slice(stepsEnd, at)).toContain("onboardingNote");
    const styles = readFileSync("app/(marketing)/marketing.module.css", "utf8");
    expect(styles).toMatch(
      /\.onboardingNote\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/
    );
    const desktop = styles.slice(
      styles.lastIndexOf("@media (min-width: 64rem)")
    );
    expect(desktop).toContain(".onboardingNote .copy");
    expect(desktop).toMatch(/max-width:\s*75ch/);
    expect(desktop).toContain("margin-inline: auto");
    expect(desktop).toContain("text-align: left");
    expect(desktop).toContain(".marketingShowcase > .band:first-child");
    expect(desktop).toContain("padding-bottom: var(--mk-content-space)");
    expect(desktop).not.toContain(".pricingNotesBand");
  });
});

describe("billing interval price presentation", () => {
  const offer = {
    enabled: true as const,
    registerHref: "https://app.example.com/register",
  };

  function cards(interval: "monthly" | "yearly"): string {
    return renderToStaticMarkup(
      <MarketingPlanCards offer={offer} interval={interval} />
    );
  }

  function planCard(html: string, id: string): string {
    const start = html.indexOf(`data-plan-card="${id}"`);
    const end = html.indexOf("</article>", start);
    return html.slice(start, end);
  }

  function priceLayer(card: string, active: "true" | "false"): string {
    const token = `data-active="${active}"`;
    const start = card.indexOf(token);
    expect(start).toBeGreaterThan(-1);
    const nextActive = card.indexOf("data-active=", start + token.length);
    const savings = card.indexOf("data-visible=", start);
    const candidates = [nextActive, savings].filter((index) => index > start);
    const end = candidates.length > 0 ? Math.min(...candidates) : card.length;
    return card.slice(start, end);
  }

  it("shows the monthly catalogue price without an accessible annual saving", () => {
    const html = cards("monthly");
    const essential = planCard(html, "essential");
    const practice = planCard(html, "practice");
    const essentialShown = priceLayer(essential, "true");
    const essentialHidden = priceLayer(essential, "false");

    expect(essentialShown).toContain(">A$39<");
    expect(essentialShown).toContain("per month");
    expect(essentialShown).not.toContain("aria-hidden");
    expect(essentialHidden).toContain(">A$390<");
    expect(essentialHidden).toContain("per year");
    expect(essentialHidden).toContain('aria-hidden="true"');
    expect(essential).toContain(PRICING_TRIAL_SELECTION_NOTE);
    expect(essential).toMatch(/data-visible="false"[^>]*aria-hidden="true"/);
    expect(essential).toContain("interval=monthly");

    const practiceShown = priceLayer(practice, "true");
    const practiceHidden = priceLayer(practice, "false");
    expect(practiceShown).toContain(">A$99<");
    expect(practiceShown).toContain("per month");
    expect(practiceShown).not.toContain("aria-hidden");
    expect(practiceHidden).toContain(">A$990<");
    expect(practiceHidden).toContain('aria-hidden="true"');
    expect(practice).toContain(PRICING_TRIAL_SELECTION_NOTE);
    expect(practice).toMatch(/data-visible="false"[^>]*aria-hidden="true"/);
    expect(practice).toContain("interval=monthly");

    const group = planCard(html, "group");
    expect(group).toContain("Custom pricing");
    expect(group).not.toContain("data-active");
    expect(group).not.toContain("data-visible");
    expect(group).not.toContain("2 months free");
    expect((html.match(/2 months free/g) ?? []).length).toBe(2);
  });

  it("shows the annual catalogue price and the 2 months free benefit", () => {
    const html = cards("yearly");
    const essential = planCard(html, "essential");
    const practice = planCard(html, "practice");
    const essentialShown = priceLayer(essential, "true");
    const essentialHidden = priceLayer(essential, "false");

    expect(essentialShown).toContain(">A$390<");
    expect(essentialShown).toContain("per year");
    expect(essentialShown).not.toContain("per month");
    expect(essentialShown).not.toContain("aria-hidden");
    expect(essentialHidden).toMatch(/>A\$39</);
    expect(essentialHidden).toContain('aria-hidden="true"');
    expect(essential).toContain("2 months free");
    expect(essential).toContain('data-visible="true"');
    expect(essential).not.toMatch(/data-visible="true"[^>]*aria-hidden/);
    expect(essential).toContain(PRICING_TRIAL_SELECTION_NOTE);
    expect(essential).not.toContain("A$390/year");
    expect(essential).toContain("interval=yearly");

    const practiceShown = priceLayer(practice, "true");
    expect(practiceShown).toContain(">A$990<");
    expect(practiceShown).toContain("per year");
    expect(practiceShown).not.toContain(">A$99<");
    expect(practice).toContain("2 months free");
    expect(practice).toContain(PRICING_TRIAL_SELECTION_NOTE);
    expect(practice).not.toContain("A$990/year");
    expect(practice).toContain("interval=yearly");

    expect((html.match(/2 months free/g) ?? []).length).toBe(2);
    const group = planCard(html, "group");
    expect(group).not.toContain("/register");
    expect(group).not.toContain("data-active");
    expect(group).toContain("Custom pricing");
  });
});

describe("canonical plan prices", () => {
  it("keeps advertised production amounts in one source", () => {
    expect(PLAN_PRICES.essential.monthlyAudInclGst).toBe(39);
    expect(PLAN_PRICES.essential.annualAudInclGst).toBe(390);
    expect(PLAN_PRICES.essential.annualAudInclGst).toBe(
      PLAN_PRICES.essential.monthlyAudInclGst * 10
    );
    expect(PLAN_PRICES.essential.includedLocations).toBe(1);
    expect(PLAN_PRICES.essential.customGuides).toBe(2);
    expect(PLAN_PRICES.essential.clinicTeamMembers).toBe(2);
    expect(PLAN_PRICES.practice.monthlyAudInclGst).toBe(99);
    expect(PLAN_PRICES.practice.annualAudInclGst).toBe(990);
    expect(PLAN_PRICES.practice.annualAudInclGst).toBe(
      PLAN_PRICES.practice.monthlyAudInclGst * 10
    );
    expect(annualSavingFraction()).toBeCloseTo(2 / 12, 10);
    expect(PLAN_PRICES.practice.includedLocations).toBe(1);
    expect(PLAN_PRICES.practice.customGuides).toBe(30);
    expect(PLAN_PRICES.practice.clinicTeamMembers).toBe(5);
    expect(PLAN_PRICES.practice.additionalLocation.monthlyAudInclGst).toBe(49);
    expect(PLAN_PRICES.practice.additionalLocation.annualAudInclGst).toBe(490);
    expect(PLAN_PRICES.practice.additionalLocation.annualAudInclGst).toBe(
      PLAN_PRICES.practice.additionalLocation.monthlyAudInclGst * 10
    );
    expect(formatAudInclGst(1490)).toBe("A$1,490");
    expect(JSON.stringify(PLAN_PRICES)).not.toContain("298");
    expect(PRICING_NOTES.map((note) => note.title)).toEqual([
      "14-day free trial",
      "Assisted onboarding",
      "Current product scope",
    ]);
    expect(PRICING_NOTES[1]?.body).toBe(
      "Practice includes assisted setup for branding, guidance and patient-facing launch. Group includes custom onboarding."
    );
    expect(JSON.stringify(PRICING_NOTES)).not.toContain("Annual billing");
    expect(JSON.stringify(PRICING_NOTES)).not.toContain(
      "12 months for the price of 10"
    );
    expect(JSON.stringify(PRICING_NOTES)).not.toMatch(/GST/i);
  });

  it("describes Essential custom-guide authoring and Practice template adaptation", () => {
    expect([...LAUNCH_PLANS[0].features]).toEqual([
      "1 practice / location",
      "River Aftercare guide templates",
      "Create and edit up to 2 custom clinic guides",
      "Edit up to 2 River Aftercare templates",
      "Up to 4 clinic-owned guides in total",
      "Up to 2 clinic team members",
      "Clinic branding and curated typography",
      "QR sharing, PDF and durable patient guide URLs",
    ]);
    expect(LAUNCH_PLANS[0].features).not.toContain(
      "Up to 2 custom clinic guides"
    );
    expect(LAUNCH_PLANS[0].features).not.toContain("Assisted setup");
    expect(LAUNCH_PLANS[0].features).not.toContain(
      PRICING_STANDARD_SUPPORT_LABEL
    );
    expect(LAUNCH_PLANS[0].features).not.toContain(
      PRICING_PRIORITY_SUPPORT_LABEL
    );
    expect([...LAUNCH_PLANS[1].features]).toEqual([
      "Everything in Essential",
      "Up to 30 custom clinic guides",
      "Edit up to 30 River Aftercare templates",
      "Up to 40 clinic-owned guides across custom guides and edited River Aftercare templates",
      "Up to 5 clinic team members",
      "Assisted setup",
      PRICING_PRIORITY_SUPPORT_LABEL,
    ]);
    expect(LAUNCH_PLANS[1].features).not.toContain(
      "Create and edit your own aftercare guides"
    );
    expect(LAUNCH_PLANS[1].features).not.toContain(
      "Add clinic-specific instructions"
    );
    expect(LAUNCH_PLANS[1].features).not.toContain(
      "Guide and section controls"
    );
    expect([...LAUNCH_PLANS[2].features]).toEqual([
      "Coordinated rollout across practices",
      "Custom onboarding",
      "Priority support",
      "Tailored account setup",
    ]);
    expect(LAUNCH_PLANS[2].position).toBe(
      "For organisations that need coordinated rollout and tailored support across their practices."
    );
    expect(LAUNCH_PLANS[2].position).not.toContain("central management");
    expect(LAUNCH_PLANS[0].features).toHaveLength(8);
    expect(LAUNCH_PLANS[1].features).toHaveLength(7);
    expect(LAUNCH_PLANS[2].features).toHaveLength(4);
  });

  it("keeps comparison rows aligned with advertised plan limits", () => {
    const guides = PLAN_COMPARISON_ROWS.find(
      (row) => row.id === "custom-guides"
    );
    const team = PLAN_COMPARISON_ROWS.find(
      (row) => row.id === "clinic-team-members"
    );
    const adapt = PLAN_COMPARISON_ROWS.find(
      (row) => row.id === "adapt-templates"
    );
    const locations = PLAN_COMPARISON_ROWS.find(
      (row) => row.id === "locations"
    );
    const urls = PLAN_COMPARISON_ROWS.find((row) => row.id === "durable-urls");
    const qr = PLAN_COMPARISON_ROWS.find((row) => row.id === "qr-sharing");
    const pdf = PLAN_COMPARISON_ROWS.find((row) => row.id === "print-pdf");
    const contact = PLAN_COMPARISON_ROWS.find(
      (row) => row.id === "clinic-contact"
    );
    const theme = PLAN_COMPARISON_ROWS.find(
      (row) => row.id === "patient-presentation"
    );
    const support = PLAN_COMPARISON_ROWS.find((row) => row.id === "support");
    const groupCopy = PLAN_COMPARISON_ROWS.map((row) => row.group.label).join(
      "\n"
    );

    expect(guides?.essential.label).toBe(
      `Up to ${PLAN_PRICES.essential.customGuides}`
    );
    expect(guides?.practice.label).toBe(
      `Up to ${PLAN_PRICES.practice.customGuides}`
    );
    expect(team?.essential.label).toBe(
      `Up to ${PLAN_PRICES.essential.clinicTeamMembers}`
    );
    expect(team?.practice.label).toBe(
      `Up to ${PLAN_PRICES.practice.clinicTeamMembers}`
    );
    expect(locations?.essential.label).toBe(
      String(PLAN_PRICES.essential.includedLocations)
    );
    expect(locations?.practice.label).toBe(
      String(PLAN_PRICES.practice.includedLocations)
    );
    expect(adapt?.essential).toEqual({
      kind: "text",
      label: `Up to ${PLAN_PRICES.essential.editableTemplates}`,
    });
    expect(adapt?.practice).toEqual({
      kind: "text",
      label: `Up to ${PLAN_PRICES.practice.editableTemplates}`,
    });
    const combined = PLAN_COMPARISON_ROWS.find(
      (row) => row.id === "combined-guides"
    );
    expect(combined?.essential.label).toBe(
      `Up to ${PLAN_PRICES.essential.combinedClinicOwnedGuides}`
    );
    expect(combined?.feature).toBe("Clinic-owned guides in total");
    expect(combined?.practice.label).toBe(
      `Up to ${PLAN_PRICES.practice.combinedClinicOwnedGuides}`
    );
    expect(combined?.group.label).toBe("Tailored");
    const templates = PLAN_COMPARISON_ROWS.find(
      (row) => row.id === "templates"
    );
    expect(templates?.feature).toBe("River Aftercare templates");
    expect(templates?.essential.label).toBe("Included");
    expect(templates?.practice.label).toBe("Included");
    expect(templates?.group.label).toBe("Included");
    expect(adapt?.feature).toBe("Editable River Aftercare templates");
    expect(adapt?.group.label).toBe("Tailored");
    expect(guides?.group.label).toBe("Tailored");
    const assisted = PLAN_COMPARISON_ROWS.find(
      (row) => row.id === "assisted-setup"
    );
    expect(assisted?.essential).toEqual({ kind: "dash", label: "—" });
    expect(assisted?.practice).toEqual({ kind: "included", label: "Included" });
    expect(assisted?.group).toEqual({
      kind: "text",
      label: "Custom onboarding",
    });
    expect(
      PLAN_COMPARISON_ROWS.some((row) => row.id === "create-edit-guides")
    ).toBe(false);
    expect(urls?.feature).toBe("Durable patient guide URLs");
    expect(qr?.feature).toBe("QR sharing");
    expect(pdf?.feature).toBe("Print / Save PDF");
    expect(contact?.feature).toBe("Clinic contact and emergency information");
    expect(theme?.feature).toBe("Light / Dark / System patient presentation");
    expect(support?.feature).toBe(PLAN_COMPARISON_SUPPORT_FEATURE);
    expect(support?.essential).toEqual({
      kind: "text",
      label: PRICING_STANDARD_SUPPORT_LABEL,
    });
    expect(support?.practice).toEqual({
      kind: "text",
      label: PRICING_PRIORITY_SUPPORT_LABEL,
    });
    expect(support?.group).toEqual({
      kind: "text",
      label: PRICING_PRIORITY_SUPPORT_LABEL,
    });
    expect(
      PLAN_COMPARISON_ROWS.some((row) => row.id === "priority-support")
    ).toBe(false);
    expect(JSON.stringify(LAUNCH_PLANS)).not.toContain("Permanent guide URLs");
    expect(JSON.stringify(PLAN_COMPARISON_ROWS)).not.toContain(
      "Permanent guide URLs"
    );
    expect(groupCopy).not.toMatch(/central permissions/i);
    expect(groupCopy).not.toMatch(/master guide governance/i);
    expect(groupCopy).not.toMatch(/hierarchy/i);
    expect(groupCopy).not.toMatch(/named-seat|per-seat|seats/i);

    const publicPricing = JSON.stringify({
      plans: LAUNCH_PLANS,
      rows: PLAN_COMPARISON_ROWS,
      notes: PRICING_NOTES,
    });
    expect(publicPricing).not.toMatch(/operator extra/i);
    expect(publicPricing).not.toMatch(/additional guides available/i);
    expect(publicPricing).not.toMatch(/extra seats available/i);
    expect(publicPricing).not.toMatch(/extra-seat|per-seat|per seat/i);
    expect(publicPricing).not.toMatch(/extra-guide|per-guide|per guide/i);
    expect(publicPricing).not.toMatch(/stripe/i);
    expect(publicPricing).not.toMatch(/\bquantity\b/i);
    expect(publicPricing).not.toMatch(/up to 60/i);
    expect(PLAN_PRICES.essential.editableTemplates).toBe(2);
    expect(PLAN_PRICES.essential.combinedClinicOwnedGuides).toBe(4);
    expect(PLAN_PRICES.practice.editableTemplates).toBe(30);
    expect(PLAN_PRICES.practice.combinedClinicOwnedGuides).toBe(40);
    expect(
      PLAN_PRICES.practice.customGuides + PLAN_PRICES.practice.editableTemplates
    ).toBeGreaterThan(PLAN_PRICES.practice.combinedClinicOwnedGuides);
  });
});
