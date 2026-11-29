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

Turning on a specialty for onboarding is `commerciallySelectable: true` on its catalogue entry. Turning on a public page is `publiclyMarketed: true` plus the marketing implementation below. Neither flag publishes clinical content.

## Identifiers

Display order is the catalogue order. PostgreSQL stores the original four first, then the new four, because enum values can only be appended.

| Identifier           | Label                | Group                | Planned path        | Selectable | Marketed |
| -------------------- | -------------------- | -------------------- | ------------------- | ---------- | -------- |
| `DENTAL`             | Dental               | Dental & oral health | `/dental`           | yes        | yes      |
| `ORAL_SURGERY`       | Oral surgery         | Dental & oral health | `/oral-surgery`     | no         | no       |
| `PHYSIOTHERAPY`      | Physiotherapy        | Allied health        | `/physiotherapy`    | yes        | yes      |
| `CHIROPRACTIC`       | Chiropractic         | Allied health        | `/chiropractic`     | yes        | yes      |
| `PODIATRY`           | Podiatry             | Allied health        | `/podiatry`         | no         | no       |
| `COSMETIC_AESTHETIC` | Cosmetic & Aesthetic | Medical & aesthetic  | `/cosmetic-clinics` | yes        | yes      |
| `DERMATOLOGY`        | Dermatology          | Medical & aesthetic  | `/dermatology`      | no         | no       |
| `OPHTHALMOLOGY`      | Ophthalmology        | Medical & aesthetic  | `/ophthalmology`    | no         | no       |

Groups are not stored on `Clinic`, `ClinicSite`, or `ClinicEntitlement`.

## Migration

`20261129120000_add_practice_specialty_categories` appends four enum values. It does not rewrite rows.

Production rollout stays the existing schema-gate sequence: merge, the Production build fails while the migration is pending, a human applies it with `pnpm prod:db:migrate --apply` on a trusted machine, verifies, then redeploys the same SHA. This change does not apply it.

PostgreSQL cannot drop an enum value. Application rollback is safe only while no row stores a new value. Leave the values in place after a code rollback.

## Impact matrix

| Subsystem                | Files                                                                 | Phase 1 change                                                     | Risk                                                              |
| ------------------------ | --------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------- |
| Catalogue                | `lib/aftercare/service-category.ts`                                   | Eight entries, labels, groups, paths, two release flags            | Low. Existing labels unchanged                                    |
| Database                 | `prisma/schema.prisma`, new migration                                 | Append-only enum                                                   | Medium until the production migration is applied. No data rewrite |
| Registration             | `lib/auth/registration-intent.ts`, register form                      | Still the original four. A posted new identifier is invalid        | Low                                                               |
| Operator clinic creation | `lib/operator/create-operator-clinic.ts`, create-clinic form          | Still the original four                                            | Low                                                               |
| Staff sites              | `lib/clinics/site-location-schemas.ts`, `service-category-fields.tsx` | Still the original four                                            | Low. A later staff save does not preserve an unreleased category  |
| Operator templates       | template forms, `lib/canonical-templates/schemas.ts`, import          | Accept and list all eight. No template body is added               | Low. Clinics do not see a template outside their site categories  |
| Guides                   | `lib/clinic-portal/guide-schemas.ts`, create and editor               | Accept a platform category, then require it on the account’s sites | Low. Existing compatibility rule                                  |
| Empty libraries          | `owner-setup.ts`, create-guide form, Getting started                  | Already name a category with no template                           | Low                                                               |
| Shared demo              | `primary-site-location.mjs`, `shared-demo-config.ts`                  | `demodental` stays on the original four                            | Low                                                               |
| Marketing and SEO        | `lib/seo/*`, `lib/marketing/clinic-verticals.ts`, vertical pages      | Unchanged. New paths are not routes or sitemap entries             | Low                                                               |
| Patient guides           | Public renderer                                                       | No specialty branch. Labels are not a clinical claim               | Low                                                               |
| Billing                  | Stripe, entitlements, plans                                           | Unchanged. Specialty is not a price dimension                      | Low                                                               |
| Tenancy and auth         | Hostname routing, roles                                               | Unchanged                                                          | Low                                                               |

## Phase 2 — marketing and SEO

Do not add the four routes in the foundation change.

Recommended information architecture, based on the current header:

- The header Clinics control already opens a directory: Overview plus four specialty links (`clinicDirectoryNavItems`).
- Do not put eight specialty links in the top-level header.
- Extend that existing Clinics menu into three groups (Dental & oral health, Allied health, Medical & aesthetic). Overview stays one link. Each group lists only `publiclyMarketed` entries.
- Do not add category landing pages. The groups would repeat the clinics hub without a distinct audience.
- Do not redesign the homepage. The clinics hub can gain cards only for marketed specialties.

Each new page, when marketed, needs its own title, description, H1, and body. Reuse `MarketingVerticalLanding`, `loadResolvedMarketingSeo`, `DEFAULT_MARKETING_PAGE_SEO`, and `buildMarketingSitemap`. A page is added to `MARKETING_SEO_PATHS` only when `publiclyMarketed` is true, so operator indexing overrides and the sitemap stay on the same path list. Unpublished paths stay out of `llms.txt` and `robots` allow rules.

Positioning for the later copy:

- Oral surgery: clinic-branded post-operative instructions, recovery guidance, and communication after oral surgical procedures. Keep it distinct from routine dental aftercare.
- Podiatry: post-treatment foot care, minor-procedure aftercare, and home-care instructions the clinic publishes.
- Dermatology: aftercare following skin procedures, biopsies, minor skin surgery, and clinician-directed skin treatment. Keep it distinct from cosmetic treatment aftercare.
- Ophthalmology: clinic-directed post-procedure guidance and access to that guidance after the patient leaves.

Do not claim outcomes, accreditation, fewer complications, or regulatory compliance the product does not provide. Do not imply that every procedure in those fields has a template.

`/cosmetic-clinics` stays the cosmetic URL. Do not rename it.

## Phase 3 — template catalogue

No clinical instructions are written in the foundation change. Existing section kinds are enough for a first library: introduction, immediate care, first day, recovery timeline, what is normal, pain, restrictions, medications, site care, what to avoid, warning signs, contact, and emergency. `HOME_CARE_PLAN` covers repeated home care. Do not add a section kind for these specialties.

Prefer a short first library. Defer a candidate when the instructions depend on the drug, the device, or the individual operation.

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
