# Clinical review pending

These eight JSON files are Phase 3 candidates for Oral surgery, Podiatry, Dermatology, and Ophthalmology. They use the existing canonical import schema. They are draft payloads for private preview. They are not approved clinical instructions.

A local `--apply` can create a DRAFT so an operator can read it. Publish refuses every slug in this directory, including bulk publish, even after placeholder text is removed. Remote and production `--apply` refuses the same slugs before any write. Clearing placeholders, a successful validation, or a local import does not lift the hold and does not mean the template is clinically approved. Removing a slug from `CLINICAL_REVIEW_HOLD_SLUGS` is an engineering change, not a clinical approval record.

`commerciallySelectable` and `publiclyMarketed` stay false for the four new specialties.

Inventory: [docs/product/CLINICAL-TEMPLATE-CANDIDATES.md](../../docs/product/CLINICAL-TEMPLATE-CANDIDATES.md).
