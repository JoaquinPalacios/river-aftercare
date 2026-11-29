# Phase 3 clinical template candidates

Prepared 29 November 2026. These files are draft import payloads in [`content/canonical-templates/`](../../content/canonical-templates/).

They are not approved patient instructions. Technical validation of the JSON is not clinical approval. No reviewer is named here because none has been appointed. Clinical review status is **pending** for every candidate. Publication readiness is **not ready** for every candidate.

Import creates a DRAFT only. Deploying this repository does not import or publish the files. Do not point `pnpm canonical-template:import -- --apply` at production for this directory until the product owner and a clinical reviewer have accepted a candidate.

Both `commerciallySelectable` and `publiclyMarketed` stay false.

## How to read a candidate

A section that begins **Practitioner review placeholder** is not a patient instruction. The practice replaces it before anyone publishes the guide. Other sentences are original wording supported by the sources named for that candidate. They still wait on clinical review.

The patient page already shows the practice phone, hours, and branding from the clinic profile. Contact sections point at those details. They do not invent a phone number.

Australian emergency wording used here is triple zero (000) and healthdirect 1800 022 222 (NURSE-ON-CALL in Victoria). Those appear on the Healthdirect pages retrieved on 29 November 2026.

## Catalogue

| Title                             | Slug                        | Specialty       | Scope decision                                                            | Presentation                                                             | Clinical review | Import           | Publish   | Marketing screenshot   |
| --------------------------------- | --------------------------- | --------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------ | --------------- | ---------------- | --------- | ---------------------- |
| Oral soft-tissue biopsy           | `oral-soft-tissue-biopsy`   | `ORAL_SURGERY`  | Narrowed. Not bone, not larynx. Closure and rinses stay placeholders      | General sections. No timeline                                            | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |
| Dental implant surgery            | `dental-implant-surgery`    | `ORAL_SURGERY`  | Practitioner-configurable. No day calendar                                | General sections, plus home care only after healing                      | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |
| Ingrown toenail procedure         | `ingrown-toenail-procedure` | `PODIATRY`      | Procedures named apart. Dressing plan is a placeholder                    | Two timeline stages from the public aftercare wording                    | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |
| Orthotic adaptation and home care | `orthotic-home-care`        | `PODIATRY`      | No wear-in timetable                                                      | Home-care plan. No timeline                                              | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |
| Punch biopsy of a skin lesion     | `punch-biopsy-skin-lesion`  | `DERMATOLOGY`   | Narrowed from “skin biopsy”. Shave and excision are out                   | General sections. No timeline                                            | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |
| Skin lesion excision              | `skin-lesion-excision`      | `DERMATOLOGY`   | Simple excision only. Graft, flap, Mohs, and wide cancer excision are out | General sections. Stitch care only if the practitioner confirms stitches | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |
| Cataract surgery recovery         | `cataract-surgery-recovery` | `OPHTHALMOLOGY` | Practitioner-configurable. No drop chart                                  | General sections. No timeline                                            | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |
| Minor eyelid procedure            | `minor-eyelid-procedure`    | `OPHTHALMOLOGY` | Not narrowed to one operation. Structure only                             | Placeholders. No timeline                                                | Pending         | Valid draft JSON | Not ready | Deferred. Pathway kept |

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

The home-care rows apply only after the dental professional says the implant has healed. There is no recovery timeline. About three months for bone to grow around the implant is described as a common interval, not a personal date.

Outstanding questions: one-stage or two-stage surgery, grafting, healing cap, denture pressure, smoking advice, and the medicine chart.

Reviewer: dentist, periodontist, or oral surgeon who places implants.

### Ingrown toenail procedure

Healthdirect lists four operations on one page and then gives shared aftercare: go home after a short while, keep the leg raised for the first few days, avoid sport and strenuous exercise for 2 weeks, keep the dressing dry, and wait for the doctor to clear normal activities. The timeline uses day 0–3 for “the first few days” and day 4–14 for the two-week limit. Those bounds are a structural reading. A reviewer may change them.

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

Healthdirect (February 2024) supports a day procedure, a pad, drops whose schedule the patient must understand, pain relief without a named dose, a lift home, no driving until vision has returned to normal, avoiding rubbing the eye for a few weeks, asking when usual activities resume, separate days for the two eyes, and three warning signs: a red painful eye, fluid from the eye, or worse sight. RANZCO’s 2021 pattern says the surgeon remains responsible for postoperative care and that drop regimens are not identical. The printed next-review date of June 2024 had passed. The PDF was not treated as a current drop protocol.

There is no drop chart and no recovery timeline.

Outstanding questions: the drop chart, the shield or pad, and the activity dates.

Reviewer: ophthalmologist.

The patient guide does not have a low-vision mode, a specialist ophthalmic theme, or an assistive-technology certification. Carers can read the same page. That limitation is unchanged.

### Minor eyelid procedure

This candidate is an incomplete structure. Chalazion incision, eyelid lesion excision, and operations that change eyelid position or appearance were not given one aftercare set. No government aftercare page for one of those operations was confirmed. The stye page is self-care and was excluded. Every care section is a placeholder.

Outstanding question: which operation this template should become, or whether it should be withdrawn.

Reviewer: ophthalmologist, preferably one who operates on eyelids.

## Operator workflow when review exists

1. Dry-run one file: `pnpm canonical-template:import -- content/canonical-templates/<file>.json`
2. On a database you are allowed to write, apply with `--apply` and `--operator-email`. A remote or production database also needs `--allow-production` and `--confirm-draft-import`. That still creates a draft. It does not publish.
3. Open `/operator/templates`, read the draft, and replace every practitioner review placeholder.
4. Save. Do not publish while this inventory says clinical review is pending.
5. Publish only after the product owner has a record of clinical review outside this file. The product’s Publish action does not require that record. The safeguard is operational, not a new status in the database.
6. A clinic sees the template only when it is active, the latest revision is published, and one of the clinic’s sites stores that service category. A site cannot gain a new specialty through registration, operator Create clinic, or the staff service form while `commerciallySelectable` is false. A direct database write can store the category. That path is for an authorised test or a later backfill, not for onboarding.

## Marketing

The four landing pages keep the text pathway panel. A phone screenshot of unreviewed clinical text is not a public asset. Specialty Open Graph images are brand cards at 1200×630. They name the specialty and do not show clinical instructions, a template list, or an accreditation. The pages still return 404 while `publiclyMarketed` is false, so those images are not the public share cards until a later release. An operator SEO override can still replace the image path.

## Accessibility follow-up

Patient pages allow browser zoom. There is no `maximum-scale` lock. Heading order follows the guide sections. This phase does not add a low-vision theme. Small meta labels in the patient stylesheet, including rules at `0.74rem`, are a separate readability review. They were not changed here because a global type change is wider than these eight drafts.

## Phase 4 launch checklist

Do not start Phase 4 from this change.

- A named clinical reviewer for each candidate, with the outstanding questions above answered and the placeholders replaced.
- Product-owner acceptance that technical validation is not that review.
- A decision to publish, made in Operator Templates, on a database that is meant to hold the draft.
- Confirmation that `demodental` was not given the four new specialties.
- A separate decision for `commerciallySelectable` and another for `publiclyMarketed`.
- Production QA of an unpublished draft before any flag is turned on.
- Replacement of the text pathway with a reviewed product preview, if the public page should show a phone.
- Recheck of the Open Graph cards against the final public claim.
- No production Neon access and no production import until that list is accepted.
