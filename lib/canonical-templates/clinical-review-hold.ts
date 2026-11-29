/**
 * Publication hold for the Phase 3 specialty-expansion candidates.
 *
 * This is not a clinical approval record. A slug stays here until the product
 * owner removes it in code after a separate clinical review. Clearing
 * placeholder text, validating JSON, or importing a draft does not lift the
 * hold and does not mean the template is clinically approved.
 *
 * Existing templates are absent from this list, so their publication rules
 * stay as they are. Duplicate copies only the latest published revision, and
 * these slugs cannot be published, so they cannot be duplicated into a new
 * slug through that action. Draft save and canonical import update the
 * revision body. They do not change the stored slug. Operator metadata
 * refuses a rename while the current slug is on this list.
 *
 * Lifting a slug requires completed clinical content, no unresolved
 * practitioner placeholders, a documented review by an appropriately
 * qualified clinician, the exact content version that was reviewed, and
 * explicit product-owner authorisation. The engineering change that removes
 * the slug is reviewed separately. Technical validation is not that approval.
 * An operator can still create a different template under a new slug. That
 * new identifier is outside this interim hold.
 */
export const CLINICAL_REVIEW_HOLD_SLUGS = [
  "oral-soft-tissue-biopsy",
  "dental-implant-surgery",
  "ingrown-toenail-procedure",
  "orthotic-home-care",
  "punch-biopsy-skin-lesion",
  "skin-lesion-excision",
  "cataract-surgery-recovery",
  "minor-eyelid-procedure",
] as const;

const HOLD_SLUGS = new Set<string>(CLINICAL_REVIEW_HOLD_SLUGS);

export function isClinicalReviewHoldSlug(slug: string): boolean {
  return HOLD_SLUGS.has(slug);
}

export function clinicalReviewHoldPublishMessage(slug: string): string {
  return `Publishing “${slug}” is refused. It is an unreviewed specialty-expansion candidate. Clearing placeholders does not lift this hold, and removing the slug from the hold list is not clinical approval.`;
}

export function clinicalReviewHoldRemoteImportMessage(slug: string): string {
  return `Remote import of “${slug}” is refused. It is an unreviewed specialty-expansion candidate. A local draft import can still be used for private preview. Import does not publish, and it does not record clinical approval.`;
}

export const CLINICAL_REVIEW_HOLD_NOTICE =
  "Clinical review hold: this slug cannot be published, and it cannot be imported to a remote or production database. The hold is not a clinical approval record.";
