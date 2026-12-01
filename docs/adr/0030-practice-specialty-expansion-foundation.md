# ADR 0030 — Practice specialty expansion foundation

- **Status:** Accepted
- **Date:** 2026-11-29
- **Extends:** [0027](0027-service-categories-and-composable-guide-grammar.md)

## Context

River Aftercare is one aftercare platform. Dental, Physiotherapy, Chiropractic, and Cosmetic & Aesthetic are already stored as `ServiceCategory` values on a Clinic Site, a canonical template, and a practice guide. The commercial account, subscription, and tenant hostname do not own a specialty.

The Australian catalogue is expanding to eight practice types. Oral surgery, Podiatry, Dermatology, and Ophthalmology need the same clinic, template, and guide machinery. They do not need a second product, a second subscription, or a stored marketing category.

A specialty identifier is not the same thing as a specialty a clinic can select, a specialty with approved clinical templates, or a specialty with a public landing page.

## Decision

`lib/aftercare/service-category.ts` remains the only specialty catalogue. PostgreSQL `ServiceCategory` stores the identifier. The catalogue adds:

- `ORAL_SURGERY` — Oral surgery
- `PODIATRY` — Podiatry
- `DERMATOLOGY` — Dermatology
- `OPHTHALMOLOGY` — Ophthalmology

Existing identifiers, labels, and stored rows stay as they are. Enum values are appended. Display order lives in the catalogue, not in the PostgreSQL enum order.

Each catalogue entry has two independent release flags:

- `commerciallySelectable` — public registration, operator clinic creation, and staff site classification.
- `publiclyMarketed` — a public route, the clinics navigation, and sitemap inclusion.

The original four are both. The four new entries are platform-supported and neither flag is set. Flipping a flag is the release control. There is no second feature-flag service.

Marketing groups (Dental & oral health, Allied health, Medical & aesthetic) are catalogue metadata for later navigation. They are not columns, products, or tenants.

Operator template classification accepts every platform category so a later template can be drafted in the existing editor. Clinic template discovery still follows the account’s site categories. An empty specialty library stays an empty state. This change does not publish clinical instructions.

`commerciallySelectable` gates a new selection. It does not delete a specialty already stored on a site. `replaceClinicSiteServiceCategories` and `assignPrimarySiteServiceCategories` read the site’s rows inside the existing account-structure transaction, keep every stored category that is not commercially selectable, and apply the submitted list only to the selectable categories. A submitted identifier that is not selectable is rejected. The retained set is not taken from the form. Registration, operator clinic creation, and new staff sites still reject a category that is not selectable, because those writes create an association rather than edit one. An account split copies stored categories, including one that is no longer selectable.

`demodental` keeps Dental, Physiotherapy, Chiropractic, and Cosmetic & Aesthetic. New categories are not written onto that account.

Billing, entitlements, Stripe, tenant routing, and authentication are unchanged. Every specialty uses the same plans.

## Consequences

- Production onboarding cannot select the new specialties until `commerciallySelectable` is turned on for that entry.
- Turning that flag off later does not remove the specialty from sites that already have it, does not unpublish their guides, and does not hide a template whose category is still on a site.
- The new marketing paths (`/oral-surgery`, `/podiatry`, `/dermatology`, `/ophthalmology`) are routes. While `publiclyMarketed` is false they return 404, stay out of public navigation, the sitemap, `llms.txt`, and acquisition structured data. Operator SEO rows may store metadata for them. An indexing override cannot publish one. `publiclyMarketed` does not change stored clinic configuration.
- There is no staff or operator control that removes a stored category while it is not commercially selectable. Removing one is a direct data change, not a settings save.
- A direct row write can still persist an unreleased specialty for a test or a later authorised backfill. The settings save cannot.
- Adding another specialty later is a catalogue entry plus an append-only enum value. It is not a new application.

## Rollback

Migration `20261129120000_add_practice_specialty_categories` only appends enum values. PostgreSQL cannot drop them in a normal down migration. Do not write one.

The previous application can keep serving after the migration is applied, for as long as no row stores `ORAL_SURGERY`, `PODIATRY`, `DERMATOLOGY`, or `OPHTHALMOLOGY`. The old Prisma client rejects a read that materialises one of those values. Disabled release flags do not provide that guarantee. Operator canonical template create, import, and duplicate accept every platform category. The first such draft is enough to make a rollback to the previous SHA unsafe. A site association, practice guide, or registration intent that stores one of the four values crosses the same line.

`countAppendedSpecialtyUsage()` counts those rows in `ClinicSiteServiceCategory`, `GuideTemplate`, `PracticeGuide`, and `ClinicRegistrationIntent`. Run it only against a database you are allowed to read. It does not connect to production from this change.

Once the migration is recorded in production, a later Production build of a SHA that does not contain that migration directory fails the schema gate. The deployment already serving production is left in place. After any row stores a new value, redeploying the previous application is unsafe even if a build were forced through.

## Notes for later implementation

Public pages, grouped navigation, and operator SEO rows for the new paths are implemented. While `publiclyMarketed` is false, a specialty stays unpublished. The release gate is `isPubliclyServedMarketingPath()`, applied before resolved indexing. `/specialty-preview` is a non-production inspection route. A production build returns HTTP 404 for it, and for each unpublished specialty path, even if `RIVER_MARKETING_SPECIALTY_PREVIEW=1` is set. The Clinics hub keeps its four-specialty wording only for the original four public paths. See [PRACTICE-SPECIALTY-EXPANSION.md](../product/PRACTICE-SPECIALTY-EXPANSION.md).

Later commercial activations, recorded in that expansion note and not in this 29 November 2026 decision, set both flags for Oral surgery, Podiatry, Dermatology, and Ophthalmology. The Ophthalmology activation is a release candidate. Its production deployment is still pending owner review and merge. The two flags stay independent. This decision is not rewritten.

Clinical templates are a separate change. Do not copy Dental or Cosmetic instructions into another specialty. Oral surgery may later reference a Dental template only with its clinical context intact. Do not assign templates to existing clinics automatically.
