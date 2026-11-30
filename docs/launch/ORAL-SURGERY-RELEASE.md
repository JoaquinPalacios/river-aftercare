# Oral surgery commercial release runbook

Phase 4B.1 commercial activation. This note is the flags-on release candidate. It does not record a production deployment, and it does not approve a clinical template.

Three decisions stay separate:

| Decision                 | What it means                                                                                                                              | Status                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Technical readiness      | The platform can register an Oral surgery clinic and let that clinic publish its own instructions.                                         | This draft pull request. Both Oral surgery flags are true in the committed catalogue. |
| Commercial authorisation | The product owner merges and deploys this candidate, accepting a launch without a reviewed canonical template.                             | Not given until that merge. Technical readiness is not this authorisation.            |
| Clinical approval        | A named reviewer accepts a specific candidate version, and a later engineering change removes that slug from `CLINICAL_REVIEW_HOLD_SLUGS`. | Not given. Commercial activation is not clinical approval.                            |

Catalogue: `lib/aftercare/service-category.ts`. Holds: `lib/canonical-templates/clinical-review-hold.ts`. Decision record: [ADR 0030](../adr/0030-practice-specialty-expansion-foundation.md).

## Starting main, the flags-on commit, and the deployed SHA

These are three different commits. Do not treat them as the same deployment.

| Commit                        | SHA                                                                                            | Flags                                                         | What it does                                                                                                                                                   |
| ----------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Starting `main`               | `d1386c8bef852c3c098f5bfa3ebc5e6c078ef41e`                                                     | Both Oral surgery flags `false`                               | Squash of PR #235. The tree matches PR head `8148c11530a278faa9862816e4cb6be3a7bbbbf4`. Production still serves this flags-off build until a later deployment. |
| Flags-on activation           | Recorded after the commit that sets the two flags. See the release-note commit on this branch. | Both Oral surgery flags `true`                                | This draft pull request. `/oral-surgery` is public. Registration, operator clinic creation, and staff site classification can store Oral surgery.              |
| Draft activation pull request | Branch `release/oral-surgery-commercial-activation`                                            | The flags-on tree                                             | Draft. The product owner reviews and merges it. This change does not merge or deploy itself.                                                                   |
| Deployed release SHA          | Not deployed                                                                                   | The Production deployment of the flags-on commit, after merge | Record the SHA Vercel Production actually serves. Do not fill this row until that deployment exists.                                                           |

Production verification in section 5 applies only after that deployment. The public canonical for that deployment is `https://riveraftercare.com.au/oral-surgery` when the site origin is `https://riveraftercare.com.au`. This repository change does not request indexing.

## 1. Product-owner approval

The product owner asked for this flags-on candidate after production QA of PR #235. Merging and deploying it is the remaining commercial authorisation. Do not treat this draft as deployed.

Podiatry, Dermatology, and Ophthalmology stay `commerciallySelectable: false` and `publiclyMarketed: false`.

## 2. Launch without an approved canonical template

Oral surgery has no published canonical template. The held candidates `oral-soft-tissue-biopsy` and `dental-implant-surgery` are not approved and are not shown to clinics.

The approved positioning is “Your expertise. Your aftercare instructions.”

An Essential clinic can create and publish up to 2 original custom guides. A Practice clinic can create and publish up to 30. The editable-template allowance (2 on Essential, 30 on Practice) cannot be used until a canonical template is published for Oral surgery. That unused allowance is a commercial limitation. It does not block the practitioner-authored workflow, and this candidate does not change the allowances.

This activation launches as practitioner-authored publishing. It does not claim a reviewed template library and it does not name a template release date.

## 3. Required flag changes

In `SERVICE_CATEGORY_CATALOGUE`, Oral surgery only:

```ts
commerciallySelectable: true,
publiclyMarketed: true,
```

Both flags are true together in this committed candidate. Leave the other three new specialties false. Do not remove a slug from `CLINICAL_REVIEW_HOLD_SLUGS` in the same change.

The original four stay true: Dental, Physiotherapy, Chiropractic, and Cosmetic & Aesthetic.

## 4. Required deployments

`REGISTRATION_ENABLED` must already be exactly `true` in the deployment that should offer self-service plans. This runbook does not change that flag.

This candidate is one deployment that sets both Oral surgery flags together.

| Order                   | commerciallySelectable | publiclyMarketed | Use                                                                                  |
| ----------------------- | ---------------------- | ---------------- | ------------------------------------------------------------------------------------ |
| Production before merge | false                  | false            | Unpublished. This is the build production serves until the flags-on deployment.      |
| Avoid                   | false                  | true             | The page is public and registration cannot store Oral surgery.                       |
| Quiet enablement        | true                   | false            | Registration can store the specialty. `/oral-surgery` stays 404. Not this candidate. |
| This candidate          | true                   | true             | Public page and new selection. Still does not publish a template.                    |

Marketing pages are static. The flags are read at build time. Changing them requires a new Production build. There is no runtime switch and no preview query on a production build.

## 5. Production verification

After the authorised deployment, and not before:

- `GET /oral-surgery` returns HTTP 200, with the existing H1, title, description, canonical `https://riveraftercare.com.au/oral-surgery`, and `/marketing/og/oral-surgery.png`.
- The page stays statically rendered.
- The non-clinical phone preview, the demonstration disclosure, and the template-availability disclosure are visible.
- View plans opens pricing. See how it works opens the workflow on the same page.
- Desktop Clinics, mobile Clinics, the homepage specialty section, the Clinics hub, the footer, and internal specialty links show five specialties. Podiatry, Dermatology, and Ophthalmology stay absent.
- `/podiatry`, `/dermatology`, and `/ophthalmology` return HTTP 404 and stay out of navigation, the sitemap, and `llms.txt`.
- `/specialty-preview` returns HTTP 404, including when `RIVER_MARKETING_SPECIALTY_PREVIEW=1` is present on a production-mode process.
- The sitemap includes `/oral-surgery` only when the resolved indexing override still allows it. An operator Allow indexing value cannot publish a page whose `publiclyMarketed` flag is false. An operator noindex value can keep this already public page out of the sitemap. Code default is `index: true`.
- The footer clinics list stays one column at five. Three navigation columns start only at six visible specialties with every group populated.
- Dental, Physiotherapy, Chiropractic, and Cosmetic & Aesthetic pages and their existing guides are unchanged.
- The landing page, the registration summary when Oral surgery is selected, and billing setup before Checkout say that ready-made oral surgery templates are not currently available. The copy does not name a release date.

Do not request indexing as part of the deployment itself. Section 9 is a later, separate step.

## 6. Self-service registration checks

With `REGISTRATION_ENABLED=true`:

- Essential monthly, Essential annual, Practice monthly, and Practice annual.
- Oral surgery is offered and stored on the new clinic site.
- The generic HTTP 200 is only the submission acknowledgement.
- The verification link provisions one clinic, one owner, and the selected plan and interval.
- `originatingSpecialty` is the marketing CTA, stored in `sessionStorage` for 60 minutes. It is not the clinic specialty and it is not written to the clinic, the intent, or Stripe.

Group stays Talk to us. Registration response shape and anti-abuse behaviour stay as they are.

## 7. Trial and billing checks

Unchanged catalogue rules:

- 14 days for a new Essential or Practice clinic with no Stripe subscription, no stored trial end, and no active billing state.
- Checkout collects a payment method (`payment_method_collection: "always"`). A card or Australian bank debit is required.
- Trial activation is the subscription reaching `trialing` with that payment method, then the entitlement becoming `ACTIVE` / `TRIALING`. The success URL is not activation.
- A trialing subscription without payment-method evidence stays pending.
- Cancelling at period end keeps access until the trial end and does not charge.
- A stored `trialEndsAt` blocks a second trial.
- No price, coupon, or entitlement change belongs in this launch.
- `STRIPE_PROMOTION_WITH_TRIAL_ENABLED` is unchanged.

Do not create a production subscription to prove the path. Use Stripe test mode only under the existing billing runbook if a Checkout check is required. A machine without `STRIPE_SECRET_KEY` cannot open Checkout. Subscription-state tests in Vitest are not a completed Checkout, and they do not activate a trial.

The activation verification on this branch did not open Stripe test-mode Checkout. `STRIPE_SECRET_KEY` was unset, and no live key was introduced. Billing regression coverage stays. The product owner decides whether to accept that remaining check before merging.

## 8. Existing template safeguards

All eight slugs stay in `CLINICAL_REVIEW_HOLD_SLUGS`:

- `oral-soft-tissue-biopsy`
- `dental-implant-surgery`
- `ingrown-toenail-procedure`
- `orthotic-home-care`
- `punch-biopsy-skin-lesion`
- `skin-lesion-excision`
- `cataract-surgery-recovery`
- `minor-eyelid-procedure`

Publish and remote import stay refused. Held slug rename stays refused. Held drafts stay out of clinic template discovery. Candidate files stay in `content/clinical-review-pending/`. `content/canonical-templates/` stays empty of JSON. Do not import, publish, approve, rename, or recreate `oral-soft-tissue-biopsy` or `dental-implant-surgery` as part of this launch. Do not copy either body onto a new slug.

Clinics with no published template see that absence and a custom-guide action. The copy does not say the template is on the way.

## 9. Google Search Console indexing

After the public deployment is verified, the owner may inspect `https://riveraftercare.com.au/oral-surgery` in Search Console. Do not use Request indexing until the owner asks for that step on the deployed URL. This repository change does not request indexing.

Suggested order, only after section 5 passes on the deployed URL:

1. Open the URL property for `https://riveraftercare.com.au`.
2. Inspect `https://riveraftercare.com.au/oral-surgery`.
3. Confirm the live page is HTTP 200, indexable, and still discloses that ready-made templates are unavailable.
4. Confirm `/sitemap.xml` lists that URL.
5. Request indexing only if the owner asks for that step.

The code default is `index: true`. An operator SEO row can still set noindex, and that override wins for an already public page. This candidate did not read production Neon, so a production noindex row, if one exists, was not observed here.

## 10. Post-launch monitoring

Existing Vercel Web Analytics only:

- Page view on `/oral-surgery`.
- Specialty interest when View plans is clicked.
- Plan selection.
- Registration, meaning the generic HTTP 200 only.
- Registration submission source when that 200 echoes `oral-surgery`.

`localStorage["va-disable"]="1"` skips those optional events. Blocked `sessionStorage` still allows registration with no specialty. The 60-minute attribution expires and is cleared by the generic 200, before Checkout. Trial activation and paid conversion are not analytics events. No patient, clinical, or account data is sent.

The Registration event remains a generic submission acknowledgement, not a confirmed customer or an activated trial. Originating specialty and the clinic's stored specialty stay separate.

The current Vercel plan's custom-event reporting was not confirmed from entitlement data. If custom events are absent, page views still record the path.

No new analytics event, persistence, Stripe metadata, or tracking provider belongs in this launch.

## 11. Rollback

Rollback does not delete data. Production deployment has not happened from this candidate. If the flags-on build is later deployed and must be reversed:

1. Set `publiclyMarketed` back to false and deploy. `/oral-surgery` returns 404 and leaves navigation, the sitemap, and `llms.txt`. Stored clinics are unchanged. Public marketing can be disabled on its own.
2. Set `commerciallySelectable` back to false and deploy. New registration, operator clinic creation, and new staff sites reject Oral surgery. A site that already stores `ORAL_SURGERY` keeps it. The settings form shows it as retained and does not submit it. Published guides stay published. Subscriptions stay as they are.
3. Do not delete `ClinicSiteServiceCategory`, practice-guide, or registration-intent rows to undo the specialty. Provisioning checks the selectable gate again. An unused verification intent that already stores `ORAL_SURGERY` does not create a clinic while the flag is off, and that intent stays unconsumed. Turning the flag back on lets the same link finish. A clinic that has already been provisioned keeps the specialty.
4. Do not deploy a build from before migration `20261129120000_add_practice_specialty_categories` once any row stores `ORAL_SURGERY`, `PODIATRY`, `DERMATOLOGY`, or `OPHTHALMOLOGY`. The older Prisma client cannot read those values.
5. `countAppendedSpecialtyUsage()` in `lib/aftercare/specialty-release-usage.ts` is the read-only count. Run it only against a database you are allowed to read. It does not connect to production from this candidate.

There is no schema change in this candidate and no production data mutation.
