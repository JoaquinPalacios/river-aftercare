# Ophthalmology commercial release runbook

Phase 4B.4 commercial activation. This note is the flags-on release candidate. It does not record a production deployment, and it does not approve a clinical template.

Three decisions stay separate:

| Decision                 | What it means                                                                                                                              | Status                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Technical readiness      | The platform can register an Ophthalmology clinic and let that clinic publish its own instructions.                                        | This draft pull request. Both Ophthalmology flags are true in the committed catalogue. |
| Commercial authorisation | The product owner merges and deploys this candidate, accepting a launch without a reviewed canonical template.                             | Not given until that merge. Technical readiness is not this authorisation.             |
| Clinical approval        | A named reviewer accepts a specific candidate version, and a later engineering change removes that slug from `CLINICAL_REVIEW_HOLD_SLUGS`. | Not given. Commercial activation is not clinical approval.                             |

Catalogue: `lib/aftercare/service-category.ts`. Holds: `lib/canonical-templates/clinical-review-hold.ts`. Decision record: [ADR 0030](../adr/0030-practice-specialty-expansion-foundation.md). Podiatry used the same shape: [PODIATRY-RELEASE.md](PODIATRY-RELEASE.md).

## Starting main, the flags-on commit, and the deployed SHA

These are three different commits. Do not treat them as the same deployment.

| Commit                        | SHA                                                  | Flags                                                         | What it does                                                                                                                                                   |
| ----------------------------- | ---------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Starting `main`               | `025e69125fa7ed22c5ad28a38f7b8ad8cf6c4970`           | Ophthalmology flags `false`                                   | Squash of PR #239, “Enable Podiatry commercial selection and public marketing.” Production serves this flags-off Ophthalmology build until a later deployment. |
| PR #239 implementation        | `40c960aee19ba774abf6d294ad2f256a07752a4a`           | Ophthalmology flags `false`                                   | The Podiatry pull-request head. Squash merge makes it tree-identical to starting `main`. It is not a git ancestor of that squash commit.                       |
| Flags-on activation           | `FLAGS_ON_COMMIT`                                    | Both Ophthalmology flags `true`                               | This draft pull request. `/ophthalmology` is public. Registration, operator clinic creation, and staff site classification can store Ophthalmology.            |
| Draft activation pull request | Branch `release/ophthalmology-commercial-activation` | The flags-on tree                                             | Draft. The product owner reviews and merges it. This change does not merge or deploy itself.                                                                   |
| Deployed release SHA          | Not deployed                                         | The Production deployment of the flags-on commit, after merge | Record the SHA Vercel Production actually serves. Do not fill this row until that deployment exists.                                                           |

Production verification in section 5 applies only after that deployment. The public canonical for that deployment is `https://riveraftercare.com.au/ophthalmology` when the site origin is `https://riveraftercare.com.au`. This repository change does not request indexing.

## 1. Product-owner approval

The product owner asked for this flags-on candidate after confirming that PR #239 was merged, deployed, and verified in production. Merging and deploying it is the remaining commercial authorisation. Do not treat this draft as deployed.

Dental, Oral surgery, Physiotherapy, Chiropractic, Podiatry, Cosmetic & Aesthetic, and Dermatology stay on.

## 2. Launch without an approved canonical template

Ophthalmology has no published canonical template. The held candidates `cataract-surgery-recovery` and `minor-eyelid-procedure` are not approved and are not shown to clinics. `cataract-surgery-recovery` remains pending independent clinical review. `minor-eyelid-procedure` remains deferred and incomplete.

The positioning is: “Your expertise. Your aftercare instructions.”

The disclosure is: “Ready-made ophthalmology templates are not currently available. Create and publish digital aftercare guides using your practice's own approved instructions. River Aftercare provides the publishing, branding and sharing tools.”

It appears on the Ophthalmology landing page, the Ophthalmology FAQ, registration when Ophthalmology is selected, billing setup before Checkout, and the Getting started and empty-template states for an Ophthalmology gap. A clinic that did not select Ophthalmology does not see it. A clinic that also has a specialty with a published template still sees that template. The page does not say the whole library is empty, and it does not name a template release date.

Oral surgery, Podiatry, and Dermatology keep their own wording. The shared list is `PRACTITIONER_AUTHORED_SPECIALTIES` in `lib/marketing/specialty-template-availability.ts`. That list is explicit. Revisit it when an approved canonical template becomes available, and remove the specialty before the product describes that library as ready-made. Commercial selection does not imply a template library, and it does not imply the absence of one.

An Essential clinic can create and publish up to 2 original custom guides. A Practice clinic can create and publish up to 30. The editable-template allowance (2 on Essential, 30 on Practice) and the combined limits (4 and 40) are unchanged. The unused Ophthalmology template allowance is a commercial limitation. It does not block the practitioner-authored workflow.

## 3. Required flag changes

In `SERVICE_CATEGORY_CATALOGUE`, Ophthalmology only:

```ts
commerciallySelectable: true,
publiclyMarketed: true,
```

Both flags are true together in this committed candidate. Do not remove a slug from `CLINICAL_REVIEW_HOLD_SLUGS` in the same change. Do not remove the independent flags because all eight specialties are now enabled. They remain the rollback and the control for a later specialty.

The seven already released specialties stay true: Dental, Oral surgery, Physiotherapy, Chiropractic, Podiatry, Cosmetic & Aesthetic, and Dermatology.

## 4. Required deployments

`REGISTRATION_ENABLED` must already be exactly `true` in the deployment that should offer self-service plans. This runbook does not change that flag.

This candidate is one deployment that sets both Ophthalmology flags together.

| Order                   | commerciallySelectable | publiclyMarketed | Use                                                                                   |
| ----------------------- | ---------------------- | ---------------- | ------------------------------------------------------------------------------------- |
| Production before merge | false                  | false            | Unpublished. This is the build production serves until the flags-on deployment.       |
| Avoid                   | false                  | true             | The page is public and registration cannot store Ophthalmology.                       |
| Quiet enablement        | true                   | false            | Registration can store the specialty. `/ophthalmology` stays 404. Not this candidate. |
| This candidate          | true                   | true             | Public page and new selection. Still does not publish a template.                     |

Marketing pages are static. The flags are read at build time. Changing them requires a new Production build. There is no runtime switch and no preview query on a production build.

## 5. Production verification

After the authorised deployment, and not before:

- `GET /ophthalmology` returns HTTP 200, with the existing H1, title, description, canonical `https://riveraftercare.com.au/ophthalmology`, and `/marketing/og/ophthalmology.png`.
- The page stays statically rendered.
- The numbered pathway panel and the template-availability disclosure are visible. The specialty hero uses the same pathway architecture as the other specialty pages. The homepage iPhone preview stays on the homepage.
- View plans opens pricing. See how it works opens the workflow on the same page.
- Desktop Clinics, mobile Clinics, the homepage specialty section, the Clinics hub, the footer, and the About specialty list show eight specialties in three groups: Dental and Oral surgery; Physiotherapy, Chiropractic, and Podiatry; Cosmetic & Aesthetic, Dermatology, and Ophthalmology.
- On a short viewport the mobile menu clinic list scrolls inside the capped panel. Get started, Sign in, and Theme stay below that list, so they do not cover Pricing or Contact.
- `/specialty-preview` returns HTTP 404, including when `RIVER_MARKETING_SPECIALTY_PREVIEW=1` is present on a production-mode process.
- The sitemap includes `/ophthalmology` only when the resolved indexing override still allows it. An operator Allow indexing value cannot publish a page whose `publiclyMarketed` flag is false. An operator noindex value can keep this already public page out of the sitemap. Code default is `index: true`. Sitemap `lastModified` for this route is `2026-12-01`.
- `robots.txt` allows `/ophthalmology`. Private application paths stay disallowed.
- Dental, Oral surgery, Physiotherapy, Chiropractic, Podiatry, Cosmetic & Aesthetic, and Dermatology pages and their existing guides are unchanged.
- The landing page, the registration summary when Ophthalmology is selected, and billing setup before Checkout say that ready-made ophthalmology templates are not currently available. The copy does not name a release date.

Do not request indexing as part of the deployment itself. Section 9 is a later, separate step.

### Vercel Git integration

During PR #238, GitHub squash-merged the Dermatology release into `main` at `b0eb6cd11d56812817412d3ea70a0296eb238dd2`, and Vercel did not automatically create a production deployment for that SHA. The merged SHA was deployed manually, and production QA passed. This note does not treat that recovery as a permanent fix, and this pull request does not change Git integration settings.

For this Ophthalmology release, production verification must confirm all of the following before any indexing or customer announcement:

1. GitHub remote `main` contains the reviewed merge.
2. Vercel created a production deployment for that exact merged `main` SHA.
3. That production deployment is Ready.
4. `https://riveraftercare.com.au` serves that deployment.

If the Git-triggered deployment is missing again, report the incident before changing any settings. The safe recovery is to create a production deployment from the exact merged `main` commit. Do not promote a pull-request preview, create an empty commit, force-push, or change the Git integration as part of this activation.

## 6. Self-service registration checks

With `REGISTRATION_ENABLED=true`:

- Essential monthly, Essential annual, Practice monthly, and Practice annual.
- Ophthalmology is offered and stored on the new clinic site.
- The generic HTTP 200 is only the submission acknowledgement.
- The verification link provisions one clinic, one owner, and the selected plan and interval.
- `originatingSpecialty` may be `ophthalmology` when the visitor came from the public page. It is stored in `sessionStorage` for 60 minutes. It is not the clinic specialty and it is not written to the clinic, the intent, or Stripe.

Group stays Talk to us. Registration response shape and anti-abuse behaviour stay as they are.

## 7. Trial and billing checks

Unchanged catalogue rules:

- Essential A$49 monthly and A$490 annually. Practice A$119 monthly and A$1,190 annually.
- 14 days for a new Essential or Practice clinic with no Stripe subscription, no stored trial end, and no active billing state.
- Checkout collects a payment method (`payment_method_collection: "always"`). A card or Australian bank debit is required.
- Trial activation is the subscription reaching `trialing` with that payment method, then the entitlement becoming `ACTIVE` / `TRIALING`. The success URL is not activation.
- A trialing subscription without payment-method evidence stays pending.
- Cancelling at period end keeps access until the trial end and does not charge.
- A stored `trialEndsAt` blocks a second trial.
- No price, coupon, or entitlement change belongs in this launch.
- `STRIPE_PROMOTION_WITH_TRIAL_ENABLED` is unchanged.

Do not create a production subscription to prove the path. Use Stripe test mode only under the existing billing runbook if a Checkout check is required. A machine without `STRIPE_SECRET_KEY` cannot open Checkout. Subscription-state tests in Vitest are not a completed Checkout, and they do not activate a trial.

The activation verification on this branch did not open Stripe test-mode Checkout when `STRIPE_SECRET_KEY` was unset, and no live key was introduced. Billing regression coverage stays. The product owner decides whether to accept that remaining check before merging.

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

Publish and remote import stay refused. Held slug rename stays refused. Held drafts stay out of clinic template discovery. Candidate files stay in `content/clinical-review-pending/`. `content/canonical-templates/` stays empty of JSON. Do not import, publish, approve, rename, or recreate `cataract-surgery-recovery` or `minor-eyelid-procedure` as part of this launch. Do not copy either body onto a new slug. Do not invent postoperative clinical instructions.

Clinics with no published template for a practitioner-authored specialty see that absence and a custom-guide action. The copy does not say the template is on the way.

## 9. Google Search Console indexing

After the public deployment is verified, the owner may inspect `https://riveraftercare.com.au/ophthalmology` in Search Console. Do not use Request indexing until the owner asks for that step on the deployed URL. This repository change does not request indexing.

Suggested order, only after section 5 passes on the deployed URL:

1. Open the URL property for `https://riveraftercare.com.au`.
2. Inspect `https://riveraftercare.com.au/ophthalmology`.
3. Confirm the live page is HTTP 200, indexable, and still discloses that ready-made templates are unavailable.
4. Confirm `/sitemap.xml` lists that URL.
5. Request indexing only if the owner asks for that step.

The code default is `index: true`. An operator SEO row can still set noindex, and that override wins for an already public page. This candidate did not read production Neon, so a production noindex row, if one exists, was not observed here.

## 10. Post-launch monitoring

Existing Vercel Web Analytics only:

- Page view on `/ophthalmology`.
- Specialty interest when View plans is clicked.
- Plan selection.
- Registration, meaning the generic HTTP 200 only.
- Registration submission source when that 200 echoes `ophthalmology`.

`localStorage["va-disable"]="1"` skips those optional events. Blocked `sessionStorage` still allows registration with no specialty. The 60-minute attribution expires and is cleared by the generic 200, before Checkout. Trial activation and paid conversion are not analytics events. No patient, clinical, or account data is sent.

The Registration event remains a generic submission acknowledgement, not a confirmed customer or an activated trial. Originating specialty and the clinic's stored specialty stay separate.

The current Vercel plan's custom-event reporting was not confirmed from entitlement data. If custom events are absent, page views still record the path.

No new analytics event, persistence, Stripe metadata, or tracking provider belongs in this launch.

## 11. Rollback

Rollback does not delete data. Production deployment has not happened from this candidate. If the flags-on build is later deployed and must be reversed:

1. Set `publiclyMarketed` back to false and deploy. `/ophthalmology` returns 404 and leaves navigation, the sitemap, and `llms.txt`. Stored clinics are unchanged. Public marketing can be disabled on its own.
2. Set `commerciallySelectable` back to false and deploy. New registration, operator clinic creation, and new staff sites reject Ophthalmology. A site that already stores `OPHTHALMOLOGY` keeps it. The settings form shows it as retained and does not submit it. Published guides stay published. Subscriptions stay as they are.
3. Do not delete `ClinicSiteServiceCategory`, practice-guide, or registration-intent rows to undo the specialty. Provisioning checks the selectable gate again. An unused verification intent that already stores `OPHTHALMOLOGY` does not create a clinic while the flag is off, and that intent stays unconsumed. Turning the flag back on lets the same link finish. A clinic that has already been provisioned keeps the specialty.
4. Do not deploy a build from before migration `20261129120000_add_practice_specialty_categories` once any row stores `ORAL_SURGERY`, `PODIATRY`, `DERMATOLOGY`, or `OPHTHALMOLOGY`. The older Prisma client cannot read those values.
5. `countAppendedSpecialtyUsage()` in `lib/aftercare/specialty-release-usage.ts` is the read-only count. Run it only against a database you are allowed to read. It does not connect to production from this candidate.

There is no schema change in this candidate and no production data mutation.
