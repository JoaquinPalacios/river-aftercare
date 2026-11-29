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

`demodental` keeps Dental, Physiotherapy, Chiropractic, and Cosmetic & Aesthetic. New categories are not written onto that account.

Billing, entitlements, Stripe, tenant routing, and authentication are unchanged. Every specialty uses the same plans.

## Consequences

- Production onboarding cannot select the new specialties until `commerciallySelectable` is turned on for that entry.
- The new marketing paths (`/oral-surgery`, `/podiatry`, `/dermatology`, `/ophthalmology`) are names in the catalogue only. They are not routes and are not indexed.
- A staff site save replaces categories with the commercially selectable set. It is not the path for assigning an unreleased specialty.
- Tests and domain writes can persist an unreleased specialty and then use the existing guide workflow.
- Adding another specialty later is a catalogue entry plus an append-only enum value. It is not a new application.

## Notes for later implementation

Public pages, grouped navigation, and operator SEO rows for the new paths are a separate change. They must use the existing marketing SEO resolver and sitemap rules, and they stay unpublished while `publiclyMarketed` is false.

Clinical templates are a separate change. Do not copy Dental or Cosmetic instructions into another specialty. Oral surgery may later reference a Dental template only with its clinical context intact. Do not assign templates to existing clinics automatically.
