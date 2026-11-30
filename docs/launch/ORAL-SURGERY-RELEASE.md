# Oral surgery commercial release runbook

Phase 4B release candidate. This note does not authorise a launch, a deployment, or publication of clinical content.

Three decisions stay separate:

| Decision                 | What it means                                                                                                                              | Status in this candidate                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| Technical readiness      | The platform can register an Oral surgery clinic and let that clinic publish its own instructions.                                         | Ready for the product owner to review. Production flags stay off. |
| Commercial authorisation | The product owner accepts a launch without a reviewed canonical template.                                                                  | Not given. Technical readiness is not this authorisation.         |
| Clinical approval        | A named reviewer accepts a specific candidate version, and a later engineering change removes that slug from `CLINICAL_REVIEW_HOLD_SLUGS`. | Not given. Commercial activation is not clinical approval.        |

Catalogue: `lib/aftercare/service-category.ts`. Holds: `lib/canonical-templates/clinical-review-hold.ts`. Decision record: [ADR 0030](../adr/0030-practice-specialty-expansion-foundation.md).

## Current pull request, a later flags-on commit, and the deployed SHA

These are three different commits. Do not treat them as the same deployment.

| Commit                            | Flags                                                                               | What deploying it does                                                                                                                                   |
| --------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| This pull request                 | Both Oral surgery flags stay `false`                                                | Does not activate Oral surgery. `/oral-surgery` stays 404. Registration does not offer the specialty. Podiatry, Dermatology, and Ophthalmology stay off. |
| Future authorised flags-on commit | Both Oral surgery flags `true`, made only after the product owner accepts section 2 | The launch deployment. It is a new commit on top of this candidate, not this pull request's SHA.                                                         |
| Deployed release SHA              | The Production deployment of that later flags-on commit                             | Record the SHA Vercel Production actually serves. It is not the SHA of this flags-off pull request.                                                      |

Production verification in section 5 applies only to the flags-on deployment. The public canonical for that deployment is `https://riveraftercare.com.au/oral-surgery` when the site origin is `https://riveraftercare.com.au`. This repository change does not request indexing.

Isolated checks with both flags temporarily on are not the committed configuration. Restore both flags to `false` before the pull request is updated.

## 1. Product-owner approval

Do not change either Oral surgery flag until the product owner has accepted this runbook and the launch model in section 2.

Podiatry, Dermatology, and Ophthalmology stay `commerciallySelectable: false` and `publiclyMarketed: false`.

## 2. Launch with or without an approved canonical template

Oral surgery has no published canonical template. The held candidates `oral-soft-tissue-biopsy` and `dental-implant-surgery` are not approved and are not shown to clinics.

An Essential clinic can create and publish up to 2 original custom guides. A Practice clinic can create and publish up to 30. The editable-template allowance (2 on Essential, 30 on Practice) cannot be used until a canonical template is published for Oral surgery. That unused allowance is a commercial limitation. It does not block the practitioner-authored workflow, and this candidate does not change the allowances.

The product owner chooses one of these:

- Launch now as practitioner-authored publishing, with no claim of a reviewed template library.
- Wait until at least one held candidate has clinical approval and is published, then launch.

## 3. Required flag changes

In `SERVICE_CATEGORY_CATALOGUE`, Oral surgery only:

```ts
commerciallySelectable: true,
publiclyMarketed: true,
```

Leave the other three new specialties false. Do not remove a slug from `CLINICAL_REVIEW_HOLD_SLUGS` in the same change.

## 4. Required deployments

`REGISTRATION_ENABLED` must already be exactly `true` in the deployment that should offer self-service plans. This runbook does not change that flag.

Recommended production shape: one deployment that sets both Oral surgery flags together, after the isolated checks below have passed on that commit.

| Order              | commerciallySelectable | publiclyMarketed | Use                                                                                                                                 |
| ------------------ | ---------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Current production | false                  | false            | Unpublished.                                                                                                                        |
| Avoid              | false                  | true             | The page is public and registration cannot store Oral surgery.                                                                      |
| Quiet enablement   | true                   | false            | Registration can store the specialty. `/oral-surgery` stays 404. Useful only as a short production check before the page is public. |
| Launch             | true                   | true             | Public page and new selection. Still does not publish a template.                                                                   |

A staged pair of deployments (selectable, production registration check, then marketed) avoids indexing the page before that check. It also leaves a production window that is not the intended launch, and it requires a second deploy. A single deployment is the more consistent launch once isolated verification has already exercised both flags. Do not market the page before it is selectable.

Marketing pages are static. The flags are read at build time. Changing them requires a new Production build. There is no runtime switch and no preview query on a production build.

## 5. Production verification

After the authorised deployment:

- `GET /oral-surgery` returns HTTP 200, with the existing H1, title, description, canonical, and `/marketing/og/oral-surgery.png`.
- `/podiatry`, `/dermatology`, and `/ophthalmology` return HTTP 404 and stay out of navigation, the sitemap, and `llms.txt`.
- `/specialty-preview` returns HTTP 404.
- The sitemap includes `/oral-surgery` only when the resolved indexing override still allows it. An operator Allow indexing value cannot publish a page whose `publiclyMarketed` flag is false.
- Header, mobile navigation, homepage, Clinics hub, and footer show five specialties. The footer clinics list stays one column at five. Three columns start only at six visible specialties with every group populated.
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

Group stays Talk to us.

## 7. Trial and billing checks

Unchanged catalogue rules:

- 14 days for a new Essential or Practice clinic with no Stripe subscription, no stored trial end, and no active billing state.
- Checkout collects a payment method (`payment_method_collection: "always"`). A card or Australian bank debit is required.
- Trial activation is the subscription reaching `trialing` with that payment method, then the entitlement becoming `ACTIVE` / `TRIALING`. The success URL is not activation.
- A trialing subscription without payment-method evidence stays pending.
- Cancelling at period end keeps access until the trial end and does not charge.
- A stored `trialEndsAt` blocks a second trial.
- No price, coupon, or entitlement change belongs in this launch.

Do not create a production subscription to prove the path. Use Stripe test mode only under the existing billing runbook if a Checkout check is required. A machine without `STRIPE_SECRET_KEY` cannot open Checkout. Subscription-state tests in Vitest are not a completed Checkout, and they do not activate a trial.

## 8. Existing template safeguards

All eight slugs stay in `CLINICAL_REVIEW_HOLD_SLUGS`. Publish and remote import stay refused. Held drafts stay out of clinic template discovery. `content/canonical-templates/` stays empty of JSON. Do not import or publish `oral-soft-tissue-biopsy` or `dental-implant-surgery` as part of this launch. Do not copy either body onto a new slug.

Clinics with no published template see that absence and a custom-guide action. The copy does not say the template is on the way.

## 9. Google Search Console indexing

After the public deployment is verified, the owner may inspect `https://riveraftercare.com.au/oral-surgery` in Search Console. Do not use Request indexing until the owner asks for that step on the deployed URL. This repository change does not request indexing.

The code default is `index: true`. An operator SEO row can still set noindex, and that override wins for an already public page.

## 10. Post-launch monitoring

Existing Vercel Web Analytics only:

- Page view on `/oral-surgery`.
- Specialty interest when View plans is clicked.
- Plan selection.
- Registration, meaning the generic HTTP 200 only.
- Registration submission source when that 200 echoes `oral-surgery`.

`localStorage["va-disable"]="1"` skips those optional events. Blocked `sessionStorage` still allows registration with no specialty. The 60-minute attribution expires and is cleared by the generic 200, before Checkout. Trial activation and paid conversion are not analytics events. No patient, clinical, or account data is sent.

The current Vercel plan's custom-event reporting was not confirmed from entitlement data. If custom events are absent, page views still record the path.

## 11. Rollback

Rollback does not delete data.

1. Set `publiclyMarketed` back to false and deploy. `/oral-surgery` returns 404 and leaves navigation, the sitemap, and `llms.txt`. Stored clinics are unchanged.
2. Set `commerciallySelectable` back to false and deploy. New registration, operator clinic creation, and new staff sites reject Oral surgery. A site that already stores `ORAL_SURGERY` keeps it. The settings form shows it as retained and does not submit it. Published guides stay published. Subscriptions stay as they are.
3. Do not delete `ClinicSiteServiceCategory`, practice-guide, or registration-intent rows to "undo" the specialty. Provisioning checks the selectable gate again. An unused verification intent that already stores `ORAL_SURGERY` does not create a clinic while the flag is off, and that intent stays unconsumed. Turning the flag back on lets the same link finish. A clinic that has already been provisioned keeps the specialty.
4. Do not deploy a build from before migration `20261129120000_add_practice_specialty_categories` once any row stores `ORAL_SURGERY`, `PODIATRY`, `DERMATOLOGY`, or `OPHTHALMOLOGY`. The older Prisma client cannot read those values.
5. `countAppendedSpecialtyUsage()` in `lib/aftercare/specialty-release-usage.ts` is the read-only count. Run it only against a database you are allowed to read. It does not connect to production from this candidate.

There is no schema change in this candidate and no production data mutation.
