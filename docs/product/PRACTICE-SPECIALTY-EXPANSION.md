# Practice specialty expansion

River Aftercare stays one platform. This note records the Phase 1 foundation and the boundaries for the later marketing and clinical phases.

Authoritative catalogue: [`lib/aftercare/service-category.ts`](../../lib/aftercare/service-category.ts). Decision: [ADR 0030](../adr/0030-practice-specialty-expansion-foundation.md).

## Release meanings

| State                       | What it allows                                                   | Phase 1                                                   |
| --------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------- |
| Platform-supported          | Valid identifier on a site, template, or guide                   | All eight                                                 |
| Commercially selectable     | Public registration, operator Create clinic, staff site services | Dental, Physiotherapy, Chiropractic, Cosmetic & Aesthetic |
| Approved clinical templates | Published canonical instructions for that specialty              | Unchanged. No new templates                               |
| Publicly marketed           | Route, navigation, metadata, sitemap                             | The existing four URLs only                               |

The Phase 1 column is the foundation record. The current release candidate sets both flags on all eight identifiers. Production deployment of Ophthalmology remains pending owner review and merge. See Phase 4B.4.

Turning on a specialty for onboarding is `commerciallySelectable: true` on its catalogue entry. Turning on a public page is `publiclyMarketed: true` plus the marketing implementation below. Neither flag publishes clinical content.

`commerciallySelectable` decides whether a specialty can be newly chosen. A site that already stores it keeps it when the flag is later turned off. The settings save reads that association from the database inside the account-structure lock. It does not trust a hidden field. Submitting the identifier anyway is rejected, so the request cannot add a specialty that is not selectable. Published guides and template eligibility follow the categories that remain. `publiclyMarketed` does not change those rows.

Registration, operator Create clinic, and a new staff site still refuse a specialty that is not selectable. Those paths create the association. An account-split copy keeps stored categories, including one that is no longer selectable. There is no settings control that removes a retained specialty. The service form shows it as a disabled Retained checkbox, and that checkbox is not submitted.

## Identifiers

Display order is the catalogue order. PostgreSQL stores the original four first, then the new four, because enum values can only be appended.

| Identifier           | Label                | Group                | Planned path        | Selectable | Marketed |
| -------------------- | -------------------- | -------------------- | ------------------- | ---------- | -------- |
| `DENTAL`             | Dental               | Dental & oral health | `/dental`           | yes        | yes      |
| `ORAL_SURGERY`       | Oral surgery         | Dental & oral health | `/oral-surgery`     | yes        | yes      |
| `PHYSIOTHERAPY`      | Physiotherapy        | Allied health        | `/physiotherapy`    | yes        | yes      |
| `CHIROPRACTIC`       | Chiropractic         | Allied health        | `/chiropractic`     | yes        | yes      |
| `PODIATRY`           | Podiatry             | Allied health        | `/podiatry`         | yes        | yes      |
| `COSMETIC_AESTHETIC` | Cosmetic & Aesthetic | Medical & aesthetic  | `/cosmetic-clinics` | yes        | yes      |
| `DERMATOLOGY`        | Dermatology          | Medical & aesthetic  | `/dermatology`      | yes        | yes      |
| `OPHTHALMOLOGY`      | Ophthalmology        | Medical & aesthetic  | `/ophthalmology`    | yes        | yes      |

Groups are not stored on `Clinic`, `ClinicSite`, or `ClinicEntitlement`.

## Migration

`20261129120000_add_practice_specialty_categories` appends four enum values. It does not rewrite rows.

Production rollout stays the existing schema-gate sequence in [PRODUCTION-MIGRATION.md](../launch/PRODUCTION-MIGRATION.md). Merging to `main` starts a Vercel Production build. The schema gate runs `prisma migrate status` and fails while this migration is pending. That failure does not replace the current Production deployment, and Vercel does not run `migrate deploy`. From a trusted machine, on a checkout of the exact merged SHA:

```bash
pnpm prod:db:status
pnpm prod:db:migrate --apply
pnpm prod:db:verify
```

Those three commands are still the repository commands. `status` and `verify` are read-only. `migrate` without `--apply` prints the action and does not deploy. Apply uses unpooled `DIRECT_URL` from `.env.neon-production`. Then redeploy that same SHA from Vercel. The schema gate passes only when `migrate status` reports the database in sync. This change does not apply the migration and does not deploy.

The migration can be applied before the new application serves. The current Production deployment does not write the new enum values. Applying it first, then redeploying the merged SHA, is the safe order: the failed build leaves the old deployment in place, the migration is applied from that SHA, then the same SHA is redeployed. Do not apply it from a different commit than the one that will serve.

PostgreSQL cannot drop an enum value. Do not add a down migration.

Application rollback is safe only while no row stores `ORAL_SURGERY`, `PODIATRY`, `DERMATOLOGY`, or `OPHTHALMOLOGY`. The previous Prisma client fails when a query materialises one of those values. Release flags do not prevent the write. Operator template create, import, and duplicate accept all eight categories as soon as the new application is serving. The first draft template, site association, practice guide, or registration intent that stores a new value is the point at which returning to the previous SHA is unsafe.

Before that point, the deployment already in Production can keep serving a migrated database. A new Production build of a SHA that does not contain `20261129120000_add_practice_specialty_categories` fails the schema gate, because the migration is recorded in the database and missing from that checkout. Do not bypass the gate. After a new value is stored, the old application cannot read that row.

`countAppendedSpecialtyUsage()` in `lib/aftercare/specialty-release-usage.ts` is the read-only count of those four values on site associations, canonical templates, practice guides, and registration intents. Use it against a disposable or explicitly authorised database. It is not a production script and it was not run against Neon.

## Impact matrix

| Subsystem                | Files                                                                                               | Phase 1 change                                                                                           | Risk                                                              |
| ------------------------ | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Catalogue                | `lib/aftercare/service-category.ts`                                                                 | Eight entries, labels, groups, paths, two release flags                                                  | Low. Existing labels unchanged                                    |
| Database                 | `prisma/schema.prisma`, new migration                                                               | Append-only enum                                                                                         | Medium until the production migration is applied. No data rewrite |
| Registration             | `lib/auth/registration-intent.ts`, register form                                                    | Still the original four. A posted new identifier is invalid                                              | Low                                                               |
| Operator clinic creation | `lib/operator/create-operator-clinic.ts`, create-clinic form                                        | Still the original four                                                                                  | Low                                                               |
| Staff sites              | `lib/clinics/site-service-categories.ts`, `site-location-schemas.ts`, `service-category-fields.tsx` | Selectable categories still edit. A stored category that is not selectable is kept and shown as retained | Low. The save cannot add a specialty that is not selectable       |
| Operator templates       | template forms, `lib/canonical-templates/schemas.ts`, import                                        | Accept and list all eight. No template body is added                                                     | Low. Clinics do not see a template outside their site categories  |
| Guides                   | `lib/clinic-portal/guide-schemas.ts`, create and editor                                             | Accept a platform category, then require it on the account’s sites                                       | Low. Existing compatibility rule                                  |
| Empty libraries          | `owner-setup.ts`, create-guide form, Getting started                                                | Already name a category with no template                                                                 | Low                                                               |
| Shared demo              | `primary-site-location.mjs`, `shared-demo-config.ts`                                                | `demodental` stays on the original four                                                                  | Low                                                               |
| Marketing and SEO        | `lib/seo/*`, `lib/marketing/clinic-verticals.ts`, vertical pages                                    | Phase 2 routes exist and return 404 while `publiclyMarketed` is false. They are absent from the sitemap  | Low                                                               |
| Patient guides           | Public renderer                                                                                     | No specialty branch. Labels are not a clinical claim                                                     | Low                                                               |
| Billing                  | Stripe, entitlements, plans                                                                         | Unchanged. Specialty is not a price dimension                                                            | Low                                                               |
| Tenancy and auth         | Hostname routing, roles                                                                             | Unchanged                                                                                                | Low                                                               |

## Phase 2 — marketing and SEO

Implemented. All eight specialty routes exist. In this release candidate, Dental, Oral surgery, Physiotherapy, Chiropractic, Podiatry, Cosmetic & Aesthetic, Dermatology, and Ophthalmology are publicly marketed. A specialty whose `publiclyMarketed` flag is false still returns 404. The preview route is unchanged.

### Routes

`/oral-surgery`, `/podiatry`, `/dermatology`, and `/ophthalmology` use `MarketingVerticalLanding` and the existing SEO resolver. `/dental`, `/physiotherapy`, `/chiropractic`, and `/cosmetic-clinics` are unchanged. There are no category landing pages and no country routes.

A direct request returns the existing static 404 while `publiclyMarketed` is false. The page module calls `notFound()` before it renders. Hiding a link is not the gate.

### Catalogue and navigation

`specialtyDirectory()` reads group membership and display order from `SERVICE_CATEGORY_CATALOGUE`. The public view keeps only `publiclyMarketed` entries and drops a group that would be empty. The header still has one Clinics control. Overview stays the first link, then the groups. A catalogue with four or fewer visible specialties stacks the panel. Three columns appear only when all three groups have a visible specialty and at least six specialties are visible, and only from the 64rem breakpoint. The committed eight-specialty catalogue uses that three-column layout: Dental and Oral surgery; Physiotherapy, Chiropractic, and Podiatry; Cosmetic & Aesthetic, Dermatology, and Ophthalmology. The mobile menu uses the same groups as labels, then the specialty links, so a specialty is one tap from the open menu.

The homepage lists the specialties that are actually marketed. Four or fewer stay in the existing card grid. More than four use the grouped sections. The Clinics hub keeps its current hero, the “Beyond these four” line, and the four named cards only when the visible paths are exactly `/dental`, `/physiotherapy`, `/chiropractic`, and `/cosmetic-clinics`. Any other count uses count-independent copy and the catalogue itself, and it omits an empty group. A single specialty, or three, stays a flat card grid. Five stays stacked because three columns start only at six visible specialties with every group populated. The footer stays a flat Overview plus specialty list. It uses two columns only when more than five specialties are visible, and those two columns stay inside the clinics group so they do not run into Product or Legal.

### SEO precedence

`MARKETING_SEO_PATHS` includes the four unpublished routes so an operator can prepare titles, descriptions, and Open Graph text. That is the one difference from the earlier rule that a path entered the registry only when it was marketed.

`isPubliclyServedMarketingPath()` is applied before indexing:

1. `publiclyMarketed` decides whether the route is publicly available.
2. Resolved SEO, including an operator override, decides indexing for an available page.
3. The sitemap includes an available page only when that resolved indexing is on.
4. An operator Allow indexing value cannot publish an unreleased specialty, add it to the sitemap, or add it to `llms.txt`.

The marketing phase stored `index: true` and `lastModified: 2026-11-29` for the four new pages. Later activations updated `lastModified` when public copy changed. `/ophthalmology` is `2026-12-01`. A page is absent from the sitemap while `publiclyMarketed` is false. `robots.txt` allows each publicly marketed specialty path, including `/ophthalmology`. Unpublished routes also omit the acquisition `WebPage` node. An Allow indexing override still cannot publish a specialty whose public flag is false.

### Preview

`RIVER_MARKETING_SPECIALTY_PREVIEW=1` with `NODE_ENV` other than `production` serves `/specialty-preview`, `/specialty-preview/home`, `/specialty-preview/clinics`, and `/specialty-preview/<slug>` for all eight specialties. The shell on those routes uses the platform view, so navigation, the homepage, and the hub show the eight-specialty layout. That view is not the production route. The public paths still 404 while `publiclyMarketed` is false. This release candidate has no unpublished specialty. The preview route stays unavailable in production, and the flag architecture stays in place for a later specialty or a rollback.

Production builds inline `NODE_ENV=production`. `next start`, and a Vercel production-mode deployment, return HTTP 404 for `/specialty-preview` and for each unpublished specialty path even when `RIVER_MARKETING_SPECIALTY_PREVIEW=1` is set in the process environment. There is no query parameter, cookie, or request header that turns the preview on. Do not link the preview from a public page.

A later release is verified by a production build of the real routes with `publiclyMarketed` temporarily true in a disposable checkout, then restored before commit. Partial counts are covered by catalogue fixtures passed to `specialtyDirectory()`. Those fixtures are not a second catalogue.

### Analytics and conversion

Specialty visits are the existing Vercel Web Analytics page views, one path per page. Primary calls to action go to `/contact` or `/pricing`. A click is not a submitted enquiry. Successful demo enquiries stay the contact form's own success state. The contact form does not record which specialty page started the enquiry, so specialty-level attribution of a completed demo request is not available from this change. A later commercial launch can add a static hidden field or a first-party path note that never leaves the contact mail, without a new analytics provider and without making `/contact` dynamic. Registration events stay Plan selection and Registration, with plan and interval only, and only for a commercially selectable specialty. No enquiry text, email, patient information, or clinical content is sent. Canonicals and internal links have no tracking parameters. The owner `va-disable` opt-out is unchanged. The contact page stays static and does not read a specialty query.

### Visual assets and launch

The new pages use the existing text pathway panel. They do not reuse the dental or physiotherapy demonstration screenshots. They keep the shared platform Open Graph image. These specialty-specific assets are a pre-launch requirement once Phase 3 has reviewed demonstration templates:

- Oral surgery product preview.
- Podiatry product preview.
- Dermatology product preview.
- Ophthalmology product preview.
- Dedicated Open Graph images for those pages, where a shared image is no longer enough.

Do not add stock photography, a new illustration library, or another dependency for them.

Turning a specialty on in public is `publiclyMarketed: true` on that catalogue entry, then a deployment. Turning it on for registration, operator clinic creation, and staff site selection is a separate `commerciallySelectable: true`. Do not flip either flag in the marketing change. Phase 3 still owns the clinical template library. The approved candidates are not published and are not described as available templates.

## Phase 3 — template catalogue

Phase 3 candidates are draft JSON in `content/clinical-review-pending/`. `content/canonical-templates/` has no JSON and is the directory a production import may sweep. The inventory is [CLINICAL-TEMPLATE-CANDIDATES.md](CLINICAL-TEMPLATE-CANDIDATES.md). They are not approved instructions. Local import can create a DRAFT. Publish and remote import refuse the eight slugs. Deploying the repository does not import them. That template change left both release flags false. Later commercial activations did not lift these holds. The ingrown toenail candidate has no day timeline. The minor eyelid candidate is deferred and incomplete.

Existing section kinds are enough: introduction, immediate care, first day, recovery timeline, what is normal, pain, restrictions, medications, site care, what to avoid, warning signs, contact, and emergency. `HOME_CARE_PLAN` covers repeated home care. No section kind was added. No schema change was made.

The landing pages keep their text pathway panels. Specialty Open Graph images are brand cards only. A phone screenshot of unreviewed clinical text is not a public asset.

Prefer a short first library. Defer a candidate when the instructions depend on the drug, the device, or the individual operation.

The product owner approved this first-library scope for planning. That approval is not approval of patient-facing wording. The candidate wording now lives in the inventory above and remains clinically unreviewed.

- Oral surgery: oral biopsy, and implant surgery.
- Podiatry: ingrown toenail care, and orthotic home care.
- Dermatology: skin biopsy, and skin lesion excision.
- Ophthalmology: cataract surgery, and minor eyelid care.

### Oral surgery

The repository’s Dental sample is Tooth Extraction (`extraction`). Other Dental templates are not in this repository. Do not duplicate that sample into Oral surgery.

Recommended reuse: keep surgical extraction and wisdom-tooth removal as Dental until a clinician confirms the audience is an oral surgery practice rather than a dental practice. If both audiences need the same instructions, reference one canonical template from both categories only after the content says which procedure it covers. Do not fork the body.

| Candidate                      | First library                               | Why                                                                         |
| ------------------------------ | ------------------------------------------- | --------------------------------------------------------------------------- |
| Surgical tooth extraction      | Defer. Overlaps the Dental extraction guide | Reuse the Dental template in context, or leave it Dental                    |
| Wisdom tooth removal           | Defer pending clinical review               | Same overlap. Timeline sections fit                                         |
| Dental implant surgery         | Candidate, after review                     | Timeline plus warning signs fit. Implant system details stay clinic-written |
| Bone grafting                  | Defer                                       | Material and site vary too widely for a generic first template              |
| Oral biopsy                    | Candidate, after review                     | A short wound-care guide fits the current sections                          |
| Minor oral surgical procedures | Defer                                       | Too broad to be one template                                                |

### Podiatry

No current template overlaps.

| Candidate                      | First library                           | Why                                                    |
| ------------------------------ | --------------------------------------- | ------------------------------------------------------ |
| Ingrown toenail procedure      | Candidate, after review                 | Local wound care fits the current sections             |
| Nail surgery                   | Fold into the ingrown-toenail candidate | A second generic nail guide would repeat it            |
| Verruca treatment              | Defer                                   | Method-specific (needling, cryotherapy, agents)        |
| Corn and callus treatment      | Defer                                   | Often ongoing care rather than one procedure           |
| Orthotic adaptation            | Candidate only as home-care guidance    | Use `HOME_CARE_PLAN`. Do not present it as a procedure |
| Minor foot procedure aftercare | Defer                                   | Too broad                                              |

### Dermatology

Cosmetic templates, including the designated superficial chemical peel, are not dermatology instructions. Do not copy them.

| Candidate                    | First library                           | Why                                                  |
| ---------------------------- | --------------------------------------- | ---------------------------------------------------- |
| Skin biopsy                  | Candidate, after review                 | Wound care and warning signs fit                     |
| Skin lesion excision         | Candidate, after review                 | Same structure, distinct from a biopsy               |
| Cryotherapy                  | Defer                                   | Lesion type and aftercare differ                     |
| Minor dermatological surgery | Fold into excision if the review agrees | Avoid a third generic wound guide                    |
| Laser skin treatment         | Defer                                   | Device-specific. Distinct from cosmetic laser claims |
| Dermatological wound care    | Defer as a standalone                   | It is a section inside the procedure guides          |

### Ophthalmology

No current template overlaps. These guides need clinic-specific drops and activity limits. A template can only be a structure the clinic edits.

| Candidate                   | First library           | Why                                                                |
| --------------------------- | ----------------------- | ------------------------------------------------------------------ |
| Cataract surgery            | Candidate, after review | Timeline fits. Drops and restrictions stay editable clinic content |
| Laser eye procedures        | Defer                   | LASIK, PRK, and YAG are different guides                           |
| Intravitreal injections     | Defer                   | Drug and interval are practitioner-specific                        |
| Minor eyelid procedures     | Candidate, after review | Short wound-care guide                                             |
| Other outpatient procedures | Defer                   | Not one audience                                                   |

## What the foundation does not change

Subscription prices, Essential, Practice, and Group entitlements, Stripe products, trials, tax, checkout, account structure, Vercel, Neon, cron, Sentry, Better Stack, authentication, and tenant host routing.

## Phase 4A — commercial launch preparation

This phase does not turn either release flag on and does not publish a clinical candidate.

### Verified acquisition journey

`REGISTRATION_ENABLED` is read at build time. While it is exactly `true`:

- Homepage hero primary is View plans to `/pricing`. The secondary is See how it works. The close is Get started to `/pricing`.
- Specialty hero primary is View plans to `/pricing`. The secondary is an existing product example when that specialty already has one, otherwise See how it works. There is no Request a demo button on this path. The close primary is View plans, with that same product example or in-page explanation as an optional second action.
- Clinics hub primary is Explore plans to `/pricing`. The secondary is Explore clinic types. Practices outside the published set can still use Tell us about your clinic. The close is Explore plans.
- Pricing Essential and Practice say Select plan and link to the staff host `/register?plan=essential|practice&interval=monthly|yearly`. Group stays Talk to us on `/contact`. The pricing page does not add a Request a demo block.
- About close is View plans. The Contact page stays available for a genuine enquiry, including Group.
- Registration creates a verification intent. Opening the email link provisions the clinic. Checkout is a later billing step. The generic HTTP 200 is also returned for the honeypot and for an unexpected throw, so that response is not proof of a created account, a delivered email, a provisioned clinic, an activated trial, or a payment.

While `REGISTRATION_ENABLED` is not exactly `true`, those pages keep the assisted labels: Request a demo or Talk to us, and no `/register` link. The content-model strings still say Request a demo because that is the fallback.

Catalogue trial, from `lib/billing/trial.ts` and Checkout creation:

- 14 days (`CATALOGUE_TRIAL_PERIOD_DAYS`).
- Essential or Practice, monthly or yearly, with no existing Stripe subscription, trial end, or active billing state.
- `payment_method_collection` is `always`. A card or Australian bank debit is required. The public copy says the catalogue price is charged when the trial ends unless the subscription is canceled from Billing.
- Group, complimentary access, and a clinic that already has a Stripe subscription, a stored trial end, or an active billing state do not receive this trial.
- An authorised promotional offer on a trial-eligible clinic keeps the 14-day trial and defers the coupon until after the zero invoice only when `STRIPE_PROMOTION_WITH_TRIAL_ENABLED` is exactly true. Otherwise Checkout stays closed and the clinic is not charged. A clinic that already has a trial end does not get another trial; that Checkout applies the coupon directly. Visitors cannot enter their own promotion codes.

Trial activation is the Stripe subscription reaching `trialing` after Checkout and the webhook, not the success URL. Paid conversion is a later invoice. Those billing transitions are not new analytics events.

### Demonstration phones

All eight specialty heroes use the shared numbered pathway panel. Oral surgery, Podiatry, Dermatology, and Ophthalmology keep the pathway copy from the specialty landing content. They do not render the homepage iPhone frame. The homepage product preview still uses `/marketing/iphone-frame.webp`. No new patient URL, seed row, or production `demodental` change is involved.

### Originating specialty

`originatingSpecialty` is the marketing page the visitor left. It is not the clinic's service categories.

- A View plans click on a publicly marketed specialty writes `{ slug, setAt }` to `sessionStorage` under `river-originating-specialty`. The lifetime is 60 minutes from that click. Reading the value does not move `setAt`.
- A later public specialty CTA replaces it and starts a new 60 minutes. An unreleased or unknown slug is ignored and does not clear a previous valid value.
- A direct visit to pricing or registration does not write a specialty and does not clear a value that is still inside 60 minutes. This is recent CTA attribution, not proof of the previous page.
- Expired, malformed, future-dated, and older plain-string values are discarded.
- The registration form copies a still-valid slug into a hidden field. The server echoes it only when `parseOriginatingSpecialty` matches a `publiclyMarketed` path. All eight public slugs are accepted in this release candidate. A slug whose public flag is temporarily false, and any unknown slug, is discarded. A missing value never blocks registration.
- The value is echoed on the generic registration HTTP 200 and is not written to the intent, the clinic, or Stripe. That 200 clears the stored value. It happens before email verification and long before Checkout, so cancelled Checkout does not still hold this attribution, and Checkout does not receive it.
- A validation HTTP 400 keeps the stored value so the visitor can correct the form.
- Closing the tab drops `sessionStorage`. Restoring a discarded tab does not. A tab opened from the current one can receive a copy of `sessionStorage` in some browsers, so this is not absolute tab isolation. There is no cookie, no persistent identifier, and no query parameter.
- If `sessionStorage` throws or is blocked, the click still navigates, the pricing page still renders, and registration still submits with no specialty.

Analytics stays on Vercel Web Analytics. `localStorage["va-disable"]` set to `"1"` still drops page views. It also skips these optional events, does not write attribution, does not submit the hidden field, and clears a value already stored. Registration and billing still work.

| Event                          | Meaning                                                                                                                                                 | Properties                      |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| Page view                      | Existing. One path per page.                                                                                                                            | None added.                     |
| Specialty interest             | The visitor clicked View plans on a public specialty. Not a registration.                                                                               | `specialty`                     |
| Plan selection                 | Existing pricing choice. Unchanged.                                                                                                                     | `plan`, `interval`              |
| Registration                   | Existing name. The browser received the generic HTTP 200 for Essential or Practice. Not an account, a clinic, a delivered email, a trial, or a payment. | `plan`, `interval`              |
| Registration submission source | That same generic 200 echoed a public specialty. Same limitation as Registration.                                                                       | `specialty`, `plan`, `interval` |

`Registration` keeps its existing name so historical reports stay continuous. `Registration submission source` replaces the unreleased `Registration source` name before that event is merged. There is no second event for the same acknowledgement. No patient, account, clinic, or Stripe identifier is sent.

The deployed Vercel plan's custom-event reporting was not independently confirmed from project entitlement data. The code uses the existing `track()` call. This change does not upgrade Vercel and does not add another analytics provider. If the current plan does not report custom events or custom properties, these events will not appear even though the calls succeed in the browser.

### Future activation metrics

These can be derived later from records that already exist. This change does not add queries, a dashboard, or patient-guide tracking.

- Free-trial registration: a clinic whose Checkout session carried `riverTrialDays` and whose subscription status became `trialing`.
- Activated trial: that same confirmed `trialing` state, not the Checkout success URL.
- First guide created: the earliest practice-guide row for the clinic.
- First guide published: the earliest published revision. This is a proposed activation milestone, not an approved KPI.
- Trial converted to paid: a subscription that left `trialing` for an active paid invoice. A return visit is not that transition.
- Trial cancellation and paid retention: existing subscription status and period end. Retention after a specialty is stored stays protected by the existing category retention rules.

Durable specialty attribution through Checkout and later conversion is not stored. The generic registration response clears `originatingSpecialty` before verification and Checkout. Extending it into Stripe metadata or a database column needs a separate approval. Trial activation and paid conversion stay unmeasured in this change. They can be counted later from the existing entitlement and Stripe subscription records described above, without treating the browser Registration event as a customer.

### Release combinations

The four combinations, from the catalogue flags:

| commerciallySelectable | publiclyMarketed | What a visitor gets                                                                                                                                                             |
| ---------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| false                  | false            | No public route, no sitemap entry, no registration choice. No specialty is in this cell in the committed eight-specialty candidate. A fixture can still put one here.           |
| true                   | false            | Onboarding can store the specialty. The public page stays 404. Use this only when the empty library and the registration form are acceptable without a public page.             |
| false                  | true             | The page is public, but a new clinic cannot select the specialty. A marketing visitor can be offered a plan and then be unable to classify the clinic. Avoid this for a launch. |
| true                   | true             | Public page and new selection. Still does not publish clinical templates.                                                                                                       |

Recommended sequence for one specialty, after clinical review and product-owner approval, as a later change: confirm the empty-library copy, set `commerciallySelectable`, deploy and QA registration, then set `publiclyMarketed` and QA the public route, sitemap, and `llms.txt`. Do not flip both in an unreviewed commit. Turning `commerciallySelectable` off later does not remove a specialty already stored on a site. `countAppendedSpecialtyUsage()` is the read-only count before any rollback to a build that predates the enum.

### Empty library

A new specialty can be platform-supported with no published canonical template. Owner setup names that specialty and says to create a custom guide. A specialty that is not on the practitioner-authored list still uses "No published template is available for this practice. Create a custom guide. Your practice writes that content." Held candidates stay out of clinic template discovery. Oral surgery, Podiatry, Dermatology, and Ophthalmology use the practitioner-authored disclosure and do not name a date. The shared list is `PRACTITIONER_AUTHORED_SPECIALTIES`. Revisit that list when an approved canonical template becomes available, and remove the specialty before the product describes that library as ready-made. Commercial selection does not add a specialty to that list. That empty catalogue leaves the editable-template allowance unused. It does not block custom guides. The runbooks are [ORAL-SURGERY-RELEASE.md](../launch/ORAL-SURGERY-RELEASE.md), [DERMATOLOGY-RELEASE.md](../launch/DERMATOLOGY-RELEASE.md), [PODIATRY-RELEASE.md](../launch/PODIATRY-RELEASE.md), and [OPHTHALMOLOGY-RELEASE.md](../launch/OPHTHALMOLOGY-RELEASE.md).

## Phase 4B.1 — Oral surgery commercial activation

Oral surgery is commercially selectable and publicly marketed. At the time of that activation, Podiatry, Dermatology, and Ophthalmology stayed off. All eight clinical holds stay. No schema, price, trial, entitlement, or Stripe change.

Essential can publish up to 2 original custom guides with an empty Oral surgery library. Practice can publish up to 30. The matching editable-template places stay unused until a canonical template is published. That is a commercial limitation, not a reason to change the allowances.

Both flags are true in the same commit. Marketing the page while it is not selectable remains the combination to avoid. Technical readiness, the product owner's merge of this activation, and clinical approval stay separate. The runbook records the checks, the deployment that has not happened yet, and the rollback.

## Phase 4B.2 — Dermatology commercial activation

Dermatology is commercially selectable and publicly marketed. At that activation, Podiatry and Ophthalmology stayed off. All eight clinical holds stay, including `punch-biopsy-skin-lesion` and `skin-lesion-excision`. No schema, price, trial, entitlement, or Stripe change.

Dermatology uses the same practitioner-authored disclosure shape as Oral surgery. The sentences are specialty-specific. A clinic that selects both sees both. A clinic that selects neither sees neither. A published template for another selected specialty stays listed. The Getting started group and the create-guide form name the Dermatology gap on its own.

Essential can publish up to 2 original custom guides with an empty Dermatology library. Practice can publish up to 30. The matching editable-template places stay unused until a canonical template is published. That is a commercial limitation, not a reason to change the allowances.

Both flags are true in the same commit. The runbook is [DERMATOLOGY-RELEASE.md](../launch/DERMATOLOGY-RELEASE.md). Production deployment has not happened from this candidate.

## Phase 4B.3 — Podiatry commercial activation

Podiatry is commercially selectable and publicly marketed. At that activation, Ophthalmology stayed off. All eight clinical holds stay, including `ingrown-toenail-procedure` and `orthotic-home-care`. No schema, price, trial, entitlement, or Stripe change.

Podiatry uses the same practitioner-authored disclosure shape as Oral surgery and Dermatology. The sentences are specialty-specific. A clinic that selects more than one of those three sees each selected disclosure. A clinic that selects none of them sees none. A published template for another selected specialty stays listed. The Getting started group and the create-guide form name the Podiatry gap on its own.

Essential can publish up to 2 original custom guides with an empty Podiatry library. Practice can publish up to 30. The matching editable-template places stay unused until a canonical template is published. That is a commercial limitation, not a reason to change the allowances.

Both flags are true in the same commit. At that activation the public specialty groups were Dental and Oral surgery; Physiotherapy, Chiropractic, and Podiatry; and Cosmetic & Aesthetic and Dermatology. The runbook is [PODIATRY-RELEASE.md](../launch/PODIATRY-RELEASE.md). The product owner later confirmed that this activation was merged, deployed, and verified in production.

## Phase 4B.4 — Ophthalmology commercial activation

Ophthalmology is commercially selectable and publicly marketed in this release candidate. Dental, Oral surgery, Physiotherapy, Chiropractic, Podiatry, Cosmetic & Aesthetic, and Dermatology stay on. All eight clinical holds stay, including `cataract-surgery-recovery` and `minor-eyelid-procedure`. `cataract-surgery-recovery` remains pending independent clinical review. `minor-eyelid-procedure` remains deferred and incomplete. No schema, price, trial, entitlement, or Stripe change.

This is practitioner-authored publishing, not a clinically approved template library. Ophthalmology uses the same disclosure shape as Oral surgery, Podiatry, and Dermatology. The sentences are specialty-specific. A clinic that selects more than one of those four sees each selected disclosure. A clinic that selects none of them sees none. A published template for another selected specialty stays listed, and the page does not describe the whole library as empty. The Getting started group and the create-guide form name the Ophthalmology gap on its own. The disclosure names no date.

Essential can publish up to 2 original custom guides with an empty Ophthalmology library. Practice can publish up to 30. The matching editable-template places stay unused until a canonical template is published. That is a commercial limitation, not a reason to change the allowances.

Both flags are true in the same commit. The public specialty groups are Dental and Oral surgery; Physiotherapy, Chiropractic, and Podiatry; and Cosmetic & Aesthetic, Dermatology, and Ophthalmology. The independent release flags stay. They are the rollback and the control for a later specialty. The runbook is [OPHTHALMOLOGY-RELEASE.md](../launch/OPHTHALMOLOGY-RELEASE.md). Production deployment has not happened from this candidate. Stripe test-mode Checkout was not available on the development VM because `STRIPE_SECRET_KEY` was unset. Catalogue trial eligibility and a simulated `TRIALING` entitlement are not a Stripe trial.

The planned Australian commercial expansion is complete in this candidate: eight platform specialties, eight commercially selectable and publicly marketed specialties, four practitioner-authored launches, and eight clinical candidates still on hold. Closing that engineering phase waits on the owner's production deployment. This note does not start another specialty roadmap. Temporary expansion fixtures, the non-production `/specialty-preview` route, and the two release flags stay, because a later specialty or a rollback still needs them.
