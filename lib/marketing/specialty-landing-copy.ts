import { PRODUCT_NAME } from "@/lib/branding/product-name";
import {
  ORAL_SURGERY_POSITIONING,
  ORAL_SURGERY_TEMPLATE_DISCLOSURE,
} from "@/lib/marketing/oral-surgery-availability";
import {
  DERMATOLOGY_TEMPLATE_DISCLOSURE,
  OPHTHALMOLOGY_TEMPLATE_DISCLOSURE,
  PODIATRY_TEMPLATE_DISCLOSURE,
} from "@/lib/marketing/specialty-template-availability";
import { PUBLIC_PLAN_ALLOWANCE_SUMMARY } from "@/lib/marketing/plans";
import type { VerticalLandingContent } from "@/lib/marketing/vertical-landing";

const CLINIC_CONTENT_RESPONSIBILITY =
  "Your practice remains responsible for approving all clinical content.";

function ownGuidanceIntroduction(focus: string): string {
  return `${ORAL_SURGERY_POSITIONING} Bring ${focus} into a professional, clinic-branded digital experience. Create and publish your own approved guidance using ${PRODUCT_NAME}'s guide editor, then share it by link or QR code. Your logo, colours, wording and contact details stay together.`;
}

function practitionerAuthoredNote(disclosure: string): string {
  return `${PUBLIC_PLAN_ALLOWANCE_SUMMARY} ${disclosure} ${CLINIC_CONTENT_RESPONSIBILITY}`;
}

export const ORAL_SURGERY_LANDING: VerticalLandingContent = {
  path: "/oral-surgery",
  themeId: "oral-surgery",
  contextLink: {
    placement: "fit",
    before: `${PRODUCT_NAME} also supports `,
    href: "/dental",
    label: "routine dental aftercare",
    after: " through its dedicated dental practice workflow.",
  },
  hero: {
    eyebrow: `${PRODUCT_NAME} for oral surgery practices`,
    h1: "Digital post-operative instructions for oral surgery practices.",
    previewH1:
      "Postoperative instructions patients can reopen after they leave.",
    body: "Share clinic-branded postoperative instructions that patients can reopen after they leave, by link or QR code, with no app or patient login.",
    primaryCtaLabel: "Request a demo",
    secondaryCta: {
      kind: "anchor",
      label: "See how it works",
      href: "#workflow",
    },
    panel: {
      label: "How patients receive oral surgery instructions",
      items: [
        {
          title: "Clinic approved",
          body: "Instructions your practice chooses to publish",
        },
        {
          title: "Practice branded",
          body: "Your identity stays on the patient page",
        },
        {
          title: "Reopen after leaving",
          body: "The same link or QR code, later the same day",
        },
        {
          title: "No app or login",
          body: "The page opens in the browser",
        },
      ],
    },
  },
  problem: {
    eyebrow: "After the procedure",
    h2: "The operation is finished. The instructions still have to travel home.",
    cards: [
      {
        title: "Postoperative detail is easy to lose",
        body: "Patients may leave with bleeding, wound-care and activity advice that is hard to remember once they are home.",
      },
      {
        title: "Paper and PDFs are awkward to find again",
        body: "A printed sheet can stay at the practice, and a file in a message thread is not always the page someone opens that evening.",
      },
      {
        title: "Surgical recovery has its own instructions",
        body: "Postoperative guidance after oral surgery is written for that procedure, and patients need it again once they are home.",
      },
    ],
  },
  solution: {
    h2: "One branded page for the instructions you already give",
    body: ownGuidanceIntroduction(
      "the postoperative instructions your practice already uses"
    ),
    benefits: [
      {
        title: "Written for this practice",
        body: "Publish the postoperative instructions your clinicians approve, in your terminology.",
      },
      {
        title: "Easy to reopen",
        body: "Patients return to the same page after they leave, without creating an account.",
      },
      {
        title: "Consistent for the team",
        body: "Share one published page instead of reassembling the same handout for every list.",
      },
      {
        title: "Clinic controlled",
        body: "Your practice decides what is published and remains responsible for the clinical content.",
      },
    ],
  },
  guidance: {
    eyebrow: "Clinic-approved instructions",
    h2: "Publish the postoperative guidance your practice already stands behind",
    body: `Depending on the procedures you provide, ${PRODUCT_NAME} can hold the written instructions your practice approves, such as:`,
    items: [
      "postoperative instructions for the procedures you perform",
      "wound-care information your clinicians have approved",
      "what the practice wants patients to avoid while recovering",
      "practice contact and escalation details",
    ],
    procedureParagraph:
      "Publish your practice's approved post-operative instructions for surgical extractions and other oral surgery procedures, using guidance written and approved by your clinicians.",
    boundary: `${PRODUCT_NAME} publishes the instructions your practice writes or approves. It does not decide clinical care, and it is not a substitute for urgent contact with the practice or emergency services.`,
    note: practitionerAuthoredNote(ORAL_SURGERY_TEMPLATE_DISCLOSURE),
  },
  workflow: {
    h2: "From approved instructions to a page patients can reopen",
    steps: [
      {
        title: "Prepare the instructions",
        body: "Start from the postoperative instructions your practice has already approved.",
      },
      {
        title: "Adapt them to the practice",
        body: "Add your branding, terminology, and the contact details patients should use.",
      },
      {
        title: "Publish under your name",
        body: "The patient page carries your practice identity, not a generic handout.",
      },
      {
        title: "Share it before they leave",
        body: "Give the link directly or through a QR code, so the same page can be reopened at home.",
      },
    ],
  },
  extras: [
    {
      kind: "copy",
      eyebrow: "How it fits",
      h2: "Extend your surgical care beyond the procedure",
      body: `${PRODUCT_NAME} sits beside the practice software you already use. It is the branded page for the postoperative instructions your clinicians approve, and patients reopen it from the same link or QR code after they leave.`,
      highlights: [
        {
          title: "Postoperative instructions together",
          body: "Publish the recovery guidance your clinicians approve, in your terminology.",
        },
        {
          title: "No patient account",
          body: "The page opens in the browser from a durable link or QR code.",
        },
        {
          title: "Not a clinical record",
          body: `${PRODUCT_NAME} does not replace your practice-management system or patient record.`,
        },
      ],
    },
  ],
  faq: {
    eyebrow: "Common questions",
    h2: "Questions oral surgery practices ask",
    items: [
      {
        question: "Is this the same product as dental aftercare?",
        answer: `No. Dental practices have their own ${PRODUCT_NAME} page for routine dental instructions. This page is for oral surgery practices sharing clinic-approved postoperative instructions after surgical care.`,
      },
      {
        question: "Do patients need an app or account?",
        answer: `No. Patients open the page in the browser from a link or QR code. No ${PRODUCT_NAME} app or patient login is required.`,
      },
      {
        question: "Can our practice write its own postoperative instructions?",
        answer:
          "Yes, within your plan. Essential and Practice use the same editor. Your practice remains responsible for the clinical content it publishes.",
      },
      {
        question: "Are ready-made oral surgery templates available?",
        answer: `No. ${ORAL_SURGERY_TEMPLATE_DISCLOSURE}`,
      },
      {
        question: `Does ${PRODUCT_NAME} tell a patient how to recover?`,
        answer: `No. ${PRODUCT_NAME} publishes the instructions your practice approves. It does not provide patient-specific clinical recommendations, remote assessment or emergency triage.`,
      },
      {
        question: `Does ${PRODUCT_NAME} replace our practice software?`,
        answer: `No. ${PRODUCT_NAME} is patient aftercare publishing software. It is not a practice-management system, patient record, messaging platform or clinical monitoring system.`,
      },
    ],
  },
  cta: {
    h2: "Give postoperative instructions a page patients can reopen.",
    body: `Tell us how your practice shares instructions after oral surgery and we will show you a branded ${PRODUCT_NAME} page.`,
    label: "Request a demo",
    secondaryLabel: "View pricing",
    secondaryHref: "/pricing",
  },
};

export const PODIATRY_LANDING: VerticalLandingContent = {
  path: "/podiatry",
  themeId: "podiatry",
  contextLink: {
    placement: "fit",
    before: `${PRODUCT_NAME} also supports written recovery and home-care guidance for `,
    href: "/physiotherapy",
    label: "physiotherapy clinics",
    after: ".",
  },
  hero: {
    eyebrow: `${PRODUCT_NAME} for podiatry practices`,
    h1: "Home-care guidance that stays available between appointments.",
    body: "Share clinic-branded post-treatment, foot-care and home-care guidance that patients can revisit between appointments, by link or QR code, with no app or patient login.",
    primaryCtaLabel: "Request a demo",
    secondaryCta: {
      kind: "anchor",
      label: "See how it works",
      href: "#workflow",
    },
    panel: {
      label: "How patients receive podiatry guidance",
      items: [
        {
          title: "Clinic approved",
          body: "Guidance your podiatry practice publishes",
        },
        {
          title: "Practice branded",
          body: "Your logo and wording stay on the page",
        },
        {
          title: "Between appointments",
          body: "Patients reopen the same link when they need it",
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
    h2: "Foot-care advice is given in the room. Patients often need it again at home.",
    cards: [
      {
        title: "Home-care steps are easy to mix up",
        body: "Dressings, nail-care limits and the way a patient should look after a foot can be hard to recall after the appointment.",
      },
      {
        title: "A leaflet does not stay with the question",
        body: "Printed advice is easy to misplace, especially when the question comes days later.",
      },
      {
        title: "Generic foot-care pages lose the practice",
        body: "Patients should be able to see that the guidance comes from the podiatry practice that saw them.",
      },
    ],
  },
  solution: {
    h2: "A branded place for the guidance you want patients to reread",
    body: ownGuidanceIntroduction(
      "the foot-care, orthotic and post-treatment instructions your practice already uses"
    ),
    benefits: [
      {
        title: "Written home-care guidance",
        body: "Keep the instructions you want patients to follow at home on one page.",
      },
      {
        title: "Your practice stays visible",
        body: "Logo, colours, terminology and contact details remain on the page.",
      },
      {
        title: "The same link next time",
        body: "Patients return to the published page without a new account or app.",
      },
      {
        title: "Clinician controlled",
        body: "Your practice approves the guidance and remains responsible for it.",
      },
    ],
  },
  guidance: {
    eyebrow: "Home-care guidance",
    h2: "Publish the foot-care information your clinic already gives",
    body: `Depending on your services and the content you approve, ${PRODUCT_NAME} can publish written guidance such as:`,
    items: [
      "post-treatment instructions after foot and nail procedures",
      "home-care steps your clinicians want patients to reread",
      "information about looking after orthoses, in the practice's own words",
      "practice contact and escalation details",
    ],
    boundary: `${PRODUCT_NAME} does not prescribe exercises, analyse gait, or monitor a patient's progress. It publishes the written guidance your practice approves.`,
    note: practitionerAuthoredNote(PODIATRY_TEMPLATE_DISCLOSURE),
  },
  workflow: {
    h2: "From the appointment to a page patients can revisit",
    steps: [
      {
        title: "Prepare the guidance",
        body: "Start from the home-care instructions your podiatry practice has already approved.",
      },
      {
        title: "Adapt it to your clinic",
        body: "Add your branding, terminology and the contact details for this practice.",
      },
      {
        title: "Publish it under your name",
        body: "Patients see your podiatry practice, not a generic foot-care article.",
      },
      {
        title: "Share it before they go",
        body: "Give the link or QR code so the same page can be opened again at home.",
      },
    ],
  },
  extras: [
    {
      kind: "copy",
      eyebrow: "How it fits",
      h2: "Keep your practice's foot-care guidance connected to patients",
      body: `${PRODUCT_NAME} publishes the post-treatment, orthotic and home-care guidance your podiatry practice approves. Patients reopen the same branded page between appointments.`,
      highlights: [
        {
          title: "Practice-written care",
          body: "Orthotic and foot-care information stays in the words your clinic approves.",
        },
        {
          title: "No remote monitoring",
          body: `${PRODUCT_NAME} does not watch healing, adherence or movement between visits.`,
        },
        {
          title: "No patient account",
          body: "The page opens in the browser from a link or QR code.",
        },
      ],
    },
  ],
  faq: {
    eyebrow: "Common questions",
    h2: "Questions podiatry practices ask",
    items: [
      {
        question: "Do patients need an app or account?",
        answer: `No. The page opens in the browser from a link or QR code. No ${PRODUCT_NAME} app or patient login is required.`,
      },
      {
        question: "Can we publish our own foot-care instructions?",
        answer:
          "Yes, within your plan. Essential and Practice use the same editor. Your practice remains responsible for the clinical content it publishes.",
      },
      {
        question: `Does ${PRODUCT_NAME} prescribe exercises or analyse gait?`,
        answer: `No. ${PRODUCT_NAME} publishes written guidance. It does not prescribe exercises, analyse gait, or monitor how a patient moves between appointments.`,
      },
      {
        question: "Are ready-made podiatry templates available?",
        answer: `No. ${PODIATRY_TEMPLATE_DISCLOSURE}`,
      },
      {
        question: `Can ${PRODUCT_NAME} carry our practice branding?`,
        answer:
          "Yes. Patient pages can carry your logo, colours, curated typography, terminology and contact details. Essential and Practice include the same branding controls, with Light, Dark and System presentation.",
      },
      {
        question: `Does ${PRODUCT_NAME} replace our practice software?`,
        answer: `No. ${PRODUCT_NAME} is patient aftercare publishing software. It is not a practice-management system, patient record, or clinical monitoring system.`,
      },
    ],
  },
  cta: {
    h2: "Give foot-care guidance a page patients can revisit.",
    body: `Tell us how your podiatry practice shares home-care instructions today and we will show you how ${PRODUCT_NAME} could fit.`,
    label: "Request a demo",
    secondaryLabel: "View pricing",
    secondaryHref: "/pricing",
  },
};

export const DERMATOLOGY_LANDING: VerticalLandingContent = {
  path: "/dermatology",
  themeId: "dermatology",
  contextLink: {
    placement: "fit",
    before: `${PRODUCT_NAME} also supports post-treatment guidance for `,
    href: "/cosmetic-clinics",
    label: "cosmetic and aesthetic clinics",
    after: ".",
  },
  hero: {
    eyebrow: `${PRODUCT_NAME} for dermatology practices`,
    h1: "Clear guidance after skin procedures, in the practice's own brand.",
    body: "Share clinic-approved instructions after skin procedures and skin treatment, so patients can revisit them when they need to, by link or QR code, with no app or patient login.",
    primaryCtaLabel: "Request a demo",
    secondaryCta: {
      kind: "anchor",
      label: "See how it works",
      href: "#workflow",
    },
    panel: {
      label: "How patients receive dermatology instructions",
      items: [
        {
          title: "Clinic approved",
          body: "Procedure guidance your practice publishes",
        },
        {
          title: "Practice branded",
          body: "Your identity stays with the instructions",
        },
        {
          title: "Reopen when needed",
          body: "The same link, after the patient has left",
        },
        {
          title: "No app or login",
          body: "The page opens in the browser",
        },
      ],
    },
  },
  problem: {
    eyebrow: "After a skin procedure",
    h2: "Wound-care questions usually start once the patient is home.",
    cards: [
      {
        title: "The explanation happens in the room",
        body: "Dressings, washing and what to watch for are easy to confuse after a biopsy, excision or other skin procedure.",
      },
      {
        title: "A printed sheet is a poor reference later",
        body: "Patients often want the practice's instructions again, not a general article they find themselves.",
      },
      {
        title: "The practice's instructions should travel home",
        body: "After a biopsy, excision or other medical skin procedure, patients need the wound-care guidance their clinic approved.",
      },
    ],
  },
  solution: {
    h2: "A professional digital home for skin-procedure aftercare",
    body: ownGuidanceIntroduction(
      "the wound-care and skin-procedure instructions your practice already uses"
    ),
    benefits: [
      {
        title: "Procedure guidance in one place",
        body: "Publish the wound-care and after-procedure instructions your clinic approves.",
      },
      {
        title: "Clearly your practice",
        body: "Logo, colours, terminology and contact details stay on the page.",
      },
      {
        title: "Available after the visit",
        body: "Patients return to the same page without an account or app.",
      },
      {
        title: "Clinic controlled",
        body: "Your practice approves every instruction it publishes.",
      },
    ],
  },
  guidance: {
    eyebrow: "Procedure guidance",
    h2: "Clinic-approved guidance after medical skin procedures",
    body: `A dermatology practice might publish written guidance for the procedures it provides. Examples of that kind of content, written and approved by the practice, include:`,
    items: [
      "instructions after a skin procedure the practice performs",
      "wound-care information the clinic wants patients to reread",
      "what the practice asks patients to avoid while a site heals",
      "practice contact details and when to call",
    ],
    boundary: `${PRODUCT_NAME} does not diagnose skin conditions, recommend treatment, or assess a wound from a photo.`,
    note: practitionerAuthoredNote(DERMATOLOGY_TEMPLATE_DISCLOSURE),
  },
  workflow: {
    h2: "From clinic-approved instructions to a page patients can revisit",
    steps: [
      {
        title: "Prepare the guidance",
        body: "Start from the procedure instructions your dermatology practice has already approved.",
      },
      {
        title: "Adapt it to the practice",
        body: "Add your branding, clinical wording and the contact path you want patients to use.",
      },
      {
        title: "Publish it as your practice",
        body: "Patients see your dermatology practice and the instructions you approved.",
      },
      {
        title: "Share the same link",
        body: "Hand over the link or QR code so the instructions can be reopened at home.",
      },
    ],
  },
  extras: [
    {
      kind: "copy",
      eyebrow: "How it fits",
      h2: "Wound-care guidance patients can reopen at home",
      body: `${PRODUCT_NAME} keeps clinic-approved instructions for biopsies, excisions and other medical skin procedures on a branded page, with your contact details beside them.`,
      highlights: [
        {
          title: "Medical skin procedures",
          body: "Write for biopsies, excisions and clinician-directed wound care.",
        },
        {
          title: "No remote assessment",
          body: `${PRODUCT_NAME} does not review photographs or decide whether a wound is healing as expected.`,
        },
        {
          title: "No patient account",
          body: "Instructions open in the browser from a link or QR code.",
        },
      ],
    },
  ],
  faq: {
    eyebrow: "Common questions",
    h2: "Questions dermatology practices ask",
    items: [
      {
        question: "How is this different from the cosmetic and aesthetic page?",
        answer:
          "Cosmetic and aesthetic clinics use a page for aftercare around those treatments. This page is for dermatology practices sharing guidance after skin procedures, biopsies, excisions and other medical skin treatment.",
      },
      {
        question: "Do patients need an app or account?",
        answer: `No. The page opens in the browser from a link or QR code. No ${PRODUCT_NAME} app or patient login is required.`,
      },
      {
        question: "Can our practice publish its own procedure instructions?",
        answer:
          "Yes, within your plan. Essential and Practice use the same editor. Your practice remains responsible for the clinical content it publishes.",
      },
      {
        question: `Does ${PRODUCT_NAME} diagnose or review wounds?`,
        answer: `No. ${PRODUCT_NAME} publishes written instructions. It does not diagnose, recommend treatment, or assess a wound remotely.`,
      },
      {
        question: "Are ready-made dermatology templates available?",
        answer: `No. ${DERMATOLOGY_TEMPLATE_DISCLOSURE}`,
      },
      {
        question: `Does ${PRODUCT_NAME} replace our practice software or record?`,
        answer: `No. ${PRODUCT_NAME} is patient aftercare publishing software. It is not a practice-management system, patient record, messaging platform or clinical decision-support system.`,
      },
    ],
  },
  cta: {
    h2: "Give skin-procedure instructions a page patients can revisit.",
    body: `Tell us how your dermatology practice shares after-procedure guidance and we will show you a branded ${PRODUCT_NAME} page.`,
    label: "Request a demo",
    secondaryLabel: "View pricing",
    secondaryHref: "/pricing",
  },
};

export const OPHTHALMOLOGY_LANDING: VerticalLandingContent = {
  path: "/ophthalmology",
  themeId: "ophthalmology",
  contextLink: {
    placement: "fit",
    before: "See the full range of ",
    href: "/clinics",
    label: "treatment-based practices",
    after: ` ${PRODUCT_NAME} supports.`,
  },
  hero: {
    eyebrow: `${PRODUCT_NAME} for ophthalmology practices`,
    h1: "Recovery guidance patients and carers can reopen.",
    body: "Share clinician-approved recovery and post-procedure instructions that patients and their carers can revisit, by link or QR code, with no app or patient login.",
    primaryCtaLabel: "Request a demo",
    secondaryCta: {
      kind: "anchor",
      label: "See how it works",
      href: "#workflow",
    },
    panel: {
      label: "How patients receive ophthalmology instructions",
      items: [
        {
          title: "Clinician approved",
          body: "Recovery guidance your practice publishes",
        },
        {
          title: "Practice branded",
          body: "Your clinic's name and contacts stay visible",
        },
        {
          title: "For patients and carers",
          body: "The same page can be opened again later",
        },
        {
          title: "No app or login",
          body: "The page opens in the browser",
        },
      ],
    },
  },
  problem: {
    eyebrow: "After the procedure",
    h2: "Recovery instructions are often reread by someone other than the person who heard them.",
    cards: [
      {
        title: "The visit is a lot to remember",
        body: "Activity limits, eye care and when to call can blur once the patient has left the practice.",
      },
      {
        title: "A carer may be the person who looks it up",
        body: "Instructions need to be findable again by the patient or by someone helping them, without a new account.",
      },
      {
        title: "A paper slip is easy to set aside",
        body: "The useful version is the one that can be opened again on a phone, in the practice's own words.",
      },
    ],
  },
  solution: {
    h2: "A single page for the recovery guidance you approve",
    body: ownGuidanceIntroduction(
      "the recovery instructions your practice already gives patients and the people supporting them"
    ),
    benefits: [
      {
        title: "One page to return to",
        body: "Recovery guidance, contact details and the practice's wording stay together.",
      },
      {
        title: "Readable in the browser",
        body: "The page uses the product's existing type, spacing and contrast. It is not a special accessibility mode.",
      },
      {
        title: "No account for the carer",
        body: "Whoever has the link can open the same page, without registering.",
      },
      {
        title: "Practice controlled",
        body: "Your clinicians remain responsible for the instructions the practice publishes.",
      },
    ],
  },
  guidance: {
    eyebrow: "Recovery guidance",
    h2: "Publish the instructions your practice wants reread",
    body: `An ophthalmology practice can publish the written recovery guidance it approves. That may include:`,
    items: [
      "post-procedure information for the operations the practice provides",
      "activity and eye-care guidance in the practice's own words",
      "when the practice wants to be contacted",
      "the clinic phone number and other contact details",
    ],
    boundary: `${PRODUCT_NAME} does not schedule eye drops, send medication reminders, monitor recovery, or give patient-specific treatment advice. Those instructions, if you want them written down, are authored by your practice.`,
    note: practitionerAuthoredNote(OPHTHALMOLOGY_TEMPLATE_DISCLOSURE),
  },
  workflow: {
    h2: "From the consultation to a page that can be opened again",
    steps: [
      {
        title: "Prepare the guidance",
        body: "Start from the recovery instructions your ophthalmology practice has already approved.",
      },
      {
        title: "Adapt it to the clinic",
        body: "Add your branding, wording and the contact details a patient or carer should use.",
      },
      {
        title: "Publish the page",
        body: "The result is a durable web page in your practice's name.",
      },
      {
        title: "Share the link",
        body: "Give it to the patient or carer directly, or as a QR code, before they leave.",
      },
    ],
  },
  extras: [
    {
      kind: "copy",
      eyebrow: "How it fits",
      h2: "Clear recovery guidance for patients and the people supporting them",
      body: `${PRODUCT_NAME} publishes the recovery guidance your ophthalmology practice approves, so a patient or someone supporting them can reopen the same branded page.`,
      highlights: [
        {
          title: "Shared with a carer",
          body: "No second account is required to open the practice's page.",
        },
        {
          title: "No medication scheduler",
          body: `${PRODUCT_NAME} does not time eye drops or send treatment reminders.`,
        },
        {
          title: "Not a clinical record",
          body: `${PRODUCT_NAME} does not replace your practice-management system, patient record or clinical monitoring.`,
        },
      ],
    },
  ],
  faq: {
    eyebrow: "Common questions",
    h2: "Questions ophthalmology practices ask",
    items: [
      {
        question: "Do patients or carers need an app or account?",
        answer: `No. The page opens in the browser from a link or QR code. No ${PRODUCT_NAME} app or login is required for the patient or a carer.`,
      },
      {
        question: "Can our practice publish its own recovery instructions?",
        answer:
          "Yes, within your plan. Essential and Practice use the same editor. Your practice remains responsible for the clinical content it publishes.",
      },
      {
        question: `Does ${PRODUCT_NAME} remind patients to use eye drops?`,
        answer: `No. ${PRODUCT_NAME} does not schedule medication, send drop reminders, or manage a patient's treatment. If you want drop instructions written down, your practice writes them into the guide.`,
      },
      {
        question: "Is there a special large-print or low-vision mode?",
        answer: `No. Patient pages use ${PRODUCT_NAME}'s existing type, spacing and contrast, including Light, Dark and System presentation. This is not a separate accessibility product, and it has not been certified for low vision.`,
      },
      {
        question: "Are ready-made ophthalmology templates available?",
        answer: `No. ${OPHTHALMOLOGY_TEMPLATE_DISCLOSURE}`,
      },
      {
        question: `Does ${PRODUCT_NAME} replace our practice software or clinical record?`,
        answer: `No. ${PRODUCT_NAME} is patient aftercare publishing software. It is not a practice-management system, patient record, clinical monitoring system or decision-support tool.`,
      },
    ],
  },
  cta: {
    h2: "Give recovery instructions a page patients and carers can reopen.",
    body: `Tell us how your ophthalmology practice shares post-procedure guidance and we will show you a branded ${PRODUCT_NAME} page.`,
    label: "Request a demo",
    secondaryLabel: "View pricing",
    secondaryHref: "/pricing",
  },
};
