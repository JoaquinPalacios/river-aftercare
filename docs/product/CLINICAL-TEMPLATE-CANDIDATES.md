# Phase 3 clinical template candidates

Prepared 29 November 2026. Updated the same day after the publication-safeguard pass. These files are draft import payloads in [`content/clinical-review-pending/`](../../content/clinical-review-pending/). [`content/canonical-templates/`](../../content/canonical-templates/) is the directory a production import may sweep, and it contains no JSON.

They are not approved patient instructions. Technical validation of the JSON is not clinical approval. No reviewer is named here because none has been appointed. Clinical review status is **pending** for every candidate. Publication readiness is **not ready** for every candidate. Minor eyelid procedure is also **incomplete** and is not a procedure-specific guide.

Publishing any of these eight slugs is refused in `assertCanonicalTemplateRevisionPublishable`, which single publish and bulk publish both use. The refusal stays after placeholder text is removed. Local import can still create a private draft. Remote and production import of these slugs is refused before a write. Removing a slug from `CLINICAL_REVIEW_HOLD_SLUGS` is an engineering change. It is not a clinical approval record. A hand-authored copy under a different slug is outside this hold. Deploying this repository does not import or publish the files.

Commercial release flags do not lift these holds. Oral surgery, Podiatry, Dermatology, and Ophthalmology can be publicly marketed while `oral-soft-tissue-biopsy`, `dental-implant-surgery`, `ingrown-toenail-procedure`, `orthotic-home-care`, `punch-biopsy-skin-lesion`, `skin-lesion-excision`, `cataract-surgery-recovery`, and `minor-eyelid-procedure` stay unpublished. `cataract-surgery-recovery` remains pending independent clinical review. `minor-eyelid-procedure` remains deferred and incomplete.

## How to read a candidate

A section that begins **Practitioner review placeholder** is not a patient instruction. The practice replaces it before anyone publishes the guide. Other sentences are original wording supported by the sources named for that candidate. They still wait on clinical review.

The patient page already shows the practice phone, hours, and branding from the clinic profile. Contact sections point at those details. They do not invent a phone number.

Australian emergency wording used here is triple zero (000) and healthdirect 1800 022 222 (NURSE-ON-CALL in Victoria). Those appear on the Healthdirect pages retrieved on 29 November 2026.

## Catalogue

| Title                             | Slug                        | Specialty       | Scope decision                                                                 | Presentation                                                             | Clinical review | Import           | Publish   | Marketing screenshot   |
| --------------------------------- | --------------------------- | --------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------ | --------------- | ---------------- | --------- | ---------------------- |
| Oral soft-tissue biopsy           | `oral-soft-tissue-biopsy`   | `ORAL_SURGERY`  | Narrowed. Not bone, not larynx. Closure and rinses stay placeholders           | General sections. No timeline                                            | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |
| Dental implant surgery            | `dental-implant-surgery`    | `ORAL_SURGERY`  | Practitioner-configurable. No day calendar                                     | General sections, plus home care only after healing                      | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |
| Ingrown toenail procedure         | `ingrown-toenail-procedure` | `PODIATRY`      | Procedures named apart. No shared day calendar. Dressing plan is a placeholder | Activity limits as prose. No timeline                                    | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |
| Orthotic adaptation and home care | `orthotic-home-care`        | `PODIATRY`      | No wear-in timetable                                                           | Home-care plan. No timeline                                              | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |
| Punch biopsy of a skin lesion     | `punch-biopsy-skin-lesion`  | `DERMATOLOGY`   | Narrowed from “skin biopsy”. Shave and excision are out                        | General sections. No timeline                                            | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |
| Skin lesion excision              | `skin-lesion-excision`      | `DERMATOLOGY`   | Simple excision only. Graft, flap, Mohs, and wide cancer excision are out      | General sections. Stitch care only if the practitioner confirms stitches | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |
| Cataract surgery recovery         | `cataract-surgery-recovery` | `OPHTHALMOLOGY` | Practitioner-configurable. No drop chart                                       | General sections. No timeline                                            | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |
| Minor eyelid procedure            | `minor-eyelid-procedure`    | `OPHTHALMOLOGY` | Deferred and incomplete. Not one operation                                     | Placeholders only. No timeline                                           | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |

Versioning uses the existing canonical lifecycle. Each file is schema version 1, mode `create`, and would open draft version 1. Slug and service category freeze after the first publication, so a later correction of scope needs a new template or a decision before that first publication. There is no second specialty on a template. One `ServiceCategory` remains the model.

## What was not copied

The Dental sample `extraction` stays the demo tooth-extraction guide. It was not copied into Oral surgery. The repository has no surgical-extraction or implant body to reuse. `chiropractic-adjustment` and `superficial-chemical-peel` are designated demo identities without canonical bodies. Cosmetic peel copy was not moved into Dermatology. No shared wound-care template was added. Suture care is paraphrased inside the dermatology candidates and only where the practitioner confirms stitches.

## Sources

Accessed 29 November 2026. Private clinic leaflets that turned up in search were not used as the evidence base. Healthdirect procedure pages licensed from EIDO were paraphrased. Their sentences were not copied.

| Source                                                                                               | Title                                                                                           | URL                                                                                                                                                     | Date on the page                                                                          | Used for                                                                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Healthdirect Australia                                                                               | Biopsy                                                                                          | https://www.healthdirect.gov.au/procedures/diagnostic-tests-and-scans/biopsy                                                                            | Last reviewed date not shown on the retrieved page                                        | General biopsy discomfort, bleeding, and urgent signs. Not an oral-biopsy protocol                                                                                                       |
| Healthdirect Australia                                                                               | Mouth and tongue cuts                                                                           | https://www.healthdirect.gov.au/accidents-and-injuries/mouth-and-tongue-cuts                                                                            | Not recorded. Page inspected only to exclude it                                           | Injury first aid. Not used for oral biopsy                                                                                                                                               |
| Australian Dental Association teaching slides, A/Prof Mark Schifter, Westmead / University of Sydney | Soft Tissue Biopsy handout                                                                      | https://portal.ada.org.au/Common/Uploaded%20files/Smart%20Suite/Smart%20Video/Soft%20Tissue%20Biopsy%20-%20Handout.pdf                                  | Publication date not stated on the slides                                                 | Evidence that gauze time, mouthwash, diet limits, analgesia, and review timing are written by the clinician. The slide’s medicine regimen was not copied                                 |
| Healthdirect Australia                                                                               | Dental implant                                                                                  | https://www.healthdirect.gov.au/procedures/dental-procedures-and-appliances/dental-implant                                                              | Last reviewed February 2025                                                               | What may be noticed, examples of instructions a dental professional might give, about three months for bone to grow around the implant, later cleaning, and listed complications         |
| Healthdirect Australia                                                                               | Surgery for ingrowing toenail (adult)                                                           | https://www.healthdirect.gov.au/procedures/surgery/surgery-for-ingrowing-toenail-adult                                                                  | Last reviewed January 2026                                                                | The four named techniques, leg raised for the first few days, no strenuous exercise for 2 weeks, keep the dressing dry, and listed complications                                         |
| RACGP HANDI                                                                                          | Partial nail avulsion and matricectomy for ingrown toenails                                     | https://www.racgp.org.au/clinical-resources/clinical-guidelines/handi/handi-interventions/procedures/partial-nail-avulsion-and-matricectomy-for-ingrown | First published April 2016. No later review date on the retrieved page                    | Confirms phenol matricectomy differs from avulsion alone. The one-week clinician review and debridement note were not turned into patient instructions. The 2016 date is a limitation    |
| Private Australian podiatry leaflets                                                                 | Wear-in pages from Foundation Podiatry, Feet First, Matthew Appleton, Inform Podiatry, and OAPL | Those clinics’ own wear-in URLs                                                                                                                         | Various, including an April 2021 note on one page                                         | Conflict only. No timetable was adopted. No government or APodA schedule was retrieved                                                                                                   |
| Healthdirect Australia                                                                               | Punch biopsy of a skin lesion                                                                   | https://www.healthdirect.gov.au/procedures/surgery/punch-biopsy-of-a-skin-lesion                                                                        | Last reviewed January 2026                                                                | Scope, stitches or dressing, hot bath, exercise, return to work, and complications. Copyrighted leaflet, paraphrased                                                                     |
| Healthdirect Australia                                                                               | Caring for stitches                                                                             | https://www.healthdirect.gov.au/treatments-and-self-care/caring-for-your-sutures                                                                        | Last reviewed July 2025                                                                   | Stitch care and warning signs, used only when the practitioner confirms stitches                                                                                                         |
| Healthdirect Australia                                                                               | Removing benign skin lesions                                                                    | https://www.healthdirect.gov.au/procedures/surgery/removing-benign-skin-lesions                                                                         | Last reviewed January 2026                                                                | Simple excision of a cyst, lipoma, skin tag, or mole. Not a graft, flap, or Mohs guide                                                                                                   |
| Healthdirect Australia                                                                               | Cataract surgery                                                                                | https://www.healthdirect.gov.au/procedures/surgery/cataract-surgery                                                                                     | Last reviewed February 2024                                                               | Day procedure, drops without a chart, driving, rubbing the eye, and the three warning signs                                                                                              |
| RANZCO                                                                                               | Preferred Practice Patterns: Cataract and Intraocular Lens Surgery                              | https://ranzco.edu/wp-content/uploads/2021/06/RANZCO-Preferred-Practice-Patterns-PPP-Cataract-and-Intraocular-Surgery-2021-1.pdf                        | Approved June 2021. Next review printed as June 2024, which had passed on the access date | Confirms the surgeon owns postoperative care and that a steroid drop, sometimes with a non-steroidal drop, is usual. Doses were not copied. Currency after June 2024 was not reconfirmed |
| Healthdirect Australia                                                                               | Stye                                                                                            | https://www.healthdirect.gov.au/conditions/eye-diseases/stye                                                                                            | Not used                                                                                  | Self-care for a stye. Excluded. It is not postoperative eyelid care                                                                                                                      |

## Candidate notes

### Oral soft-tissue biopsy

Scope is a soft-tissue sample from the mouth, lip, or tongue. Jaw-bone biopsy and laryngeal biopsy are out. Incisional and excisional biopsies stay in one structure because the retrieved sources do not support one gauze time, one mouthwash, or one diet list. The ADA slides include a specific analgesic regimen. It was not copied.

Outstanding questions: which rinse, if any; how long gauze stays; which foods to avoid and for how long; when the patient is reviewed; how the pathology result is delivered. Healthdirect’s general biopsy page says results are usually ready within a few days. The ADA slides plan review at two weeks or later. Those conflict, so the guide does not state an interval.

Reviewer: oral medicine specialist or oral and maxillofacial surgeon.

### Dental implant surgery

Healthdirect describes what a patient might notice and gives examples of instructions a dental professional might give, including mouthwash instead of brushing or flossing for 2 to 3 weeks, soft food, antibiotics if needed, and pain relief if needed. Those are examples, not this patient’s regimen. Private postoperative pages disagree on ice, rinses, and stitches, and were not used.

The home-care rows apply only after the dental professional says the implant has healed. There is no recovery timeline. The public page’s “about three months” is quoted as an example from that page. It is not a deadline for healing, for putting pressure on the implant, or for fitting a tooth.

Outstanding questions: one-stage or two-stage surgery, grafting, healing cap, denture pressure, smoking advice, and the medicine chart.

Reviewer: dentist, periodontist, or oral surgeon who places implants.

### Ingrown toenail procedure

Healthdirect lists nail avulsion, wedge excision, nail-bed ablation, and Zadek’s procedure on one page and then gives one activity description for that whole page. It does not assign day 0–3 or day 4–14, and it does not put a chemical nail bed and a stitched wound on the same calendar. Private leaflets disagree on elevation and dressing removal. The earlier day ranges were removed. The activity section keeps the public wording as attributed prose and says the practitioner sets the times. This candidate has no `RECOVERY_TIMELINE` section.

The dressing section says to keep the dressing dry unless the practitioner has given a different plan, and then stops. Phenol matricectomy and a stitched wedge are not given one cleaning recipe. RACGP HANDI describes a clinician review at one week for the phenol procedure. That was not written as a patient instruction to debride the toe.

Outstanding questions: which procedure, including whether phenol or another chemical was used; dressing changes; footwear; the review date.

Reviewer: podiatrist or doctor who performs nail surgery.

### Orthotic adaptation and home care

No Australian government or Australian Podiatry Association wear-in schedule was retrieved. Private leaflets conflict, from about one extra hour a day to a start of two to four hours. The template therefore has no frequency and no duration. It is a home-care plan the podiatrist completes. It is not presented as a procedure.

Outstanding questions: the wear timetable, footwear, sport, and the reason to stop and come back.

Reviewer: podiatrist.

### Punch biopsy of a skin lesion

“Skin biopsy” was narrowed to punch biopsy. A shave biopsy and an excisional biopsy are different operations. Healthdirect says the punch opening is closed with stitches or a dressing, so the stitch section applies only when stitches were used. Bath, exercise, and return-to-work limits follow that page. Stitch care and the 5 to 10 day removal range follow the separate stitch page, with the day left to the clinician.

Outstanding question: the dressing-only plan when there are no stitches.

Reviewer: dermatologist or general practitioner who performs skin biopsy.

### Skin lesion excision

The completed limits are the ones on the benign-lesion page: often home the same day, often work the next day unless work strains the stitches, everyday activity not usually restricted. The page’s examples are a cyst, lipoma, skin tag, and mole. Grafts, flaps, Mohs surgery, and a wide cancer excision are out of scope. Glue, tape, and staples are named as other closures from the stitch page and left as placeholders.

Outstanding questions: the closure used for this wound, the removal day, and any activity limit that differs from the benign-lesion page.

Reviewer: dermatologist or the doctor who performed the excision.

### Cataract surgery recovery

Healthdirect (February 2024) supports a day procedure, a pad, drops whose schedule the patient must understand, pain relief without a named dose, a lift home, no driving until vision has returned to normal, avoiding rubbing the eye for a few weeks, asking when usual activities resume, separate days for the two eyes, and three warning signs: a red painful eye, fluid from the eye, or worse sight. RANZCO’s Preferred Practice Patterns PDF still on ranzco.edu prints approval in June 2021 and next review in June 2024. On 29 November 2026 no newer RANZCO PPP file was found, so currency after June 2024 is not established. Optometry Australia’s 2025 Cataract Care clinical practice guide, Part B, says that RANZCO pattern does not comment on the timing or frequency of postoperative care and that review periods vary. That sentence is recorded as a limitation only. The optometry guide’s drop regimens, pressure thresholds, and review protocols were not copied into this template. The PDF was not treated as a current drop protocol.

There is no drop chart and no recovery timeline.

Outstanding questions: the drop chart, the shield or pad, and the activity dates.

Reviewer: ophthalmologist.

The patient guide does not have a low-vision mode, a specialist ophthalmic theme, or an assistive-technology certification. Carers can read the same page. That limitation is unchanged.

### Minor eyelid procedure

This candidate is deferred and incomplete. Chalazion incision, eyelid lesion excision, and operations that change eyelid position or appearance were not combined. No authoritative aftercare page for one narrower eyelid operation was confirmed, so no speculative instructions were written to fill the catalogue. The stye page is self-care and stays excluded. Every care section remains a placeholder.

Outstanding question: which operation this template should become, or whether it should be withdrawn.

Reviewer: ophthalmologist, preferably one who operates on eyelids.

## Operator workflow when review exists

1. Dry-run one file: `pnpm canonical-template:import -- content/clinical-review-pending/<file>.json`
2. On a local database, apply with `--apply` and `--operator-email`. That creates a private draft. A remote or production apply of these eight slugs is refused before a write, even with `--allow-production` and `--confirm-draft-import`.
3. Open `/operator/templates`, read the draft, and replace every practitioner review placeholder. Removing the placeholder text does not lift the publication hold.
4. Save. Publish of these slugs returns an error from the server. A disabled button is not the control.
5. These slugs stay unpublished until the product owner removes the slug from `CLINICAL_REVIEW_HOLD_SLUGS`. Lifting one slug requires all of the following. Technical validation is not one of them, and it never constitutes clinical approval.
   - Completed clinical content.
   - Removal of unresolved practitioner placeholders.
   - A documented review by an appropriately qualified clinician.
   - Identification of the exact content version that was reviewed.
   - Explicit product-owner authorisation.
   - A separately reviewed engineering change that removes that slug from the list.
     The engineering change is not itself the clinical approval. Saving a draft, importing `update-draft` or `create-revision`, and editing revision sections do not change the stored slug. Operator template details refuse a rename while the current slug is on the hold, so an ordinary edit cannot take an existing candidate off the list. Creating a different template under a new slug remains possible for an authorised operator. That new identifier is outside this interim hold. Templates that are not on the hold still publish without a review record.
6. A clinic sees the template only when it is active, the latest revision is published, and one of the clinic’s sites stores that service category. A site cannot gain a new specialty through registration, operator Create clinic, or the staff service form while `commerciallySelectable` is false. A direct database write can store the category. That path is for an authorised test or a later backfill, not for onboarding.

## Marketing

All eight specialty heroes use the numbered pathway. That pathway copy is not taken from these candidates. The homepage iPhone preview is unchanged. A phone screenshot of unreviewed clinical text is not a public asset. Specialty Open Graph images are brand cards at 1200×630. They name the specialty and do not show clinical instructions, a template list, or an accreditation. Oral surgery, Dermatology, Podiatry, and Ophthalmology are publicly marketed in the current release candidate and still have no published canonical template. An allow-index override cannot publish a specialty whose `publiclyMarketed` flag is false. An operator SEO override can still replace an image path.

## Clinical review checklist

This list is the record a later review has to satisfy. Do not store a reviewer's name, contact details, or qualifications in this repository. Keep that identity in the controlled record the product owner names. Lifting a hold is a separate engineering change after that record exists. Clearing placeholders is not approval.

For each slug still in `CLINICAL_REVIEW_HOLD_SLUGS`:

1. Title and slug.
2. Exact content version reviewed, by file revision.
3. Procedure scope, including what the guide does not cover.
4. Evidence references used by the reviewer.
5. Outstanding practitioner-specific decisions, including drug, device, and timeline choices.
6. Required reviewer expertise.
7. Reviewer identity and qualifications, in the controlled record, not here.
8. Review date.
9. Required corrections.
10. Approval or rejection.
11. Product-owner authorisation to publish that version.
12. The engineering change that removes only that slug from the hold, after the content in the repository matches the reviewed version.

Seven candidates are pending that review. Minor eyelid procedure is deferred and incomplete, so it is not ready to enter step 1 as a finished draft.

## Maintenance after this pull request

The three items below were completed in the patient readability and navigation stability change. They are not part of the clinical candidate work, and they do not lift any hold.

### Patient guide readability

`.kicker`, `.timelinePeriod`, and `.timelineStatus` in `app/(aftercare)/patient.module.css` are `0.8125rem`. Clinical body text stays on the body size. Staff CSS keeps its own `0.74rem` rule. At a 16px root, `0.8125rem` is 13px. The desktop timeline period column is `9.25rem` so a label that fitted on one line still does with the supported clinic fonts. Print still uses `display: contents` on `.main`.

### NavigationProgress warning

`useInsertionEffect must not schedule updates` came from `NavigationProgress` notifying React during Next.js `HistoryUpdater`, which calls `history.pushState` or `history.replaceState` inside `useInsertionEffect`. The history method still runs and returns immediately. The progress start from that write waits for `queueMicrotask`. A newer navigation, popstate, uninstall, or test reset drops the queued start. Click and popstate still start immediately. A direct state update inside `useInsertionEffect` still warns.

### Marketing navigation test stability

The desktop For clinics gap assertion stays at least 2px. The intermittent result below 2px was two bounding-box reads during the panel’s `translateY` entrance. The same frame measures `0.15rem` (2.390625px at a 16px root). The test waits until that animation has finished and reads both rows together. The menu spacing is unchanged.

## Phase 4 launch checklist

Phase 4A preparation is recorded in [PRACTICE-SPECIALTY-EXPANSION.md](PRACTICE-SPECIALTY-EXPANSION.md). Phase 4B.1, the Oral surgery commercial activation, is [ORAL-SURGERY-RELEASE.md](../launch/ORAL-SURGERY-RELEASE.md). Phase 4B.2, the Dermatology commercial activation, is [DERMATOLOGY-RELEASE.md](../launch/DERMATOLOGY-RELEASE.md). Phase 4B.3, the Podiatry commercial activation, is [PODIATRY-RELEASE.md](../launch/PODIATRY-RELEASE.md). Those activations turn the matching release flags on. They do not lift a hold, import a candidate, or publish one. Publishing a candidate still needs the items below. Commercial activation is not clinical approval.

- A named clinical reviewer for each candidate, with the outstanding questions above answered and the placeholders replaced.
- Product-owner acceptance that technical validation is not that review.
- A decision to publish, made in Operator Templates, on a database that is meant to hold the draft.
- Confirmation that `demodental` was not given the four new specialties.
- A separate decision for `commerciallySelectable` and another for `publiclyMarketed`.
- Production QA of an unpublished draft before any flag is turned on.
- Do not put unreviewed candidate text on a public hero, Open Graph image, or homepage phone.
- Recheck of the Open Graph cards against the final public claim.
- No production Neon access and no production import until that list is accepted.
