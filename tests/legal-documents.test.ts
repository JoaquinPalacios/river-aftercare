import { describe, expect, it } from "vitest";

import { PRODUCT_NAME } from "@/lib/branding/product-name";
import type { LegalDocument } from "@/lib/legal/document";
import { parseLegalInline } from "@/lib/legal/inline-markup";
import {
  PRIVACY_DOCUMENT,
  STRIPE_PRIVACY_POLICY_URL,
} from "@/lib/legal/privacy";
import {
  LEGAL_ABN,
  LEGAL_DOCUMENT_STATUS,
  LEGAL_GOVERNING_LAW,
  LEGAL_LAST_UPDATED_ISO,
  LEGAL_OPERATOR_PERSON_NAME,
  LEGAL_PLACEHOLDERS,
  LEGAL_PRIVACY_EMAIL,
  LEGAL_PUBLIC_LOCATION,
  PRIVACY_LAST_UPDATED_ISO,
  TERMS_LAST_UPDATED_ISO,
} from "@/lib/legal/status";
import { TERMS_DOCUMENT } from "@/lib/legal/terms";
import {
  PRIVACY_PAGE_LEGALLY_APPROVED,
  TERMS_PAGE_LEGALLY_APPROVED,
} from "@/lib/seo/diagnostics";

const FORBIDDEN_DEV_COMMENTARY = [
  "This repository does not define",
  "Counsel should set",
  "Production is not provisioned",
  "Do not assume",
  "Desired production direction",
  "this page is published so reviewers",
  "production launch gate",
  "counsel should",
  "This is cautious draft language for counsel",
];

const FORBIDDEN_COMMERCIAL_LANGUAGE = [
  "All prices include GST",
  "includes GST",
  "GST included",
  "10% GST",
  "Tax Invoice",
  "GST registered",
  "GST credits",
  "NO REFUNDS",
  "All payments are final",
  "cancel immediately",
  "immediate cancellation",
  "immediate self-service cancellation",
  "Smart Retries",
  "Checkout Session",
  "webhook",
  "24/7",
  "24/7 support",
  "support SLA",
  "guaranteed response time",
  "dedicated account manager",
  "per-seat",
  "per seat",
  "extra seat",
  "additional-location",
  "additional location pricing",
  "guideTemplateId",
  "account@riveraftercare.com.au",
  "reviewed by counsel",
  "legally approved",
  "HIPAA compliance",
  "intends to use Stripe",
  "plans to use Stripe",
  "will use Stripe",
  "Stripe is coming soon",
  "once billing launches",
  "future billing provider",
  "when Stripe is enabled",
  "billing is not live",
  "manual invoicing",
];

const APPROVED_PRIVACY_PARAGRAPHS_9_TO_11 = {
  cookies: [
    "The staff portal uses an authentication session cookie necessary to keep an authorised user signed in and to protect access to clinic functions. This is an operational cookie, not an advertising cookie.",
    "Appearance preferences, such as Light, Dark or System theme, may be stored locally in the browser on River Aftercare websites and clinic pages. These preferences are used to remember the display choice on that device.",
    "**Website measurement on our public website.** River Aftercare uses Vercel Web Analytics and Vercel Speed Insights, provided by our hosting provider, only on approved public pages of riveraftercare.com.au: the home, about, clinics, pricing, contact and specialty pages, and our Privacy Policy and Terms pages. They are not used in the staff application, on sign-in, registration, account or billing pages, on patient aftercare guides, on clinic websites or on the demo clinic. These tools help us understand page views, the type of device and browser used, approximate location at country level and how quickly pages load. Before anything is sent, query strings and fragments are removed from the reported page addresses. We use this information to run and improve the website, and we do not use it for advertising or to build behavioural advertising profiles. This measurement is separate from the optional Google analytics described below and is not turned on or off by the analytics choice.",
    '**Optional Google analytics on our commercial website.** On the public pages of riveraftercare.com.au that describe our product for clinics and practices (the home, about, clinics, pricing and contact pages, and our specialty pages for dental, oral surgery, physiotherapy, chiropractic, podiatry, cosmetic clinics, dermatology and ophthalmology), we may use Google Tag Manager and Google Analytics to understand how those pages are used. This measurement is off until you select "Accept analytics". If you select "Decline optional analytics", the website and the demo enquiry form continue to work.',
    "Google Tag Manager and Google Analytics are not used on our Privacy Policy or Terms pages, patient aftercare guides, clinic websites, the demo clinic or the staff application.",
    "**What is collected.** If you accept, we record page views and a small number of actions on those pages, such as selecting a demo or pricing button, choosing a plan and successfully sending a demo enquiry. To provide the service, Google receives technical information from your browser, including your IP address, device and browser details, the web address of the page without any query string, the website you came from when it is a major search engine or LinkedIn, and a randomly generated identifier stored in a cookie. We do not send the contents of our contact form, names, email addresses, phone numbers, patient information, clinical guide content or account identifiers to Google Analytics, and we do not collect campaign tags or advertising click identifiers.",
    "**How we use it.** We use Google Analytics through aggregated reports, such as the number of visits to a page or how many visitors selected a plan. We do not use it to identify individual visitors. Google keeps the underlying event-level and user-level analytics information for two months, and that period is not extended when you return to the website. Aggregated reports derived from that information may be kept for longer.",
    "**Cookies and your choice.** Google Analytics uses first-party cookies named `_ga` and `_ga_<ID>`. We configure these cookies for riveraftercare.com.au only, so they are not shared with clinic, demo or staff websites, and to expire 180 days after they are set. Your analytics choice is stored separately in your browser's local storage on riveraftercare.com.au and is kept for 180 days, after which we ask again. If the stored choice has expired or cannot be read, Google analytics stays off until you choose again.",
    '**Changing your mind.** You can change or withdraw your choice at any time using "Privacy preferences" in the footer of our public website, including on our Privacy Policy and Terms pages. When you withdraw, our website deletes the Google Analytics cookies it can access in that browser, even on pages where Google analytics was not running, and stops loading Google analytics. If Google analytics was running on the page, the page also reloads. You can also delete cookies at any time in your browser settings. Withdrawing does not delete information that Google has already received.',
    "**No advertising.** River Aftercare does not use Google Ads conversion tracking, remarketing, advertising pixels or advertising personalisation, and Google signals is not enabled. Accepting analytics does not allow advertising cookies. If we decide to introduce advertising measurement, we will update this Policy before it starts and ask for any consent required.",
    "The Contact form and clinic registration use Cloudflare Turnstile for bot and abuse prevention as described above.",
    "When a Customer follows a link to a Stripe-hosted Checkout or billing portal, that Stripe-hosted page is operated by Stripe and may use cookies or similar technologies under Stripe's own policies. River Aftercare does not place Stripe advertising cookies on public patient guide pages.",
  ],
  providers: [
    "River Aftercare uses service providers to operate the Service. Current production providers include Vercel for application hosting, deployment and network delivery, and for website measurement and performance monitoring on our public website; Neon for the production PostgreSQL database; Cloudflare for object storage and Turnstile security services; Resend for application email, including registration confirmation and account-security messages, and for contact email delivery; and business email providers including Hostinger and Google for email routing, forwarding and mailbox functions. Where a visitor accepts optional analytics on our public commercial website, Google also provides Google Tag Manager and Google Analytics. River Aftercare uses Stripe as the payment and billing processor for subscription payments and billing management. Card and bank-account details entered for payment are handled by Stripe on Stripe-hosted pages. River Aftercare does not receive those full payment credentials. Stripe's handling of personal information is described in Stripe's privacy policy.",
    "We provide these service providers only with information reasonably necessary for the relevant service. They may in turn use authorised subprocessors in operating their infrastructure. Contact form contents, patient aftercare guides and clinic account information are not provided to Google Analytics.",
    "We may also disclose information where reasonably necessary to professional advisers such as accountants, insurers, lawyers or security specialists; to enforce or protect legal rights; in connection with a proposed sale or restructuring of the business where appropriate confidentiality protections apply; or where disclosure is required or authorised by law, court order or a competent regulator.",
    "We do not sell personal information.",
  ],
  overseas: [
    "River Aftercare is operated from Australia and primarily serves Australian healthcare practices.",
    "The main River Aftercare application database is hosted using Neon's Sydney, Australia region.",
    "Some other providers operate internationally. In particular, information processed through Vercel, Cloudflare, Resend, Google, Stripe and other infrastructure or payment providers may be processed outside Australia. This includes website measurement and performance information from our public website processed by Vercel Inc. in the United States, and, where a visitor has accepted optional analytics, Google Tag Manager and Google Analytics information processed by Google LLC in the United States and other countries where Google operates.",
    "Likely overseas locations include the **United States** and countries within **Europe**. Global network providers may also process transient network or security information in other countries through distributed infrastructure. Where a provider operates a large global network or changes subprocessors over time, a complete country-by-country list may not be practicable.",
    "Before disclosing personal information to an overseas provider, we take reasonable steps to ensure the provider handles it consistently with the Australian Privacy Principles, including through the provider's contractual data protection terms.",
    "We review our service-provider arrangements as the Service changes and will update this Policy where there is a material change to our usual overseas-disclosure practices.",
  ],
} as const;

function flattenLegalDocument(document: LegalDocument): string {
  return JSON.stringify(document);
}

function sectionText(document: LegalDocument, id: string): string {
  const section = document.sections.find((entry) => entry.id === id);
  if (!section) {
    throw new Error(`Missing legal section ${id}`);
  }

  return section.blocks
    .map((block) => {
      if (block.type === "p" || block.type === "placeholder") {
        return block.text;
      }
      if (block.type === "ul") {
        return block.items.join(" ");
      }
      return block.lines.join(" ");
    })
    .join(" ");
}

describe("legal documents", () => {
  it("publishes terms copy without a draft banner", () => {
    expect(TERMS_DOCUMENT.title).toBe("Terms & Conditions");
    expect(TERMS_DOCUMENT.status).toBe(LEGAL_DOCUMENT_STATUS);
    expect(TERMS_DOCUMENT.draftBanner).toBeNull();
    expect(TERMS_DOCUMENT.lastUpdatedIso).toBe(TERMS_LAST_UPDATED_ISO);
    expect(TERMS_DOCUMENT.lastUpdatedIso).toBe("2026-11-28");
    expect(TERMS_DOCUMENT.lastUpdatedLabel).toBe("28 November 2026");
    expect(TERMS_DOCUMENT.lastUpdatedIso).not.toBe(LEGAL_LAST_UPDATED_ISO);
    expect(LEGAL_DOCUMENT_STATUS).toBe("OWNER_APPROVED");
    expect(TERMS_PAGE_LEGALLY_APPROVED).toBe(true);
    expect(TERMS_DOCUMENT.sections.map((section) => section.id)).toEqual([
      "about",
      "definitions",
      "agreement",
      "customers",
      "service",
      "clinic-responsibilities",
      "clinical-responsibility",
      "patient-pages",
      "patient-health",
      "prohibited-use",
      "ip",
      "customer-licence",
      "platform-templates",
      "confidentiality",
      "privacy-data",
      "third-parties",
      "availability",
      "fees",
      "term",
      "suspension",
      "termination",
      "data-after-termination",
      "changes",
      "acl",
      "disclaimers",
      "liability",
      "indemnity",
      "force-majeure",
      "notices",
      "governing-law",
      "general",
      "contact",
    ]);
    expect(TERMS_DOCUMENT.sections.map((section) => section.title)).toEqual([
      "1. About River Aftercare",
      "2. Definitions",
      "3. Agreement and authority",
      "4. Customers and Authorised Users",
      "5. The Service",
      "6. Customer responsibilities",
      "7. Clinical responsibility",
      "8. Public aftercare pages",
      "9. Patient and health information",
      "10. Prohibited use",
      "11. River Aftercare intellectual property",
      "12. Customer Content and branding",
      "13. River Aftercare templates",
      "14. Confidentiality",
      "15. Privacy and data",
      "16. Third-party services",
      "17. Availability, maintenance and security",
      "18. Fees, billing and GST",
      "19. Subscription term, renewal and cancellation",
      "20. Suspension",
      "21. Termination",
      "22. Data after termination",
      "23. Changes to the Service, Terms and pricing",
      "24. Australian Consumer Law and non-excludable rights",
      "25. Disclaimers",
      "26. Liability",
      "27. Third-party claims and indemnities",
      "28. Events beyond reasonable control",
      "29. Notices and communications",
      "30. Governing law",
      "31. General",
      "32. Contact",
    ]);
    const body = flattenLegalDocument(TERMS_DOCUMENT);
    expect(body).toContain(PRODUCT_NAME);
    expect(body).toContain(LEGAL_OPERATOR_PERSON_NAME);
    expect(body).toContain(LEGAL_PRIVACY_EMAIL);
    expect(body).toContain(`mailto:${LEGAL_PRIVACY_EMAIL}`);
    expect(body).toContain(LEGAL_ABN);
    expect(body).toContain(LEGAL_PUBLIC_LOCATION);
    expect(body).toContain(LEGAL_GOVERNING_LAW);
    expect(body).toContain("an Australian sole trader trading as");
    expect(body).toContain("non-exclusive jurisdiction");
    expect(body).toContain("Australian dollars");
    expect(body).toContain("GST will be charged where applicable");
    expect(body).toContain("AUD $1,000");
    expect(body).toContain("Australian Consumer Law");
    expect(body).toContain(
      "People who only read a clinic's public aftercare page are not Customers"
    );
    expect(body).not.toContain(LEGAL_PLACEHOLDERS.legalEntityName);
    expect(body).not.toContain(LEGAL_PLACEHOLDERS.privacyEmail);
    expect(body).not.toContain("DRAFT FOR LEGAL REVIEW");
    expect(body).not.toContain("ACN");
    expect(body).not.toMatch(/(?<!non-)exclusive jurisdiction/);
    for (const phrase of FORBIDDEN_DEV_COMMENTARY) {
      expect(body.toLowerCase()).not.toContain(phrase.toLowerCase());
    }
    for (const phrase of FORBIDDEN_COMMERCIAL_LANGUAGE) {
      expect(body.toLowerCase()).not.toContain(phrase.toLowerCase());
    }
  });

  it("encodes the approved Stripe billing, plan and retention model in the Terms", () => {
    const fees = sectionText(TERMS_DOCUMENT, "fees");
    expect(fees).toContain("monthly or annual");
    expect(fees).toContain("charged in advance");
    expect(fees).toContain("Stripe-hosted payment and billing services");
    expect(fees).toContain(
      "uses Stripe-hosted payment and billing services to collect subscription payments"
    );
    expect(fees).not.toContain("intends to collect");
    expect(fees).toContain("card");
    expect(fees).toContain("Australian BECS Direct Debit");
    expect(fees).toContain(
      "does not receive or store full card numbers or full bank-account credentials"
    );
    expect(fees).toContain("does not itself mean that a payment has settled");
    expect(fees).toContain("pending until settlement is confirmed");
    expect(fees).toContain("standard **14-day** free trial");
    expect(fees).toContain("Essential or Practice");
    expect(fees).toContain("The Group plan does not include this trial");
    expect(fees).toContain("not a promotion code");
    expect(fees).toContain("not a publicly available discount");
    expect(fees).toContain(
      "cannot confirm whether the clinic has had a previous subscription"
    );
    expect(fees).toContain("payment is not opened");
    expect(fees).toContain(
      "There is no subscription fee during an eligible free trial."
    );
    expect(fees).toContain(
      "trial starts only once the subscription is verified and a payment method is recorded"
    );
    expect(fees).toContain(
      "Paid-plan entitlements activate only once the first invoice or payment is confirmed as paid"
    );
    expect(fees).toContain("price disclosed for the selected plan");
    expect(fees).not.toContain("A$49");
    expect(fees).not.toContain("A$119");
    expect(fees).toContain("GST will be charged where applicable");
    expect(fees).toContain("no routine refunds for change of mind");
    expect(fees).toContain("Duplicate charges");
    expect(fees).toContain("original payment method");
    expect(fees).toContain("Australian Consumer Law");
    expect(fees).not.toContain("14 calendar days");
    expect(fees).not.toContain("bank transfer");
    expect(fees).not.toContain("month-to-month");

    const term = sectionText(TERMS_DOCUMENT, "term");
    expect(term).toContain("monthly or annual");
    expect(term).toContain("renew automatically");
    expect(term).toContain("converts automatically to a paid subscription");
    expect(term).toContain(
      "first subscription payment becomes due at the end of the trial"
    );
    expect(term).toContain("Australian dollars");
    expect(term).toContain("Manage billing");
    expect(term).toContain("billing portal where available");
    expect(term).toContain("does not require separate approval");
    expect(term).toContain("The standard free trial does not apply to Group");
    expect(term).toContain("access continues until the trial ends");
    expect(term).toContain("The first subscription payment is not charged");
    expect(term).toContain("Future recurring charges stop.");
    expect(term).toContain("described in clause 20");
    expect(term).toContain(
      "Plan changes are not available during an eligible free trial."
    );
    expect(term).toContain(
      "Cancellation takes effect at the end of the current paid billing period"
    );
    expect(term).toContain("paid-through date");
    expect(term).toContain(
      "not refunded on a pro-rata basis, except where required by law"
    );
    expect(term).toContain(
      "upgrade to a higher plan may take effect immediately"
    );
    expect(term).toContain("appropriate prorated adjustment");
    expect(term).toContain(
      "downgrade to a lower plan takes effect at the next renewal"
    );
    expect(term).toContain(
      "Content is not automatically deleted merely because a downgrade is scheduled."
    );
    expect(term).toContain(
      "Supplying and verifying a payment method makes that method available for a later charge"
    );
    expect(term).toContain("does not itself collect the subscription fee");
    expect(term).toContain("seven days before an eligible free trial ends");
    expect(term).toContain("seven days before an upcoming renewal");
    expect(term).toContain("card payment or an Australian bank debit fails");
    expect(term).toContain("current operational settings");
    expect(term).toContain(
      "a different notice period may be required by that law"
    );
    expect(term).not.toContain(
      "ordinarily sends a reminder approximately 30 days before an annual subscription renews"
    );
    expect(term).not.toContain(
      "does not send an additional reminder before every ordinary monthly renewal"
    );
    expect(term).toContain(
      "does not provide a self-service upgrade or other change of plan"
    );
    expect(term).toContain("may require assistance from River Aftercare");
    expect(term).toContain(
      "schedules it from Billing, not from the billing portal"
    );

    const changes = sectionText(TERMS_DOCUMENT, "changes");
    expect(changes).toContain(
      "Published prices may change for new subscriptions"
    );
    expect(changes).toContain("at least 30 days' direct advance notice");
    expect(changes).toContain("affected subscription");
    expect(changes).toContain("current price");
    expect(changes).toContain("new price");
    expect(changes).toContain("effective date");
    expect(changes).toContain(
      "no earlier than an eligible renewal or billing period after that notice"
    );
    expect(changes).toContain("prepaid annual billing period");
    expect(changes).toContain("no cancellation penalty");
    expect(changes).toContain("Customer Commercial Terms");
    expect(changes).toContain("take precedence");
    expect(changes).toContain("grandfathered or promotional price");
    expect(changes).toContain("additional Clinic Site");
    expect(changes).toContain("additional Location");
    expect(changes).not.toContain("Stripe Tax");
    expect(changes).not.toContain("including GST");
    expect(PRIVACY_DOCUMENT.lastUpdatedIso).toBe("2026-12-11");

    const templates = sectionText(TERMS_DOCUMENT, "platform-templates");
    expect(templates).toContain("Essential plan may use available");
    expect(templates).toContain("templates as supplied");
    expect(templates).toContain("Practice plan may adapt available");
    expect(templates).toContain(
      "Group or other agreed arrangements have the template capabilities"
    );
    expect(templates).toContain(
      "create and fully edit its own clinic-authored custom guides"
    );
    expect(templates).toContain("Customer Content to the extent");
    expect(templates).toContain("retains its rights in the underlying");
    expect(templates).not.toContain(
      "The Customer may adapt available templates for its practice."
    );

    const service = sectionText(TERMS_DOCUMENT, "service");
    expect(service).toContain(
      "included allowances are determined by the applicable plan"
    );
    expect(service).toContain("custom clinic guides");
    expect(service).toContain("Authorised Users");
    expect(service).toContain("Priority support");
    expect(service).toContain("does not commit to a particular response time");

    const customers = sectionText(TERMS_DOCUMENT, "customers");
    expect(customers).toContain(
      "number of Authorised Users included with a Customer's subscription is determined by the applicable plan"
    );

    const thirdParties = sectionText(TERMS_DOCUMENT, "third-parties");
    expect(thirdParties).toContain("payment or billing providers");
    expect(thirdParties).toContain(
      "uses Stripe as its payment and billing processor"
    );
    expect(thirdParties).not.toContain("intends to use Stripe");
    expect(thirdParties).not.toContain("plans to use Stripe");

    const suspension = sectionText(TERMS_DOCUMENT, "suspension");
    expect(suspension).toContain("reasonable payment retries");
    expect(suspension).toContain("normal product access continues");
    expect(suspension).toContain("restrict staff authoring");
    expect(suspension).toContain("using Manage billing");
    expect(suspension).toContain(
      "do not fix a number of payment attempts or a set number of days"
    );
    expect(suspension).toContain(
      "Already-published patient-facing guides ordinarily remain"
    );
    expect(suspension).toContain("material security risk");
    expect(suspension).not.toContain("14 days after its due date");

    const afterEnd = sectionText(TERMS_DOCUMENT, "data-after-termination");
    expect(afterEnd).toContain(
      "free trial that ends without a collected subscription payment"
    );
    expect(afterEnd).toContain("measured from the end of that paid period");
    expect(afterEnd).toContain("measured from the end of the subscription");
    expect(afterEnd).toContain("up to **60 days**");
    expect(afterEnd).toContain(
      "separate from deleting the Customer's account or other records"
    );
    expect(afterEnd).toContain("do not require deletion on a particular day");
    expect(afterEnd).toContain("durable patient guide URLs");
    expect(afterEnd).toContain("For **30 days** after the subscription ends");
    expect(afterEnd).toContain("request an export by contacting");
    expect(afterEnd).toContain("admin@riveraftercare.com.au");
    expect(afterEnd).toContain("clinic-created or clinic-adapted guides");
    expect(afterEnd).toContain("does not provide an automated download");
    expect(afterEnd).toContain(
      "does not provide an automated deletion facility"
    );
    expect(afterEnd).toContain(
      "full payment-card or bank-account details, which are held by Stripe"
    );
    expect(afterEnd).toContain(
      "Cancellation or expiry of a subscription is not itself a request to delete"
    );
    expect(afterEnd).not.toContain("permanent");

    const acl = sectionText(TERMS_DOCUMENT, "acl");
    expect(acl).toContain(
      "Nothing in these Terms excludes, restricts or modifies"
    );
    expect(acl).toContain("Australian Consumer Law");
    expect(acl).toContain("section 64A");

    const clinical = sectionText(TERMS_DOCUMENT, "clinical-responsibility");
    expect(clinical).toContain("is not a healthcare provider");
    expect(clinical).toContain("general starting points");
    expect(clinical).toContain(
      "The Customer must determine whether any material is appropriate"
    );
  });

  it("publishes privacy copy without a draft banner and with named processing facts", () => {
    expect(PRIVACY_DOCUMENT.title).toBe("Privacy Policy");
    expect(PRIVACY_DOCUMENT.status).toBe(LEGAL_DOCUMENT_STATUS);
    expect(PRIVACY_DOCUMENT.draftBanner).toBeNull();
    expect(PRIVACY_DOCUMENT.lastUpdatedIso).toBe(PRIVACY_LAST_UPDATED_ISO);
    expect(PRIVACY_DOCUMENT.lastUpdatedIso).toBe("2026-12-11");
    expect(PRIVACY_DOCUMENT.lastUpdatedLabel).toBe("11 December 2026");
    expect(PRIVACY_DOCUMENT.lastUpdatedIso).not.toBe(LEGAL_LAST_UPDATED_ISO);
    expect(LEGAL_DOCUMENT_STATUS).toBe("OWNER_APPROVED");
    expect(PRIVACY_PAGE_LEGALLY_APPROVED).toBe(true);
    expect(PRIVACY_DOCUMENT.sections.map((section) => section.id)).toEqual([
      "who",
      "scope",
      "personal-information",
      "patient-health",
      "how-collected",
      "how-used",
      "browsing",
      "public-guides",
      "cookies",
      "providers",
      "overseas",
      "security",
      "retention",
      "data-breach",
      "communications",
      "access",
      "complaints",
      "children",
      "automated-decisions",
      "changes",
      "contact",
    ]);
    expect(PRIVACY_DOCUMENT.sections.map((section) => section.title)).toEqual([
      "1. Who we are",
      "2. Scope of this policy",
      "3. Personal information we collect",
      "4. Patient and health information",
      "5. How we collect information",
      "6. How we use personal information",
      "7. Browsing without identifying yourself",
      "8. Public clinic aftercare pages",
      "9. Cookies, browser storage, analytics and anti-abuse technology",
      "10. Service providers and disclosures",
      "11. Storage and overseas processing",
      "12. Security",
      "13. Retention and deletion",
      "14. Data breaches and security incidents",
      "15. Service communications and direct marketing",
      "16. Access, correction and deletion requests",
      "17. Privacy complaints",
      "18. Children",
      "19. Automated decision-making",
      "20. Changes to this Policy",
      "21. Contact",
    ]);
    const body = flattenLegalDocument(PRIVACY_DOCUMENT);
    expect(body).toContain(PRODUCT_NAME);
    expect(body).toContain(LEGAL_OPERATOR_PERSON_NAME);
    expect(body).toContain(LEGAL_PRIVACY_EMAIL);
    expect(body).toContain(`mailto:${LEGAL_PRIVACY_EMAIL}`);
    expect(body).toContain(LEGAL_ABN);
    expect(body).toContain(LEGAL_PUBLIC_LOCATION);
    expect(body).toContain("We do not sell personal information.");
    expect(body).toContain("Cloudflare Turnstile");
    expect(body).toContain("Vercel");
    expect(body).toContain("Neon");
    expect(body).toContain("Resend");
    expect(body).toContain("Hostinger");
    expect(body).toContain("Google");
    expect(body).toContain("Stripe");
    expect(body).toContain("United States");
    expect(body).toContain("Office of the Australian Information Commissioner");
    expect(body).toContain("Information and Privacy Commission NSW");
    expect(body).toContain("not a patient health record");
    expect(body).not.toContain(LEGAL_PLACEHOLDERS.privacyEmail);
    expect(body).not.toContain(LEGAL_PLACEHOLDERS.legalEntityName);
    expect(body).not.toContain("DRAFT FOR LEGAL REVIEW");
    expect(body).not.toContain("We store all information with Neon");
    expect(body).not.toContain("is not an APP entity");
    expect(body).not.toContain("Privacy Act certified");
    expect(body).not.toContain("exempt from the Privacy Act");
    expect(body).not.toContain("appropriate to a small B2B web application");
    expect(body).not.toContain("manual invoicing");
    expect(body).not.toContain(
      "does not require customers to provide payment-card details"
    );
    for (const phrase of FORBIDDEN_DEV_COMMENTARY) {
      expect(body.toLowerCase()).not.toContain(phrase.toLowerCase());
    }
    for (const phrase of FORBIDDEN_COMMERCIAL_LANGUAGE) {
      expect(body.toLowerCase()).not.toContain(phrase.toLowerCase());
    }
  });

  it("encodes Stripe billing identity, hosted credentials and distinct retention windows in Privacy", () => {
    const collected = sectionText(PRIVACY_DOCUMENT, "personal-information");
    expect(collected).toContain("legal entity name");
    expect(collected).toContain("trading or practice name");
    expect(collected).toContain("billing contact name");
    expect(collected).toContain("billing email");
    expect(collected).toContain("billing address");
    expect(collected).toContain("Australian Business Number (ABN)");
    expect(collected).toContain(
      "Australian Company Number (ACN) where used instead of an ABN"
    );
    expect(collected).toContain(
      "If a customer has no ABN, an ACN may be used instead"
    );
    expect(collected).toContain("are handled using Stripe");
    expect(collected).toContain("Stripe-hosted payment or billing pages");
    expect(collected).toContain("does not receive or store full card numbers");
    expect(collected).toContain("full bank-account credentials");
    expect(collected).toContain("including whether a free trial applies");
    expect(collected).toContain("time-limited link");
    expect(collected).toContain("public web address chosen for the clinic");
    expect(collected).toContain("stored only in hashed form");
    expect(collected).toContain(
      "clinic registration and related registration checks"
    );
    expect(collected).toContain("does not provide the contents of those forms");
    expect(collected).toContain("limited billing metadata");
    expect(collected).not.toContain("both ABN and ACN are required");

    const providers = sectionText(PRIVACY_DOCUMENT, "providers");
    expect(providers).toContain("Vercel");
    expect(providers).toContain("Neon");
    expect(providers).toContain("Cloudflare");
    expect(providers).toContain("Resend");
    expect(providers).toContain("Hostinger");
    expect(providers).toContain("Google");
    expect(providers).toContain(
      "uses Stripe as the payment and billing processor for subscription payments and billing management"
    );
    expect(providers).toContain(STRIPE_PRIVACY_POLICY_URL);

    const overseas = sectionText(PRIVACY_DOCUMENT, "overseas");
    expect(overseas).toContain("Stripe");
    expect(overseas).toContain("United States");
    expect(overseas).toContain("Europe");
    expect(overseas).toContain(
      "a complete country-by-country list may not be practicable"
    );
    expect(overseas).not.toContain("stored exclusively");

    const cookies = sectionText(PRIVACY_DOCUMENT, "cookies");
    expect(cookies).toContain("Stripe-hosted Checkout or billing portal");
    expect(cookies).toContain("operated by Stripe");
    expect(cookies).toContain(
      "does not place Stripe advertising cookies on public patient guide pages"
    );

    const uses = sectionText(PRIVACY_DOCUMENT, "how-used");
    expect(uses).toContain("set up and administer subscriptions");
    expect(uses).toContain("payment-provider customer record");
    expect(uses).toContain("recurring payments");
    expect(uses).toContain("failed or pending payments");
    expect(uses).toContain("billing-portal access");
    expect(uses).toContain("tax or accounting records where applicable");
    expect(uses).not.toContain("Tax Invoice");

    const communications = sectionText(PRIVACY_DOCUMENT, "communications");
    expect(communications).toContain("may be sent by");
    expect(communications).toContain("Stripe");
    expect(communications).toContain("payment receipts");
    expect(communications).toContain("payment-failure messages");
    expect(communications).toContain(
      "does not send a second payment-failure email"
    );
    expect(communications).toContain("Registration confirmation");
    expect(communications).toContain("notice before a free trial ends");
    expect(communications).toContain("notice before an upcoming renewal");
    expect(communications).toContain(
      "operational settings, not a promise of a separate"
    );

    const retention = sectionText(PRIVACY_DOCUMENT, "retention");
    expect(retention).toContain(
      "up to 60 days after the relevant subscription ends"
    );
    expect(retention).toContain(
      "including a free trial that ends without a collected subscription payment"
    );
    expect(retention).toContain(
      "Keeping a guide available is separate from deleting the clinic account"
    );
    expect(retention).toContain(
      "does not promise deletion on a particular day"
    );
    expect(retention).toContain(
      "30-day period during which the Customer may request an export"
    );
    expect(retention).toContain("admin@riveraftercare.com.au");
    expect(retention).toContain("There is no automated download.");
    expect(retention).toContain("There is no automated deletion facility.");
    expect(retention).toContain(
      "Cancellation or expiry of a subscription is not itself a request to delete an account"
    );
    expect(retention).toContain("Billing, accounting and taxation records");
    expect(retention).not.toContain("automatically deleted on day 31");
    expect(retention).not.toContain("automatically deleted on day 61");

    const patientHealth = sectionText(PRIVACY_DOCUMENT, "patient-health");
    expect(patientHealth).toContain(
      "not currently designed to collect, store or manage identifiable patient health records"
    );
    expect(patientHealth).toContain("identifiable health information");
    expect(PRIVACY_DOCUMENT.preamble.join(" ")).toContain(
      "not a patient health record"
    );
  });

  it("parses legal inline emphasis, mailto links and Stripe privacy links", () => {
    expect(
      parseLegalInline(
        `contact **[${LEGAL_PRIVACY_EMAIL}](mailto:${LEGAL_PRIVACY_EMAIL})**.`
      )
    ).toEqual([
      { type: "text", value: "contact " },
      {
        type: "strong",
        children: [
          {
            type: "link",
            href: `mailto:${LEGAL_PRIVACY_EMAIL}`,
            children: [{ type: "text", value: LEGAL_PRIVACY_EMAIL }],
          },
        ],
      },
      { type: "text", value: "." },
    ]);

    expect(
      parseLegalInline(
        `described in [Stripe's privacy policy](${STRIPE_PRIVACY_POLICY_URL}).`
      )
    ).toEqual([
      { type: "text", value: "described in " },
      {
        type: "link",
        href: STRIPE_PRIVACY_POLICY_URL,
        children: [{ type: "text", value: "Stripe's privacy policy" }],
      },
      { type: "text", value: "." },
    ]);
  });

  it("renders privacy sections 9 to 11 as the approved 11 December 2026 paragraphs", () => {
    for (const id of ["cookies", "providers", "overseas"] as const) {
      const section = PRIVACY_DOCUMENT.sections.find(
        (entry) => entry.id === id
      );
      expect(section).toBeDefined();
      const paragraphs = section?.blocks.map((block) => {
        expect(block.type).toBe("p");
        return block.type === "p"
          ? block.text.replaceAll(
              `[Stripe's privacy policy](${STRIPE_PRIVACY_POLICY_URL})`,
              "Stripe's privacy policy"
            )
          : "";
      });
      expect(paragraphs).toEqual([...APPROVED_PRIVACY_PARAGRAPHS_9_TO_11[id]]);
    }
  });
});
