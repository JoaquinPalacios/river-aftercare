/**
 * Shared launch legal status. Public `/terms` copy is the owner-approved
 * 28 November 2026 wording. Public `/privacy` copy is the owner-approved
 * 11 December 2026 wording. Both are published without a draft banner.
 * Acceptance versions stay on the document dates below. This status does not
 * rewrite stored `LegalAcceptance` rows.
 */
export const LEGAL_DOCUMENT_STATUS = "OWNER_APPROVED";

export const LEGAL_LAST_UPDATED_ISO = "2026-09-17";

export const PRIVACY_LAST_UPDATED_ISO = "2026-12-11";

export const TERMS_LAST_UPDATED_ISO = "2026-11-28";

/**
 * Stable Terms version recorded when a clinic administrator accepts the
 * contract before Checkout. This is the document's last-updated ISO date,
 * not rendered prose.
 */
export const TERMS_ACCEPTANCE_VERSION = TERMS_LAST_UPDATED_ISO;

/**
 * Stable Privacy version acknowledged at the same time. Acknowledgement is
 * not a claim that consent is the sole basis for privacy processing.
 */
export const PRIVACY_ACKNOWLEDGEMENT_VERSION = PRIVACY_LAST_UPDATED_ISO;

export const LEGAL_ABN = "32 671 297 130";

export const LEGAL_PUBLIC_LOCATION =
  "Tweed Heads South, New South Wales, Australia";

export const LEGAL_GOVERNING_LAW = "New South Wales, Australia";

export const LEGAL_OPERATOR_PERSON_NAME = "Pedro Joaquin Palacios";

export const LEGAL_PRIVACY_EMAIL = "admin@riveraftercare.com.au";

export const LEGAL_PLACEHOLDERS = {
  legalEntityName: "[FULL LEGAL NAME]",
  privacyEmail: "[PRIVACY EMAIL]",
} as const;

export function formatLegalLastUpdated(
  isoDate: string = LEGAL_LAST_UPDATED_ISO
): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) {
    return isoDate;
  }

  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}
