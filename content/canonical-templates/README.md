# Canonical template drafts

This directory holds River Aftercare canonical template JSON for controlled review.

The eight files here are Phase 3 candidates for Oral surgery, Podiatry, Dermatology, and Ophthalmology. They are draft import payloads. They are not approved clinical instructions, and they are not a seed catalogue.

Import creates or updates a DRAFT revision only. It cannot publish. Clinics and patients do not see a draft because the repository is deployed. An operator still has to import, then publish in Operator Templates. Do not run that import against production, and do not publish these drafts, until the clinical review recorded in [the candidate inventory](../../docs/product/CLINICAL-TEMPLATE-CANDIDATES.md) is complete.

`commerciallySelectable` and `publiclyMarketed` stay false for the four new specialties. These files do not change either flag.

The synthetic import example remains at `fixtures/canonical-template-import/example-physio.json`.

Import instructions: [docs/development/CANONICAL-TEMPLATE-IMPORT.md](../../docs/development/CANONICAL-TEMPLATE-IMPORT.md).
