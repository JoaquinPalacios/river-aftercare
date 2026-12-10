import { PRODUCT_NAME } from "@/lib/branding/product-name";
import { legalDocumentMeta, type LegalSection } from "@/lib/legal/document";
import {
  LEGAL_ABN,
  LEGAL_OPERATOR_PERSON_NAME,
  LEGAL_PRIVACY_EMAIL,
  LEGAL_PUBLIC_LOCATION,
  PRIVACY_LAST_UPDATED_ISO,
} from "@/lib/legal/status";

const PRIVACY_EMAIL_MARKDOWN = `**[${LEGAL_PRIVACY_EMAIL}](mailto:${LEGAL_PRIVACY_EMAIL})**`;

export const STRIPE_PRIVACY_POLICY_URL = "https://stripe.com/privacy";

const STRIPE_PRIVACY_POLICY_MARKDOWN = `[Stripe's privacy policy](${STRIPE_PRIVACY_POLICY_URL})`;

const SECTIONS: readonly LegalSection[] = [
  {
    id: "who",
    title: "1. Who we are",
    blocks: [
      {
        type: "p",
        text: `${PRODUCT_NAME} is operated by **${LEGAL_OPERATOR_PERSON_NAME}**, an Australian sole trader trading as **${PRODUCT_NAME}**, ABN **${LEGAL_ABN}**, based in ${LEGAL_PUBLIC_LOCATION}.`,
      },
      {
        type: "p",
        text: `For privacy questions, requests or complaints, contact ${PRIVACY_EMAIL_MARKDOWN}.`,
      },
    ],
  },
  {
    id: "scope",
    title: "2. Scope of this policy",
    blocks: [
      {
        type: "p",
        text: `This Privacy Policy applies to personal information handled through the public ${PRODUCT_NAME} website, clinic enquiries and other business communications, clinic and staff accounts, subscription and billing administration, clinic configuration and branding, clinic-published aftercare content, public clinic-branded aftercare pages, and the technical systems used to operate and secure the Service.`,
      },
      {
        type: "p",
        text: "We handle personal information in accordance with applicable Australian privacy laws. Where the Privacy Act 1988 (Cth), the Australian Privacy Principles, the Health Records and Information Privacy Act 2002 (NSW), or another privacy law applies to particular information or conduct, those requirements apply in addition to this Policy.",
      },
    ],
  },
  {
    id: "personal-information",
    title: "3. Personal information we collect",
    blocks: [
      {
        type: "p",
        text: `The information we collect depends on how a person interacts with ${PRODUCT_NAME}.`,
      },
      {
        type: "p",
        text: "For clinic enquiries and business contacts, we may collect a person's name, work email address, clinic or practice name, optional telephone number, the contents of their message, and subsequent business correspondence.",
      },
      {
        type: "p",
        text: "For clinic and staff accounts, we may collect a person's name, email address, password in hashed form, clinic membership, account role, authentication and session information, and records reasonably required to administer access to the Service. When a person registers a clinic, this includes the owner's name and email address, the password chosen for that account stored only in hashed form, the practice name, the public web address chosen for the clinic, the practice categories selected, and the Essential or Practice plan and monthly or annual interval selected. We record the Terms version accepted and the Privacy Policy version acknowledged. Before the clinic account is created, we email a time-limited link so the person can confirm that email address. We may also process information used to reset a password or confirm a later change of email address.",
      },
      {
        type: "p",
        text: "For subscription and billing administration, we may collect, where relevant, a legal entity name, trading or practice name, billing contact name, billing email, billing address, Australian Business Number (ABN), Australian Company Number (ACN) where used instead of an ABN, subscription and plan information, including whether a free trial applies, invoice and payment status, and transaction or reference information. An ABN is the usual Australian business identifier. If a customer has no ABN, an ACN may be used instead. Unusual cases may be handled manually.",
      },
      {
        type: "p",
        text: `Subscription payment setup and billing are handled using Stripe. Card details and Australian BECS Direct Debit details are entered on Stripe-hosted payment or billing pages. ${PRODUCT_NAME} does not receive or store full card numbers, and does not receive or store full bank-account credentials such as a complete BSB and account-number combination used for payment. Stripe handles those payment credentials. ${PRODUCT_NAME} may receive limited billing metadata, such as payment or subscription status, payment-method type, limited masked or payment-method identifiers where Stripe provides them, invoice identifiers or references, and transaction references.`,
      },
      {
        type: "p",
        text: "A clinic may store business and operational information including its display name, clinic contact details, emergency instructions, branding, colours, presentation settings, logos and other assets, and aftercare guides or other content created or adapted by the clinic.",
      },
      {
        type: "p",
        text: "Our application, hosting and security systems may also process technical information such as IP address, browser or user-agent information, requested URL, timestamps, HTTP response information, authentication events and similar operational or security information.",
      },
      {
        type: "p",
        text: "The Contact form, clinic registration and related registration checks use Cloudflare Turnstile to help distinguish legitimate visitors from automated traffic. Turnstile processes technical browser, device and network signals necessary for that security purpose. River Aftercare does not provide the contents of those forms, including messages or passwords, to Turnstile as part of that verification.",
      },
      {
        type: "p",
        text: `Email systems used by ${PRODUCT_NAME} may process email addresses, delivery information, message metadata and the contents of business or service emails.`,
      },
    ],
  },
  {
    id: "patient-health",
    title: "4. Patient and health information",
    blocks: [
      {
        type: "p",
        text: `${PRODUCT_NAME} is not currently designed to collect, store or manage identifiable patient health records or personalised patient information.`,
      },
      {
        type: "p",
        text: "Customers and other users must not enter or send through the Service patient names linked to clinical information, dates of birth, Medicare numbers, medical record numbers, diagnoses, clinical histories, treatment records, patient-specific clinical instructions or other identifiable health information.",
      },
      {
        type: "p",
        text: "Free-text fields, including the Contact form and clinic-authored guide fields, are intended for business communications and generic clinic-approved aftercare information. They must not be used for patient records.",
      },
      {
        type: "p",
        text: `If identifiable patient or health information is submitted to ${PRODUCT_NAME} contrary to these requirements, we may restrict access to or remove that information. Where reasonably practicable and lawful, we may also delete or de-identify it. Limited information may need to be retained where required by law or reasonably necessary to investigate a security incident, resolve a dispute or preserve relevant evidence.`,
      },
      {
        type: "p",
        text: `A clinic that requires software to store patient-specific or identifiable health information must not use the current ${PRODUCT_NAME} product for that purpose. Any future ${PRODUCT_NAME} functionality designed to handle patient information would require appropriate changes to the product, security controls, privacy arrangements and contractual terms before it is made available.`,
      },
    ],
  },
  {
    id: "how-collected",
    title: "5. How we collect information",
    blocks: [
      {
        type: "p",
        text: `We collect personal information directly from people when they contact us, correspond with us, register a clinic, create or use an authorised account, confirm an email address, configure a clinic, set up billing or a subscription, or otherwise deal with ${PRODUCT_NAME}.`,
      },
      {
        type: "p",
        text: "We may receive staff, clinic or business contact information from an authorised representative of the relevant clinic.",
      },
      {
        type: "p",
        text: "Technical and security information may be generated automatically when a person accesses or uses the Service.",
      },
      {
        type: "p",
        text: `${PRODUCT_NAME} does not purchase consumer marketing databases or sell personal information.`,
      },
    ],
  },
  {
    id: "how-used",
    title: "6. How we use personal information",
    blocks: [
      {
        type: "p",
        text: "We use personal information to respond to enquiries; onboard and administer customers; create and manage clinic and staff accounts; authenticate authorised users; provide, host and maintain clinic-branded aftercare pages; provide support and service communications; prevent abuse and protect the security of the Service; diagnose technical problems; measure and improve reliability and performance; maintain business and accounting records; establish, exercise or defend legal rights; and comply with applicable legal obligations.",
      },
      {
        type: "p",
        text: "We also use billing information to set up and administer subscriptions, including an eligible free trial; create and maintain the relevant payment-provider customer record; process recurring payments; administer monthly and annual billing; follow up failed or pending payments; provide billing-portal access; issue and maintain invoice or payment records; and maintain tax or accounting records where applicable.",
      },
      {
        type: "p",
        text: "We do not sell personal information or provide it to third parties for their own behavioural advertising.",
      },
    ],
  },
  {
    id: "browsing",
    title: "7. Browsing without identifying yourself",
    blocks: [
      {
        type: "p",
        text: `The ${PRODUCT_NAME} marketing website and generic public clinic aftercare pages can generally be viewed without creating an account or identifying yourself to ${PRODUCT_NAME}.`,
      },
      {
        type: "p",
        text: "Public aftercare guides do not require a patient login or patient account.",
      },
      {
        type: "p",
        text: `Where a person contacts ${PRODUCT_NAME} or requests support, sufficient contact information may be required so that we can respond to and administer the request.`,
      },
    ],
  },
  {
    id: "public-guides",
    title: "8. Public clinic aftercare pages",
    blocks: [
      {
        type: "p",
        text: "Public aftercare pages are published by the relevant clinic under that clinic's brand. Their URLs identify a clinic and a procedure or guide; they are not designed to identify a named patient.",
      },
      {
        type: "p",
        text: "Anyone who has the URL may be able to access a published guide, in the same way that they can access another public clinic webpage.",
      },
      {
        type: "p",
        text: `${PRODUCT_NAME} does not use public guide access to create patient profiles or patient health records.`,
      },
    ],
  },
  {
    id: "cookies",
    title: "9. Cookies, browser storage, analytics and anti-abuse technology",
    blocks: [
      {
        type: "p",
        text: "The staff portal uses an authentication session cookie necessary to keep an authorised user signed in and to protect access to clinic functions. This is an operational cookie, not an advertising cookie.",
      },
      {
        type: "p",
        text: `Appearance preferences, such as Light, Dark or System theme, may be stored locally in the browser on ${PRODUCT_NAME} websites and clinic pages. These preferences are used to remember the display choice on that device.`,
      },
      {
        type: "p",
        text: `**Website measurement on our public website.** ${PRODUCT_NAME} uses Vercel Web Analytics and Vercel Speed Insights, provided by our hosting provider, only on approved public pages of riveraftercare.com.au: the home, about, clinics, pricing, contact and specialty pages, and our Privacy Policy and Terms pages. They are not used in the staff application, on sign-in, registration, account or billing pages, on patient aftercare guides, on clinic websites or on the demo clinic. These tools help us understand page views, the type of device and browser used, approximate location at country level and how quickly pages load. Before anything is sent, query strings and fragments are removed from the reported page addresses. We use this information to run and improve the website, and we do not use it for advertising or to build behavioural advertising profiles. This measurement is separate from the optional Google analytics described below and is not turned on or off by the analytics choice.`,
      },
      {
        type: "p",
        text: `**Optional Google analytics on our commercial website.** On the public pages of riveraftercare.com.au that describe our product for clinics and practices (the home, about, clinics, pricing and contact pages, and our specialty pages for dental, oral surgery, physiotherapy, chiropractic, podiatry, cosmetic clinics, dermatology and ophthalmology), we may use Google Tag Manager and Google Analytics to understand how those pages are used. This measurement is off until you select "Accept analytics". If you select "Decline optional analytics", the website and the demo enquiry form continue to work.`,
      },
      {
        type: "p",
        text: "Google Tag Manager and Google Analytics are not used on our Privacy Policy or Terms pages, patient aftercare guides, clinic websites, the demo clinic or the staff application.",
      },
      {
        type: "p",
        text: "**What is collected.** If you accept, we record page views and a small number of actions on those pages, such as selecting a demo or pricing button, choosing a plan and successfully sending a demo enquiry. To provide the service, Google receives technical information from your browser, including your IP address, device and browser details, the web address of the page without any query string, the website you came from when it is a major search engine or LinkedIn, and a randomly generated identifier stored in a cookie. We do not send the contents of our contact form, names, email addresses, phone numbers, patient information, clinical guide content or account identifiers to Google Analytics, and we do not collect campaign tags or advertising click identifiers.",
      },
      {
        type: "p",
        text: "**How we use it.** We use Google Analytics through aggregated reports, such as the number of visits to a page or how many visitors selected a plan. We do not use it to identify individual visitors. Google keeps the underlying event-level and user-level analytics information for two months, and that period is not extended when you return to the website. Aggregated reports derived from that information may be kept for longer.",
      },
      {
        type: "p",
        text: "**Cookies and your choice.** Google Analytics uses first-party cookies named `_ga` and `_ga_<ID>`. We configure these cookies for riveraftercare.com.au only, so they are not shared with clinic, demo or staff websites, and to expire 180 days after they are set. Your analytics choice is stored separately in your browser's local storage on riveraftercare.com.au and is kept for 180 days, after which we ask again. If the stored choice has expired or cannot be read, Google analytics stays off until you choose again.",
      },
      {
        type: "p",
        text: `**Changing your mind.** You can change or withdraw your choice at any time using "Privacy preferences" in the footer of our public website, including on our Privacy Policy and Terms pages. When you withdraw, our website deletes the Google Analytics cookies it can access in that browser, even on pages where Google analytics was not running, and stops loading Google analytics. If Google analytics was running on the page, the page also reloads. You can also delete cookies at any time in your browser settings. Withdrawing does not delete information that Google has already received.`,
      },
      {
        type: "p",
        text: `**No advertising.** ${PRODUCT_NAME} does not use Google Ads conversion tracking, remarketing, advertising pixels or advertising personalisation, and Google signals is not enabled. Accepting analytics does not allow advertising cookies. If we decide to introduce advertising measurement, we will update this Policy before it starts and ask for any consent required.`,
      },
      {
        type: "p",
        text: "The Contact form and clinic registration use Cloudflare Turnstile for bot and abuse prevention as described above.",
      },
      {
        type: "p",
        text: `When a Customer follows a link to a Stripe-hosted Checkout or billing portal, that Stripe-hosted page is operated by Stripe and may use cookies or similar technologies under Stripe's own policies. ${PRODUCT_NAME} does not place Stripe advertising cookies on public patient guide pages.`,
      },
    ],
  },
  {
    id: "providers",
    title: "10. Service providers and disclosures",
    blocks: [
      {
        type: "p",
        text: `${PRODUCT_NAME} uses service providers to operate the Service. Current production providers include Vercel for application hosting, deployment and network delivery, and for website measurement and performance monitoring on our public website; Neon for the production PostgreSQL database; Cloudflare for object storage and Turnstile security services; Resend for application email, including registration confirmation and account-security messages, and for contact email delivery; and business email providers including Hostinger and Google for email routing, forwarding and mailbox functions. Where a visitor accepts optional analytics on our public commercial website, Google also provides Google Tag Manager and Google Analytics. ${PRODUCT_NAME} uses Stripe as the payment and billing processor for subscription payments and billing management. Card and bank-account details entered for payment are handled by Stripe on Stripe-hosted pages. ${PRODUCT_NAME} does not receive those full payment credentials. Stripe's handling of personal information is described in ${STRIPE_PRIVACY_POLICY_MARKDOWN}.`,
      },
      {
        type: "p",
        text: "We provide these service providers only with information reasonably necessary for the relevant service. They may in turn use authorised subprocessors in operating their infrastructure. Contact form contents, patient aftercare guides and clinic account information are not provided to Google Analytics.",
      },
      {
        type: "p",
        text: "We may also disclose information where reasonably necessary to professional advisers such as accountants, insurers, lawyers or security specialists; to enforce or protect legal rights; in connection with a proposed sale or restructuring of the business where appropriate confidentiality protections apply; or where disclosure is required or authorised by law, court order or a competent regulator.",
      },
      {
        type: "p",
        text: "We do not sell personal information.",
      },
    ],
  },
  {
    id: "overseas",
    title: "11. Storage and overseas processing",
    blocks: [
      {
        type: "p",
        text: `${PRODUCT_NAME} is operated from Australia and primarily serves Australian healthcare practices.`,
      },
      {
        type: "p",
        text: `The main ${PRODUCT_NAME} application database is hosted using Neon's Sydney, Australia region.`,
      },
      {
        type: "p",
        text: "Some other providers operate internationally. In particular, information processed through Vercel, Cloudflare, Resend, Google, Stripe and other infrastructure or payment providers may be processed outside Australia. This includes website measurement and performance information from our public website processed by Vercel Inc. in the United States, and, where a visitor has accepted optional analytics, Google Tag Manager and Google Analytics information processed by Google LLC in the United States and other countries where Google operates.",
      },
      {
        type: "p",
        text: "Likely overseas locations include the **United States** and countries within **Europe**. Global network providers may also process transient network or security information in other countries through distributed infrastructure. Where a provider operates a large global network or changes subprocessors over time, a complete country-by-country list may not be practicable.",
      },
      {
        type: "p",
        text: "Before disclosing personal information to an overseas provider, we take reasonable steps to ensure the provider handles it consistently with the Australian Privacy Principles, including through the provider's contractual data protection terms.",
      },
      {
        type: "p",
        text: "We review our service-provider arrangements as the Service changes and will update this Policy where there is a material change to our usual overseas-disclosure practices.",
      },
    ],
  },
  {
    id: "security",
    title: "12. Security",
    blocks: [
      {
        type: "p",
        text: `${PRODUCT_NAME} takes reasonable technical and organisational measures designed to protect personal information and customer information against misuse, interference, loss and unauthorised access, modification or disclosure.`,
      },
      {
        type: "p",
        text: "Our current controls include password hashing; authenticated and role-based staff access; clinic-level authorisation boundaries; secure production transport using HTTPS; separation between public, staff and clinic-facing functions; restricted access to production systems and credentials; and security controls provided by our infrastructure providers.",
      },
      {
        type: "p",
        text: "No internet service or storage system can be guaranteed to be completely secure. Customers are also responsible for protecting their own user accounts, devices and credentials.",
      },
    ],
  },
  {
    id: "retention",
    title: "13. Retention and deletion",
    blocks: [
      {
        type: "p",
        text: "We retain information only for as long as it is reasonably required for the purposes for which it was collected, for legitimate business administration, or to meet legal obligations.",
      },
      {
        type: "p",
        text: "Contact and prospective-customer information is normally retained for up to 12 months after the last meaningful interaction where no ongoing commercial relationship develops, unless it is reasonably required for longer.",
      },
      {
        type: "p",
        text: `Active clinic, staff and operational information is generally retained while the relevant clinic has an active relationship with ${PRODUCT_NAME}.`,
      },
      {
        type: "p",
        text: "Already-published public patient guides may remain accessible for up to 60 days after the relevant subscription ends, including a free trial that ends without a collected subscription payment. Where the subscription included a collected paid period, that period is measured from the end of the paid period. Where a free trial ends without a collected subscription payment, it is measured from the end of the subscription. Guides may be removed earlier where reasonably necessary for legal, security, prohibited-use, harm-prevention, customer-request, account-deletion or other lawful reasons. Keeping a guide available is separate from deleting the clinic account or other records.",
      },
      {
        type: "p",
        text: `Following the end of a subscription, including a free trial that ends without a collected subscription payment, ${PRODUCT_NAME} provides a 30-day period during which the Customer may request an export of available Customer-owned content by contacting ${PRIVACY_EMAIL_MARKDOWN}. Where practicable, that export covers clinic-created or clinic-adapted guides, clinic information and branding held for the clinic. There is no automated download. ${PRODUCT_NAME} does not include full payment-card or bank-account details in that export, because Stripe holds those details. After that period, ${PRODUCT_NAME} may delete active clinic account and operational information that is no longer required. There is no automated deletion facility. That possible deletion is separate from the public-guide availability described above, and this Policy does not promise deletion on a particular day. Cancellation or expiry of a subscription is not itself a request to delete an account. Information may be retained for longer where reasonably required for legal, security, accounting or dispute-related purposes.`,
      },
      {
        type: "p",
        text: "Operational and security logs are normally retained only for the period reasonably required for security, troubleshooting and infrastructure operations. Longer retention may occur where an incident is being investigated.",
      },
      {
        type: "p",
        text: `Deleted information may remain for a limited period in infrastructure-provider backups or recovery systems until those copies expire or are overwritten through normal provider retention and rotation processes. ${PRODUCT_NAME} does not use those backup copies as an active archive of deleted customer information.`,
      },
      {
        type: "p",
        text: "Billing, accounting and taxation records are retained for the period required under Australian law, commonly at least five years depending on the type of record and relevant circumstances.",
      },
    ],
  },
  {
    id: "data-breach",
    title: "14. Data breaches and security incidents",
    blocks: [
      {
        type: "p",
        text: `If ${PRODUCT_NAME} becomes aware of a suspected security incident involving personal information, we will investigate the circumstances and take reasonable containment and remediation measures.`,
      },
      {
        type: "p",
        text: `Where applicable law requires notification to affected individuals, the Office of the Australian Information Commissioner, another privacy regulator or another authority, ${PRODUCT_NAME} will make the required notification.`,
      },
    ],
  },
  {
    id: "communications",
    title: "15. Service communications and direct marketing",
    blocks: [
      {
        type: "p",
        text: "We distinguish service communications from promotional marketing.",
      },
      {
        type: "p",
        text: `Service communications include messages reasonably necessary to respond to an enquiry, administer an account or subscription, communicate security information, or provide support. Billing communications, including invoices, payment receipts, payment-failure messages, a notice before a free trial ends, a notice before an upcoming renewal, and payment-method or billing actions, may be sent by Stripe on ${PRODUCT_NAME}'s behalf or as ${PRODUCT_NAME}'s billing provider. The current Stripe settings for those trial-ending, renewal and failed card or bank-debit notices are described in the Terms. They are operational settings, not a promise of a separate ${PRODUCT_NAME} reminder. ${PRODUCT_NAME} shows the related payment status in the Service and does not send a second payment-failure email for the same event. Registration confirmation, account-security messages and other application email are sent through ${PRODUCT_NAME}'s email provider.`,
      },
      {
        type: "p",
        text: `Where ${PRODUCT_NAME} sends commercial electronic marketing, we will comply with applicable Australian spam and privacy requirements. Marketing messages will identify the sender and provide a functional way to unsubscribe where required. We will action valid electronic unsubscribe requests within the period required by law.`,
      },
      {
        type: "p",
        text: `Unsubscribing from marketing does not prevent ${PRODUCT_NAME} from sending messages reasonably necessary to operate an active account, administer a subscription, address security issues or respond to a request.`,
      },
    ],
  },
  {
    id: "access",
    title: "16. Access, correction and deletion requests",
    blocks: [
      {
        type: "p",
        text: `You may ask ${PRODUCT_NAME} for access to personal information we hold about you or ask us to correct information that is inaccurate, out of date, incomplete, irrelevant or misleading, where applicable.`,
      },
      {
        type: "p",
        text: "You may also request deletion of personal information. We will consider deletion requests having regard to applicable law, our contractual obligations, security requirements and any legitimate need to retain the information.",
      },
      {
        type: "p",
        text: "We may need to verify your identity before providing access to or changing personal information.",
      },
      {
        type: "p",
        text: "Clinic administrators can update much of their own clinic and staff information directly through the Service.",
      },
      {
        type: "p",
        text: `Please do not include patient records or patient clinical information in a privacy request sent to ${PRODUCT_NAME}.`,
      },
    ],
  },
  {
    id: "complaints",
    title: "17. Privacy complaints",
    blocks: [
      {
        type: "p",
        text: `If you believe ${PRODUCT_NAME} has mishandled your personal information, please contact ${PRIVACY_EMAIL_MARKDOWN} and provide enough information for us to understand and investigate the issue.`,
      },
      {
        type: "p",
        text: "We will acknowledge and investigate privacy complaints and aim to provide a substantive response within 30 days.",
      },
      {
        type: "p",
        text: `Depending on the circumstances and the law that applies, a person may also be able to complain to the **Office of the Australian Information Commissioner (OAIC)** or the **Information and Privacy Commission NSW / NSW Privacy Commissioner**. Ordinarily, the relevant regulator will expect the person to first give ${PRODUCT_NAME} a reasonable opportunity to address the complaint.`,
      },
    ],
  },
  {
    id: "children",
    title: "18. Children",
    blocks: [
      {
        type: "p",
        text: `${PRODUCT_NAME} is a business platform and does not provide patient or child accounts.`,
      },
      {
        type: "p",
        text: "Public clinic aftercare guides may be viewed by any person with access to the relevant URL, including parents, guardians or younger people. Those generic pages are not designed to collect a reader's personal or health information.",
      },
    ],
  },
  {
    id: "automated-decisions",
    title: "19. Automated decision-making",
    blocks: [
      {
        type: "p",
        text: `${PRODUCT_NAME} does not currently arrange for personal information to be used by an automated system to make decisions that could reasonably be expected to significantly affect an individual's rights or interests.`,
      },
      {
        type: "p",
        text: "If this changes, we will review our privacy obligations and update this Policy where required.",
      },
    ],
  },
  {
    id: "changes",
    title: "20. Changes to this Policy",
    blocks: [
      {
        type: "p",
        text: "We may update this Privacy Policy where our product, service providers, information-handling practices or legal obligations change.",
      },
      {
        type: "p",
        text: "The “Last updated” date will identify the current version. Material changes will be published on this page and, where appropriate, communicated directly to affected customers.",
      },
    ],
  },
  {
    id: "contact",
    title: "21. Contact",
    blocks: [
      {
        type: "p",
        text: "Privacy questions, requests and complaints can be sent to:",
      },
      {
        type: "address",
        lines: [
          `**${LEGAL_OPERATOR_PERSON_NAME}**`,
          `Sole trader trading as **${PRODUCT_NAME}**`,
          `ABN **${LEGAL_ABN}**`,
          LEGAL_PUBLIC_LOCATION,
          PRIVACY_EMAIL_MARKDOWN,
        ],
      },
      {
        type: "p",
        text: "Please do not send patient records or patient clinical information to this address.",
      },
    ],
  },
];

export const PRIVACY_DOCUMENT = legalDocumentMeta({
  slug: "/privacy",
  title: "Privacy Policy",
  intro: `This Privacy Policy explains how ${PRODUCT_NAME} handles personal information in connection with the ${PRODUCT_NAME} website, clinic and staff accounts, business communications, and clinic-branded public aftercare pages.`,
  preamble: [
    `${PRODUCT_NAME} is a business-to-business publishing platform for healthcare practices. The current product is not a patient health record and is not designed to collect identifiable patient health information.`,
  ],
  lastUpdatedIso: PRIVACY_LAST_UPDATED_ISO,
  sections: SECTIONS,
});
