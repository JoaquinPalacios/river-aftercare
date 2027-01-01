import { PRODUCT_NAME } from "@/lib/branding/product-name";
import { PUBLIC_PLAN_ALLOWANCE_SUMMARY } from "@/lib/marketing/plans";

import type { ClinicVerticalPath } from "@/lib/marketing/clinic-verticals";
import {
  DERMATOLOGY_LANDING,
  OPHTHALMOLOGY_LANDING,
  ORAL_SURGERY_LANDING,
  PODIATRY_LANDING,
} from "@/lib/marketing/specialty-landing-copy";
import {
  CHIRO_DEMO_HERO_LABEL,
  COSMETIC_DEMO_HERO_LABEL,
  PHYSIO_DEMO_HERO_LABEL,
} from "@/lib/marketing/physio-demo-link";

export type VerticalThemeId =
  | "dental"
  | "physiotherapy"
  | "chiropractic"
  | "cosmetic"
  | "oral-surgery"
  | "podiatry"
  | "dermatology"
  | "ophthalmology";

export type VerticalAccentFamily = "indigo" | "teal" | "cyan";

export const RIVER_SPECTRUM_PRIMITIVES = {
  deep: "#2D3BB8",
  blue: "#3B4BD1",
  periwinkle: "#7C8CFF",
  cyan: "#67C5D6",
} as const;

/** Category family for each specialty. Shade steps live in marketing.css. */
export const VERTICAL_ACCENT_FAMILY = {
  dental: "indigo",
  "oral-surgery": "indigo",
  physiotherapy: "teal",
  chiropractic: "teal",
  podiatry: "teal",
  cosmetic: "cyan",
  dermatology: "cyan",
  ophthalmology: "cyan",
} as const satisfies Record<VerticalThemeId, VerticalAccentFamily>;

export type VerticalSecondaryCta =
  | { kind: "demo"; label: string }
  | { kind: "anchor"; label: string; href: "#workflow" };

export interface VerticalCard {
  title: string;
  body: string;
}

export interface VerticalStep {
  title: string;
  body: string;
}

export interface VerticalFaq {
  question: string;
  answer: string;
}

export interface VerticalPanelItem {
  title: string;
  body: string;
}

export interface VerticalGuidanceStatus {
  label: string;
  value: string;
}

export interface VerticalDemoPreview {
  kicker: string;
  title: string;
  facts: readonly string[];
}

export type VerticalExtraSection =
  | {
      kind: "demo";
      eyebrow: string;
      h2: string;
      body: string;
      ctaLabel: string;
      preview: VerticalDemoPreview;
    }
  | {
      kind: "example";
      eyebrow: string;
      h2: string;
      body: string;
      ctaLabel: string;
      preview: VerticalDemoPreview;
    }
  | {
      kind: "copy";
      eyebrow: string;
      h2: string;
      body: string;
      highlights: readonly [VerticalCard, VerticalCard, VerticalCard];
    };

/**
 * One contextual sentence with a single crawlable link.
 * `before` includes any trailing space. `after` includes any leading space.
 */
export interface VerticalContextLink {
  placement: "solution" | "fit";
  before: string;
  href: ClinicVerticalPath | "/clinics";
  label: string;
  after: string;
}

export interface VerticalLandingContent {
  path: ClinicVerticalPath;
  themeId: VerticalThemeId;
  contextLink?: VerticalContextLink;
  hero: {
    eyebrow: string;
    h1: string;
    previewH1?: string;
    body: string;
    primaryCtaLabel: string;
    secondaryCta: VerticalSecondaryCta;
    /**
     * Hero label used when a verified category demo URL replaces the anchor.
     * Absent categories keep the anchor and do not borrow another demo.
     */
    demoHeroLabel?: string;
    panel: {
      label: string;
      items: readonly [
        VerticalPanelItem,
        VerticalPanelItem,
        VerticalPanelItem,
        VerticalPanelItem,
      ];
    };
  };
  problem: {
    eyebrow: string;
    h2: string;
    cards: readonly [VerticalCard, VerticalCard, VerticalCard];
  };
  // Solution and workflow intentionally have no eyebrow. Vertical rhythm is:
  // Hero (eyebrow) → Problem (eyebrow) → Solution (none) → Guidance (eyebrow)
  // → Workflow (none) → Proof/fit (eyebrow) → FAQ (eyebrow).
  solution: {
    h2: string;
    body: string;
    benefits: readonly VerticalCard[];
  };
  guidance: {
    eyebrow: string;
    h2: string;
    body: string;
    items?: readonly string[];
    procedureParagraph?: string;
    note?: string;
    boundary?: string;
    status?: VerticalGuidanceStatus;
  };
  workflow: {
    h2: string;
    steps: readonly [VerticalStep, VerticalStep, VerticalStep, VerticalStep];
  };
  extras: readonly VerticalExtraSection[];
  faq: {
    eyebrow: string;
    h2: string;
    items: readonly VerticalFaq[];
  };
  cta: {
    h2: string;
    body: string;
    label: string;
    secondaryLabel: string;
    secondaryHref: "/pricing";
  };
}

export const DENTAL_LANDING: VerticalLandingContent = {
  path: "/dental",
  themeId: "dental",
  contextLink: {
    placement: "solution",
    before: "For practices focused on surgical procedures, explore our ",
    href: "/oral-surgery",
    label: "oral surgery aftercare",
    after: " solution.",
  },
  hero: {
    eyebrow: `${PRODUCT_NAME} for dental practices`,
    h1: "Digital post-operative instructions for dental practices.",
    previewH1:
      "Make post-treatment instructions part of your dental experience.",
    body: "Create and share practice-branded postoperative and post-treatment instructions that patients can revisit after dental care — by link or QR code, with no app or patient login.",
    primaryCtaLabel: "Request a demo",
    secondaryCta: { kind: "demo", label: "View the dental demo" },
    panel: {
      label: "How patients receive dental guidance",
      items: [
        {
          title: "Clinic approved",
          body: "Practice-approved dental instructions",
        },
        {
          title: "Practice branded",
          body: "Your identity stays on the patient page",
        },
        {
          title: "Reopen anytime",
          body: "Same link or QR after treatment",
        },
        {
          title: "No app or login",
          body: "The page opens in the browser",
        },
      ],
    },
  },
  problem: {
    eyebrow: "After the appointment",
    h2: "The treatment ends. The questions often don't.",
    cards: [
      {
        title: "Instructions are easy to forget",
        body: "Patients may remember only part of what was explained once they leave the chair.",
      },
      {
        title: "Paper doesn't always make it home",
        body: "Printed instructions can be misplaced, while old attachments and PDFs can be awkward to find again on a phone.",
      },
      {
        title: "Generic handouts break the experience",
        body: "Aftercare should still feel connected to the dental practice that provided the treatment.",
      },
    ],
  },
  solution: {
    h2: "One branded place for post-treatment guidance",
    body: `${PRODUCT_NAME} turns practice-approved aftercare into branded web pages patients can revisit from the same durable link or QR code. Your logo, colours, terminology, contact details and guidance stay together in one patient experience.`,
    benefits: [
      {
        title: "Practice-branded",
        body: "Keep your logo, colours and terminology visible after the patient leaves.",
      },
      {
        title: "Easy to revisit",
        body: "Patients return through the same durable link or QR code without creating an account.",
      },
      {
        title: "Consistent for the team",
        body: "Publish from approved guidance instead of recreating the same handout appointment by appointment.",
      },
      {
        title: "Clinic controlled",
        body: "Your practice approves what it publishes and remains responsible for its clinical content.",
      },
    ],
  },
  guidance: {
    eyebrow: "Clinic-approved guidance",
    h2: "Start with an available guide, or bring your own clinic-approved aftercare.",
    body: `${PUBLIC_PLAN_ALLOWANCE_SUMMARY} Your practice approves the clinical guidance it publishes.`,
    procedureParagraph:
      "Create and share practice-approved post-operative instructions for dental extractions and other treatments your practice provides. Your clinicians remain in control of the guidance published for patients.",
    status: {
      label: "Current dental demo",
      value: "Tooth Extraction",
    },
    note: "River Aftercare Demo Clinic uses a Tooth Extraction sample guide to show the current patient experience. It is fictional and illustrative, and it is not clinically reviewed. Available dental templates are confirmed during onboarding. Your practice can also publish its own clinic-specific postoperative instructions for the treatments it provides.",
  },
  workflow: {
    h2: "From approved instructions to a page patients can revisit",
    steps: [
      {
        title: "Choose or prepare the guide",
        body: `Use an available ${PRODUCT_NAME} template or clinic-approved instructions.`,
      },
      {
        title: "Adapt it to your practice",
        body: "Add your branding, terminology, and your clinic's approved instructions.",
      },
      {
        title: "Publish it under your brand",
        body: "Publish a durable patient-facing page with your practice identity and contact details.",
      },
      {
        title: "Share it after treatment",
        body: "Give patients the link directly or through a QR code.",
      },
    ],
  },
  extras: [
    {
      kind: "demo",
      eyebrow: "Dental demo",
      h2: "See the patient experience in action",
      body: "River Aftercare Demo Clinic shows the current patient experience using a published Tooth Extraction sample guide. The clinic is fictional and illustrative.",
      ctaLabel: "Open the Tooth Extraction example",
      preview: {
        kicker: "River Aftercare Demo Clinic",
        title: "Tooth Extraction",
        facts: ["Clinic branded", "Browser-based", "No app or login"],
      },
    },
  ],
  faq: {
    eyebrow: "Common questions",
    h2: "Questions dental practices ask",
    items: [
      {
        question: "Do patients need an app or account?",
        answer: `No. Patients open their aftercare page in the browser from a durable link or QR code. No ${PRODUCT_NAME} app or patient login is required.`,
      },
      {
        question: "Can our dental practice change or create the instructions?",
        answer:
          "Yes, within your plan. Essential and Practice use the same editor. Your practice remains responsible for approving the clinical guidance it publishes.",
      },
      {
        question: "What dental templates are available?",
        answer:
          "River Aftercare Demo Clinic currently uses a Tooth Extraction sample guide. It is fictional and illustrative, and it is not clinically reviewed. Dental template availability is confirmed during onboarding as the library develops.",
      },
      {
        question:
          "Can River Aftercare replace printed dental aftercare sheets?",
        answer:
          "River Aftercare provides a digital alternative to printed postoperative and post-treatment instructions. Your practice can publish its approved guidance under its own brand and share it with patients through a link or QR code. Printed instructions can still be provided where appropriate.",
      },
      {
        question: "Can River Aftercare match our dental practice branding?",
        answer:
          "Yes. Patient pages can carry your logo, colours, curated typography, terminology and clinic contact details. Essential and Practice include the same branding controls, with Light, Dark and System presentation.",
      },
      {
        question: `Does ${PRODUCT_NAME} replace our practice-management system?`,
        answer: `No. ${PRODUCT_NAME} is patient aftercare publishing software. It is not currently a practice-management system, CRM, patient health record, messaging platform or clinical monitoring system.`,
      },
      {
        question: "How many custom aftercare guides can we publish?",
        answer:
          "Within your plan. The allowance is in the clinic-approved guidance section above.",
      },
    ],
  },
  cta: {
    h2: "Bring your dental aftercare online.",
    body: `Show us how your practice shares post-treatment instructions today and we'll walk you through a branded ${PRODUCT_NAME} experience.`,
    label: "Request a demo",
    secondaryLabel: "View pricing",
    secondaryHref: "/pricing",
  },
};

export const PHYSIOTHERAPY_LANDING: VerticalLandingContent = {
  path: "/physiotherapy",
  themeId: "physiotherapy",
  contextLink: {
    placement: "solution",
    before:
      "For practices focused on foot care and orthotic guidance, explore ",
    href: "/podiatry",
    label: "River Aftercare for podiatry",
    after: ".",
  },
  hero: {
    eyebrow: `${PRODUCT_NAME} for physiotherapy`,
    h1: "Keep recovery guidance clear between appointments.",
    body: "Share clinic-branded recovery guidance, written home exercise plans and home-care instructions that patients can revisit between appointments — by link or QR code, with no patient app or login.",
    primaryCtaLabel: "Request a demo",
    secondaryCta: {
      kind: "anchor",
      label: "See how River Aftercare works",
      href: "#workflow",
    },
    demoHeroLabel: PHYSIO_DEMO_HERO_LABEL,
    panel: {
      label: "How patients receive recovery guidance",
      items: [
        {
          title: "Clinic approved",
          body: "Clinic-controlled recovery guidance",
        },
        {
          title: "Clinic branded",
          body: "Your logo, colours and terminology stay visible",
        },
        {
          title: "Between visits",
          body: "Patients reopen the same durable link",
        },
        {
          title: "No app or login",
          body: "The page opens in the browser",
        },
      ],
    },
  },
  problem: {
    eyebrow: "Between visits",
    h2: "Patients leave the clinic with a plan. Remembering it later is harder.",
    cards: [
      {
        title: "Verbal guidance fades",
        body: "Movement cues, recovery advice and home-care instructions can be difficult to remember once the appointment is over.",
      },
      {
        title: "Printouts get separated from the care",
        body: "Paper and PDFs can be misplaced or difficult to find when the patient actually wants to check something.",
      },
      {
        title: "Between-visit guidance can feel fragmented",
        body: "Patients should be able to return to clear information from the clinic that is managing their recovery.",
      },
    ],
  },
  solution: {
    h2: "A branded home for between-visit guidance",
    body: `${PRODUCT_NAME} turns clinic-approved recovery and home-care guidance into branded web pages patients can revisit from the same durable link or QR code. Your logo, colours, terminology, contact details and guidance stay together in one patient experience.`,
    benefits: [
      {
        title: "Recovery guidance in one place",
        body: "Keep relevant written recovery, home-care and exercise guidance together in a page patients can revisit.",
      },
      {
        title: "Your clinic stays visible",
        body: "Keep your logo, colours, terminology and contact details visible between appointments.",
      },
      {
        title: "Easy access between visits",
        body: "Patients reopen the same durable link or QR code whenever they need to check the guidance again.",
      },
      {
        title: "Clinic-controlled content",
        body: "Your clinic approves what it publishes and remains responsible for its clinical content.",
      },
    ],
  },
  guidance: {
    eyebrow: "Between-visit care",
    h2: "Support the guidance that happens outside the treatment room",
    body: `Written home exercise plans, under your clinic's brand. Give patients a clear reference for the written exercises and home-care guidance your clinic publishes, without another patient account or app. Depending on your clinic's services and approved content, ${PRODUCT_NAME} can publish guidance such as:`,
    items: [
      "clinic-approved written home exercise plans",
      "written exercise guidance patients can read again",
      "a printable copy of the published plan",
      "post-appointment home-care information",
      "self-management and return-to-activity information",
      "clinic contact and escalation information",
    ],
    boundary: `${PRODUCT_NAME} publishes clinic-approved written guidance. It does not currently track exercise completion, adherence or patient progress.`,
    status: {
      label: "Current physiotherapy demo",
      value: "Home Exercise Plan",
    },
    note: `${PUBLIC_PLAN_ALLOWANCE_SUMMARY} Published physiotherapy templates are available for a clinic to enable. The River Aftercare Demo Clinic Home Exercise Plan is a separate sample and is not one of those production templates. If none of the published templates fits, your clinic can publish its own approved guidance within its plan.`,
  },
  workflow: {
    h2: "Fit aftercare into the workflow you already have",
    steps: [
      {
        title: "Prepare the guidance",
        body: `Use an available ${PRODUCT_NAME} template or clinic-approved recovery and home-care content.`,
      },
      {
        title: "Adapt it to your clinic",
        body: "Add your branding, terminology, and your clinic's approved instructions.",
      },
      {
        title: "Publish it under your brand",
        body: "Publish a durable patient-facing page with your clinic identity and contact details.",
      },
      {
        title: "Share it after the appointment",
        body: "Give patients the link directly or through a QR code.",
      },
    ],
  },
  extras: [
    {
      kind: "example",
      eyebrow: "Physiotherapy demo",
      h2: "See a home-care guide in the patient view",
      body: "River Aftercare Demo Clinic is fictional. Its Home Exercise Plan shows a written home-care guide, including schedules, expected symptoms, activity guidance, contact, and warning sections. It is a demonstration, not an individually prescribed plan. River Aftercare does not track exercise completion, adherence, or patient progress.",
      ctaLabel: "View live physiotherapy example",
      preview: {
        kicker: "River Aftercare Demo Clinic",
        title: "Home Exercise Plan",
        facts: ["Clinic branded", "No recovery timeline", "No app or login"],
      },
    },
    {
      kind: "copy",
      eyebrow: "How it fits",
      h2: "Designed to complement clinical software, not replace it",
      body: `${PRODUCT_NAME} focuses on clear patient-facing guidance. It is not currently a practice-management system, patient health record, messaging platform, clinical monitoring system or exercise-adherence tracker.`,
      highlights: [
        {
          title: "Guidance publishing",
          body: "A clinic-controlled place for the written guidance patients may need between appointments.",
        },
        {
          title: "Not exercise tracking",
          body: `${PRODUCT_NAME} does not currently track exercise completion, adherence or patient progress.`,
        },
        {
          title: "No patient account",
          body: "Patients return through a durable link or QR code without creating another account.",
        },
      ],
    },
  ],
  faq: {
    eyebrow: "Common questions",
    h2: "Questions physiotherapy clinics ask",
    items: [
      {
        question: `Is ${PRODUCT_NAME} a home exercise programme or exercise-tracking app?`,
        answer: `No. ${PRODUCT_NAME} is a patient aftercare publishing platform. It can publish clinic-approved written exercise, recovery and home-care guidance, but it does not currently track exercise completion, adherence or patient progress.`,
      },
      {
        question: "Do patients need an app or account?",
        answer: `No. Patients open their aftercare page in the browser from a durable link or QR code. No ${PRODUCT_NAME} app or patient login is required.`,
      },
      {
        question: "Can our clinic create or adapt its own recovery guidance?",
        answer:
          "Yes, within your plan. Essential and Practice use the same editor. Your clinic remains responsible for approving the clinical guidance it publishes.",
      },
      {
        question: "What physiotherapy templates are available?",
        answer: `Published ${PRODUCT_NAME} physiotherapy templates are available for a clinic to enable. They are separate from the River Aftercare Demo Clinic sample, Physiotherapy Home Exercise Plan, which is a demonstration and not a production template. If none of the published templates fits, your clinic can publish its own approved guidance within its plan. ${PRODUCT_NAME} does not track exercise completion, adherence or patient progress.`,
      },
      {
        question: `Can ${PRODUCT_NAME} match our physiotherapy clinic branding?`,
        answer:
          "Yes. Patient pages can carry your logo, colours, curated typography, terminology and clinic contact details. Essential and Practice include the same branding controls, with Light, Dark and System presentation.",
      },
      {
        question: `Does ${PRODUCT_NAME} replace our practice-management system or store patient health records?`,
        answer: `No. ${PRODUCT_NAME} is patient aftercare publishing software. It does not currently replace a practice-management system, store patient health records, provide patient messaging or monitor exercise adherence.`,
      },
    ],
  },
  cta: {
    h2: "Give recovery guidance a clearer place to live.",
    body: `Tell us how your physiotherapy clinic currently shares between-visit guidance and we'll show you how ${PRODUCT_NAME} could fit your workflow.`,
    label: "Request a demo",
    secondaryLabel: "View pricing",
    secondaryHref: "/pricing",
  },
};

export const CHIROPRACTIC_LANDING: VerticalLandingContent = {
  path: "/chiropractic",
  themeId: "chiropractic",
  hero: {
    eyebrow: `${PRODUCT_NAME} for chiropractic practices`,
    h1: "Give patients clearer guidance between chiropractic visits.",
    body: "Create and share practice-branded patient instructions, home-care plans and post-appointment guidance patients can revisit between visits — by link or QR code, with no patient app or login.",
    primaryCtaLabel: "Request a demo",
    secondaryCta: {
      kind: "anchor",
      label: "See how it works",
      href: "#workflow",
    },
    demoHeroLabel: CHIRO_DEMO_HERO_LABEL,
    panel: {
      label: "How patients receive practice guidance",
      items: [
        {
          title: "Clinic approved",
          body: "Practice-controlled home-care guidance",
        },
        {
          title: "Practice branded",
          body: "Your logo, colours and terminology stay visible",
        },
        {
          title: "Between visits",
          body: "Patients reopen the same durable link",
        },
        {
          title: "No app or login",
          body: "The page opens in the browser",
        },
      ],
    },
  },
  problem: {
    eyebrow: "After the appointment",
    h2: "Important guidance shouldn't disappear when the appointment ends.",
    cards: [
      {
        title: "Details are easy to forget",
        body: "Patients may leave with several pieces of home-care or self-management guidance to remember.",
      },
      {
        title: "Handouts are easy to lose",
        body: "Printed sheets and saved files are not always where the patient needs them later.",
      },
      {
        title: "Generic resources lose the clinic context",
        body: "Guidance is clearer when it remains visibly connected to the practice that provided it.",
      },
    ],
  },
  solution: {
    h2: "A consistent home for your practice's guidance",
    body: `${PRODUCT_NAME} turns clinic-approved home-care and post-appointment guidance into branded web pages patients can revisit from the same durable link or QR code. Your logo, colours, terminology, contact details and guidance stay together in one patient experience.`,
    benefits: [
      {
        title: "Practice branded",
        body: "Keep your logo, colours, terminology and contact details visible between visits.",
      },
      {
        title: "Easy to revisit",
        body: "Patients return through the same durable link or QR code whenever they need to check the guidance again.",
      },
      {
        title: "Consistent presentation",
        body: "Publish from structured guidance instead of rebuilding or resending the same instructions.",
      },
      {
        title: "Clinician controlled",
        body: "Your practice approves what it publishes and remains responsible for its clinical content.",
      },
    ],
  },
  guidance: {
    eyebrow: "Home-care guidance",
    h2: "Publish the guidance that supports your care",
    body: `Depending on your practice's services and approved content, ${PRODUCT_NAME} can publish written guidance such as:`,
    items: [
      "post-appointment care",
      "home-care instructions",
      "written movement or mobility reminders",
      "self-management guidance",
      "posture or everyday activity information",
      "clinic contact and escalation information",
    ],
    boundary:
      "These are examples of guidance a practice may choose to publish. Clinical content remains practice-approved.",
    note: `${PUBLIC_PLAN_ALLOWANCE_SUMMARY} Chiropractic template availability is confirmed during onboarding. If no suitable ${PRODUCT_NAME} template is available, your practice can publish its own approved guidance within its plan.`,
  },
  workflow: {
    h2: "From clinic-approved guidance to a page patients can revisit",
    steps: [
      {
        title: "Prepare the guidance",
        body: `Use an available ${PRODUCT_NAME} template or clinic-approved home-care and post-appointment content.`,
      },
      {
        title: "Adapt it to your practice",
        body: "Add your branding, terminology, and your clinic's approved instructions.",
      },
      {
        title: "Publish it under your brand",
        body: "Publish a durable patient-facing page with your practice identity and contact details.",
      },
      {
        title: "Share it after the appointment",
        body: "Give patients the link directly or through a QR code.",
      },
    ],
  },
  extras: [
    {
      kind: "copy",
      eyebrow: "How it fits",
      h2: "A publishing layer for patient guidance",
      body: `${PRODUCT_NAME} works alongside the software your practice already uses. It publishes the patient instructions, home-care plans and post-appointment guidance your practice approves, under your own brand.`,
      highlights: [
        {
          title: "Practice controlled",
          body: "The treating practice remains responsible for the guidance it publishes.",
        },
        {
          title: "Durable patient page",
          body: "A patient-facing place for approved home-care and post-appointment guidance.",
        },
        {
          title: "Not a clinical record",
          body: `${PRODUCT_NAME} does not replace your patient health record or practice-management system.`,
        },
      ],
    },
  ],
  faq: {
    eyebrow: "Common questions",
    h2: "Questions chiropractic practices ask",
    items: [
      {
        question: "Do patients need an app or account?",
        answer: `No. Patients open their aftercare page in the browser from a durable link or QR code. No ${PRODUCT_NAME} app or patient login is required.`,
      },
      {
        question:
          "Can our practice create or adapt its own home-care guidance?",
        answer:
          "Yes, within your plan. Essential and Practice use the same editor. Your practice remains responsible for approving the clinical guidance it publishes.",
      },
      {
        question: `Does ${PRODUCT_NAME} provide chiropractic treatment advice?`,
        answer: `No. ${PRODUCT_NAME} provides patient aftercare publishing technology. The treating practice remains responsible for the clinical information and instructions it chooses to publish.`,
      },
      {
        question: "What chiropractic templates are available?",
        answer: `Chiropractic template availability is confirmed during onboarding. If no suitable ${PRODUCT_NAME} template is available, your practice can publish its own approved guidance within its plan.`,
      },
      {
        question: `Can ${PRODUCT_NAME} match our chiropractic practice branding?`,
        answer:
          "Yes. Patient pages can carry your logo, colours, curated typography, terminology and practice contact details. Essential and Practice include the same branding controls, with Light, Dark and System presentation.",
      },
      {
        question: `Does ${PRODUCT_NAME} replace our practice-management system or patient health record?`,
        answer: `No. ${PRODUCT_NAME} publishes the patient guidance your practice chooses to share, alongside the software you already use. It does not currently replace a practice-management system, patient health record, messaging platform or clinical monitoring system.`,
      },
    ],
  },
  cta: {
    h2: "Keep your guidance connected to your practice.",
    body: `Tell us how you currently share home-care and post-appointment information and we'll show you what a ${PRODUCT_NAME} experience could look like for your practice.`,
    label: "Request a demo",
    secondaryLabel: "View pricing",
    secondaryHref: "/pricing",
  },
};

export const COSMETIC_CLINICS_LANDING: VerticalLandingContent = {
  path: "/cosmetic-clinics",
  themeId: "cosmetic",
  contextLink: {
    placement: "solution",
    before:
      "For medical skin procedures and clinician-approved wound-care guidance, explore our ",
    href: "/dermatology",
    label: "dermatology aftercare",
    after: " solution.",
  },
  hero: {
    eyebrow: `${PRODUCT_NAME} for cosmetic & aesthetic clinics`,
    h1: "Make post-treatment aftercare feel as considered as the treatment.",
    body: "Create and share clinic-branded post-treatment instructions that patients or clients can revisit after cosmetic and aesthetic treatments — by link or QR code, with no patient app or login.",
    primaryCtaLabel: "Request a demo",
    secondaryCta: {
      kind: "anchor",
      label: "See how it works",
      href: "#workflow",
    },
    demoHeroLabel: COSMETIC_DEMO_HERO_LABEL,
    panel: {
      label: "How patients receive clinic aftercare",
      items: [
        {
          title: "Clinic approved",
          body: "Clinic-controlled post-treatment aftercare",
        },
        {
          title: "Clinic branded",
          body: "Your logo, colours and terminology stay visible",
        },
        {
          title: "Reopen anytime",
          body: "Patients or clients reopen the same durable link",
        },
        {
          title: "No app or login",
          body: "The page opens in the browser",
        },
      ],
    },
  },
  problem: {
    eyebrow: "After treatment",
    h2: "Aftercare is part of the treatment experience.",
    cards: [
      {
        title: "The important questions often come later",
        body: "Patients or clients may want to recheck aftercare once they're home and the appointment itself is over.",
      },
      {
        title: "Paper doesn't match a premium experience",
        body: "Printed sheets and generic PDFs can feel disconnected from the clinic experience you worked to create.",
      },
      {
        title: "Generic handouts lose your identity",
        body: "Post-treatment guidance should remain clearly associated with the clinic that provided the treatment.",
      },
    ],
  },
  solution: {
    h2: "A polished, branded home for post-treatment guidance",
    body: `${PRODUCT_NAME} turns clinic-approved post-treatment aftercare into branded web pages patients or clients can revisit from the same durable link or QR code. Your logo, colours, terminology, contact details and guidance stay together in one patient experience.`,
    benefits: [
      {
        title: "Keeps the clinic experience intact",
        body: "Keep your logo, colours, terminology and contact details visible after treatment.",
      },
      {
        title: "Easy to revisit",
        body: "Patients or clients return through the same durable link or QR code whenever they need to check the guidance again.",
      },
      {
        title: "Consistent across the clinic",
        body: "Publish from structured guidance instead of recreating or resending the same aftercare instructions.",
      },
      {
        title: "Clinic controlled",
        body: "Your clinic approves what it publishes and remains responsible for its treatment and aftercare information.",
      },
    ],
  },
  guidance: {
    eyebrow: "Post-treatment experience",
    h2: "Build aftercare around the treatments your clinic provides",
    body: `Use an available ${PRODUCT_NAME} template where appropriate, or publish clinic-approved post-treatment guidance within the clinic's plan.`,
    note: `${PUBLIC_PLAN_ALLOWANCE_SUMMARY} Cosmetic and aesthetic template availability is confirmed during onboarding. If no suitable ${PRODUCT_NAME} template is available, your clinic can publish its own approved aftercare within its plan.`,
  },
  workflow: {
    h2: "From clinic-approved guidance to branded aftercare",
    steps: [
      {
        title: "Prepare the aftercare guidance",
        body: `Use an available ${PRODUCT_NAME} template or clinic-approved post-treatment content.`,
      },
      {
        title: "Adapt it to your clinic",
        body: "Add your branding, terminology, and your clinic's approved instructions.",
      },
      {
        title: "Publish it under your brand",
        body: "Publish a durable patient- or client-facing page with your clinic identity and contact details.",
      },
      {
        title: "Share it after treatment",
        body: "Give patients or clients the link directly or through a QR code.",
      },
    ],
  },
  extras: [
    {
      kind: "copy",
      eyebrow: "How it fits",
      h2: "Keep the experience recognisably yours",
      body: `${PRODUCT_NAME} is deliberately clinic-first. It gives your clinic a branded place to publish approved aftercare without asking patients or clients to join another consumer app.`,
      highlights: [
        {
          title: "Clinic identity",
          body: "Your logo, colours, terminology and contact details remain part of the aftercare experience.",
        },
        {
          title: "Durable aftercare",
          body: "Patients or clients return to the same branded page whenever they need to check the guidance.",
        },
        {
          title: "No app or account",
          body: "Aftercare opens in the browser from a durable link or QR code.",
        },
      ],
    },
  ],
  faq: {
    eyebrow: "Common questions",
    h2: "Questions cosmetic and aesthetic clinics ask",
    items: [
      {
        question: "Do patients or clients need an app or account?",
        answer: `No. Aftercare opens in the browser from a durable link or QR code. No ${PRODUCT_NAME} app or patient login is required.`,
      },
      {
        question:
          "Can our clinic create or adapt its own aftercare instructions?",
        answer:
          "Yes, within your plan. Essential and Practice use the same editor. Your clinic remains responsible for approving the aftercare information it publishes.",
      },
      {
        question: `Does ${PRODUCT_NAME} monitor patients after treatment?`,
        answer: `No. ${PRODUCT_NAME} publishes post-treatment guidance. It does not currently provide live clinical monitoring, treatment monitoring or emergency triage.`,
      },
      {
        question: "What cosmetic and aesthetic templates are available?",
        answer: `Cosmetic and aesthetic template availability is confirmed during onboarding. If no suitable ${PRODUCT_NAME} template is available, your clinic can publish its own approved aftercare within its plan.`,
      },
      {
        question: `Can ${PRODUCT_NAME} match our clinic branding?`,
        answer:
          "Yes. Patient or client pages can carry your logo, colours, curated typography, terminology and clinic contact details. Essential and Practice include the same branding controls, with Light, Dark and System presentation.",
      },
      {
        question: `Does ${PRODUCT_NAME} replace our clinic-management software or patient health record?`,
        answer: `No. ${PRODUCT_NAME} is patient aftercare publishing software. It does not currently replace clinic-management software, a patient health record, CRM, messaging platform or clinical monitoring system.`,
      },
    ],
  },
  cta: {
    h2: "Extend your clinic experience beyond the appointment.",
    body: `Tell us how your clinic currently delivers post-treatment aftercare and we'll show you how ${PRODUCT_NAME} can bring that guidance online under your brand.`,
    label: "Request a demo",
    secondaryLabel: "View pricing",
    secondaryHref: "/pricing",
  },
};

export const VERTICAL_LANDINGS = {
  "/dental": DENTAL_LANDING,
  "/oral-surgery": ORAL_SURGERY_LANDING,
  "/physiotherapy": PHYSIOTHERAPY_LANDING,
  "/chiropractic": CHIROPRACTIC_LANDING,
  "/podiatry": PODIATRY_LANDING,
  "/cosmetic-clinics": COSMETIC_CLINICS_LANDING,
  "/dermatology": DERMATOLOGY_LANDING,
  "/ophthalmology": OPHTHALMOLOGY_LANDING,
} as const satisfies Record<ClinicVerticalPath, VerticalLandingContent>;
