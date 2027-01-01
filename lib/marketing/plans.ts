import { PRODUCT_NAME } from "@/lib/branding/product-name";
import {
  ESSENTIAL_COMBINED_GUIDE_LIMIT,
  ESSENTIAL_CUSTOM_GUIDE_LIMIT,
  ESSENTIAL_TEAM_MEMBER_LIMIT,
  ESSENTIAL_TEMPLATE_ADAPTATION_LIMIT,
  PRACTICE_COMBINED_GUIDE_LIMIT,
  PRACTICE_CUSTOM_GUIDE_LIMIT,
  PRACTICE_TEAM_MEMBER_LIMIT,
  PRACTICE_TEMPLATE_ADAPTATION_LIMIT,
} from "@/lib/entitlements/plan-policy";

export const PRICING_CURRENCY = "AUD";

/** Annual access is 12 months, charged as 10 monthly payments. */
export const ANNUAL_ACCESS_MONTHS = 12;
export const ANNUAL_PAID_MONTHS = 10;

export function annualAudFromMonthly(monthlyAud: number): number {
  return monthlyAud * ANNUAL_PAID_MONTHS;
}

/**
 * Two unpaid months out of twelve. 2/12 is about 16.7%.
 * This is a comparison with paying monthly. It is not a monthly price.
 */
export function annualSavingFraction(): number {
  return (ANNUAL_ACCESS_MONTHS - ANNUAL_PAID_MONTHS) / ANNUAL_ACCESS_MONTHS;
}

/**
 * Canonical advertised Australian dollar amounts. Do not copy these literals
 * elsewhere. River Aftercare is not registering for GST. These amounts are
 * the public prices. Do not label them as including GST or excluding GST.
 * `InclGst` in the field names is a historical identifier for those amounts.
 * Annual amounts are the yearly charge (10 × monthly), not a monthly equivalent.
 */
export const PLAN_PRICES = {
  essential: {
    monthlyAudInclGst: 39,
    annualAudInclGst: annualAudFromMonthly(39),
    includedLocations: 1,
    customGuides: ESSENTIAL_CUSTOM_GUIDE_LIMIT,
    clinicTeamMembers: ESSENTIAL_TEAM_MEMBER_LIMIT,
    editableTemplates: ESSENTIAL_TEMPLATE_ADAPTATION_LIMIT,
    combinedClinicOwnedGuides: ESSENTIAL_COMBINED_GUIDE_LIMIT,
  },
  practice: {
    monthlyAudInclGst: 99,
    annualAudInclGst: annualAudFromMonthly(99),
    includedLocations: 1,
    customGuides: PRACTICE_CUSTOM_GUIDE_LIMIT,
    clinicTeamMembers: PRACTICE_TEAM_MEMBER_LIMIT,
    editableTemplates: PRACTICE_TEMPLATE_ADAPTATION_LIMIT,
    combinedClinicOwnedGuides: PRACTICE_COMBINED_GUIDE_LIMIT,
    /**
     * Flat rate for every Location above the one included in Practice,
     * including the first additional Location. Internal commercial reference.
     * Do not format these amounts into public UI, metadata, or JSON-LD.
     */
    additionalLocation: {
      monthlyAudInclGst: 49,
      annualAudInclGst: annualAudFromMonthly(49),
    },
  },
} as const;

export function formatAudInclGst(amount: number): string {
  return `A$${amount.toLocaleString("en-AU")}`;
}

/** Concise public allowance. Use once per specialty page, not in every FAQ. */
export const PUBLIC_PLAN_ALLOWANCE_SUMMARY = `Essential includes up to ${PLAN_PRICES.essential.customGuides} original custom guides, up to ${PLAN_PRICES.essential.editableTemplates} editable ${PRODUCT_NAME} templates, and up to ${PLAN_PRICES.essential.combinedClinicOwnedGuides} clinic-owned guides combined. Practice includes up to ${PLAN_PRICES.practice.customGuides} original custom guides, up to ${PLAN_PRICES.practice.editableTemplates} editable ${PRODUCT_NAME} templates, and up to ${PLAN_PRICES.practice.combinedClinicOwnedGuides} clinic-owned guides combined. Pinned ${PRODUCT_NAME} templates used as supplied do not count.`;

const essentialMonthly = formatAudInclGst(
  PLAN_PRICES.essential.monthlyAudInclGst
);
const essentialAnnual = formatAudInclGst(
  PLAN_PRICES.essential.annualAudInclGst
);
const practiceMonthly = formatAudInclGst(
  PLAN_PRICES.practice.monthlyAudInclGst
);
const practiceAnnual = formatAudInclGst(PLAN_PRICES.practice.annualAudInclGst);

export const PRICING_CURRENCY_LABEL = "All prices are in Australian dollars.";

export const PRICING_TYPOGRAPHY_FEATURE_LABEL =
  "Clinic branding and curated typography";

export const PRICING_SHARING_FEATURE_LABEL =
  "QR sharing, PDF and durable patient guide URLs";

export const PRICING_STANDARD_SUPPORT_LABEL = "Standard support";

export const PRICING_PRIORITY_SUPPORT_LABEL = "Priority support";

export const PLAN_COMPARISON_SUPPORT_FEATURE = "Support";

export const PRICING_TYPOGRAPHY_FOOTNOTE_ID = "pricing-typography-note";

export const PRICING_TYPOGRAPHY_NOTE =
  "* Choose from six curated professional typefaces. Need another? Ask us — additional options can be reviewed subject to availability.";

export const PLAN_COMPARISON_CONTROL_LABEL = "Compare all plan features";

export const PLAN_COMPARISON_PANEL_ID = "plan-comparison-panel";

/** Visible on Essential and Practice before plan selection. Not a page headline. */
export const PUBLIC_TRIAL_SELECTION_NOTE =
  "14-day free trial for eligible new clinics. A valid payment method is required. The subscription converts to this paid plan unless you cancel before the trial ends.";

const PRICING_TRIAL_SELECTION_NOTE =
  "14-day free trial for new clinics. A valid payment method is required. The subscription converts to this paid plan unless you cancel before the trial ends.";

export const PUBLIC_TRIAL_CANCELLATION_NOTE =
  "You can cancel before the trial ends to avoid the first subscription charge.";

const ESSENTIAL_CARD_FEATURES = [
  `${PLAN_PRICES.essential.includedLocations} practice / location`,
  `${PRODUCT_NAME} guide templates`,
  `Create and edit up to ${PLAN_PRICES.essential.customGuides} custom clinic guides`,
  `Edit up to ${PLAN_PRICES.essential.editableTemplates} ${PRODUCT_NAME} templates`,
  `Up to ${PLAN_PRICES.essential.combinedClinicOwnedGuides} clinic-owned guides in total`,
  `Up to ${PLAN_PRICES.essential.clinicTeamMembers} clinic team members`,
  PRICING_TYPOGRAPHY_FEATURE_LABEL,
  PRICING_SHARING_FEATURE_LABEL,
] as const;

const PRACTICE_COMBINED_GUIDES_FEATURE = `Up to ${PLAN_PRICES.practice.combinedClinicOwnedGuides} clinic-owned guides across custom guides and edited ${PRODUCT_NAME} templates`;

const PRACTICE_CARD_FEATURES = [
  "Everything in Essential",
  `Up to ${PLAN_PRICES.practice.customGuides} custom clinic guides`,
  `Edit up to ${PLAN_PRICES.practice.editableTemplates} ${PRODUCT_NAME} templates`,
  PRACTICE_COMBINED_GUIDES_FEATURE,
  `Up to ${PLAN_PRICES.practice.clinicTeamMembers} clinic team members`,
  "Assisted setup",
  PRICING_PRIORITY_SUPPORT_LABEL,
] as const;

export const LAUNCH_PLANS = [
  {
    id: "essential",
    name: "Essential",
    monthlyPrice: essentialMonthly,
    annualPrice: essentialAnnual,
    annualNote: "2 months free",
    cadence: "per month",
    position:
      "For practices that want professional branded digital aftercare without extensive content management.",
    recommended: false,
    ctaLabel: "Request a demo",
    ctaHref: "/contact",
    features: ESSENTIAL_CARD_FEATURES,
    setupNotes: null,
    trialNote: PRICING_TRIAL_SELECTION_NOTE,
  },
  {
    id: "practice",
    name: "Practice",
    monthlyPrice: practiceMonthly,
    annualPrice: practiceAnnual,
    annualNote: "2 months free",
    cadence: "per month",
    position:
      "For practices that want to create, adapt and manage their aftercare under their own brand.",
    recommended: true,
    ctaLabel: "Request a demo",
    ctaHref: "/contact",
    features: PRACTICE_CARD_FEATURES,
    setupNotes: ["Multi-location practice? Talk to us about your setup."],
    trialNote: PRICING_TRIAL_SELECTION_NOTE,
  },
  {
    id: "group",
    name: "Group",
    monthlyPrice: null,
    annualPrice: null,
    annualNote: null,
    cadence: null,
    price: "Custom pricing",
    position:
      "For organisations that need coordinated rollout and tailored support across their practices.",
    recommended: false,
    ctaLabel: "Talk to us",
    ctaHref: "/contact",
    features: [
      "Coordinated rollout across practices",
      "Custom onboarding",
      PRICING_PRIORITY_SUPPORT_LABEL,
      "Tailored account setup",
    ],
    setupNotes: null,
    trialNote: null,
  },
] as const;

export const PRICING_NOTES = [
  {
    title: "14-day free trial",
    body: `All new clinics on Essential and Practice receive a 14-day free trial. The trial is not available to clinics that have already started a trial or previously subscribed to River Aftercare. A valid payment method is required. Unless you cancel before the trial ends, the subscription converts to the selected paid plan and the first charge is that plan's price. ${PUBLIC_TRIAL_CANCELLATION_NOTE} Group is arranged with River Aftercare and does not include this trial.`,
  },
  {
    title: "Assisted onboarding",
    body: "Practice includes assisted setup for branding, guidance and patient-facing launch. Group includes custom onboarding.",
  },
  {
    title: "Current product scope",
    body: `${PRODUCT_NAME}'s current plans cover branded aftercare publishing, guide management and clinic presentation according to plan. They do not currently include monitoring, persisted patient check-ins, CRM, messaging, or PMS integrations.`,
  },
] as const;

export const GUIDE_AVAILABILITY_NOTE = `Where an appropriate ${PRODUCT_NAME} template exists, the clinic can use it as a starting point. Clinic-specific content remains subject to the clinic's approval. Clinics remain responsible for approving the clinical guidance they publish.`;

export const ONBOARDING_STEPS = [
  {
    title: "Choose",
    body: `Choose an available ${PRODUCT_NAME} guide or provide clinic-approved aftercare content.`,
  },
  {
    title: "Adapt",
    body: "Apply your branding and, where your plan allows, adapt the guide with your clinic's approved instructions.",
  },
  {
    title: "Publish",
    body: "Publish a durable branded page patients can reopen after the appointment.",
  },
] as const;

export type PlanComparisonValueKind =
  "text" | "included" | "not-included" | "dash";

export type PlanComparisonValue = {
  kind: PlanComparisonValueKind;
  label: string;
};

export type PlanComparisonPlanId = "essential" | "practice" | "group";

export type PlanComparisonRow = {
  id: string;
  feature: string;
  essential: PlanComparisonValue;
  practice: PlanComparisonValue;
  group: PlanComparisonValue;
};

const included: PlanComparisonValue = {
  kind: "included",
  label: "Included",
};

const dash: PlanComparisonValue = {
  kind: "dash",
  label: "—",
};

function textValue(label: string): PlanComparisonValue {
  return { kind: "text", label };
}

function upTo(count: number): PlanComparisonValue {
  return textValue(`Up to ${count}`);
}

export const PLAN_COMPARISON_COLUMNS = [
  { id: "essential", name: "Essential", recommended: false },
  { id: "practice", name: "Practice", recommended: true },
  { id: "group", name: "Group", recommended: false },
] as const;

export const PLAN_COMPARISON_ROWS: readonly PlanComparisonRow[] = [
  {
    id: "locations",
    feature: "Practice / location",
    essential: textValue(String(PLAN_PRICES.essential.includedLocations)),
    practice: textValue(String(PLAN_PRICES.practice.includedLocations)),
    group: textValue("Tailored"),
  },
  {
    id: "custom-guides",
    feature: "Custom clinic guides",
    essential: upTo(PLAN_PRICES.essential.customGuides),
    practice: upTo(PLAN_PRICES.practice.customGuides),
    group: textValue("Tailored"),
  },
  {
    id: "clinic-team-members",
    feature: "Clinic team members",
    essential: upTo(PLAN_PRICES.essential.clinicTeamMembers),
    practice: upTo(PLAN_PRICES.practice.clinicTeamMembers),
    group: textValue("Tailored"),
  },
  {
    id: "templates",
    feature: `${PRODUCT_NAME} templates`,
    essential: included,
    practice: included,
    group: included,
  },
  {
    id: "adapt-templates",
    feature: `Editable ${PRODUCT_NAME} templates`,
    essential: upTo(PLAN_PRICES.essential.editableTemplates),
    practice: upTo(PLAN_PRICES.practice.editableTemplates),
    group: textValue("Tailored"),
  },
  {
    id: "combined-guides",
    feature: "Clinic-owned guides in total",
    essential: upTo(PLAN_PRICES.essential.combinedClinicOwnedGuides),
    practice: upTo(PLAN_PRICES.practice.combinedClinicOwnedGuides),
    group: textValue("Tailored"),
  },
  {
    id: "branded-pages",
    feature: "Branded patient aftercare pages",
    essential: included,
    practice: included,
    group: included,
  },
  {
    id: "clinic-branding",
    feature: "Clinic branding",
    essential: included,
    practice: included,
    group: included,
  },
  {
    id: "curated-typography",
    feature: "Curated typography",
    essential: included,
    practice: included,
    group: included,
  },
  {
    id: "durable-urls",
    feature: "Durable patient guide URLs",
    essential: included,
    practice: included,
    group: included,
  },
  {
    id: "qr-sharing",
    feature: "QR sharing",
    essential: included,
    practice: included,
    group: included,
  },
  {
    id: "print-pdf",
    feature: "Print / Save PDF",
    essential: included,
    practice: included,
    group: included,
  },
  {
    id: "clinic-contact",
    feature: "Clinic contact and emergency information",
    essential: included,
    practice: included,
    group: included,
  },
  {
    id: "patient-presentation",
    feature: "Light / Dark / System patient presentation",
    essential: included,
    practice: included,
    group: included,
  },
  {
    id: "assisted-setup",
    feature: "Assisted setup",
    essential: dash,
    practice: included,
    group: textValue("Custom onboarding"),
  },
  {
    id: "multi-location",
    feature: "Multi-location",
    essential: dash,
    practice: textValue("Talk to us"),
    group: textValue("Coordinated rollout"),
  },
  {
    id: "support",
    feature: PLAN_COMPARISON_SUPPORT_FEATURE,
    essential: textValue(PRICING_STANDARD_SUPPORT_LABEL),
    practice: textValue(PRICING_PRIORITY_SUPPORT_LABEL),
    group: textValue(PRICING_PRIORITY_SUPPORT_LABEL),
  },
];
