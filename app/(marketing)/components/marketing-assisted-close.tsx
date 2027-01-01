import Link from "next/link";
import type { ReactNode } from "react";

import { MarketingPrimaryLink } from "@/app/(marketing)/components/marketing-primary-link";
import { marketingRegistrationOffer } from "@/lib/marketing/registration-offer";
import { knownCommercialLinkAnalytics } from "@/lib/telemetry/google-tag-manager/attributes";

import styles from "../marketing.module.css";

/**
 * While registration is off, the assisted action stays primary.
 * While it is on, `commercial` is the only required action. `productAlternate`
 * is an existing product example or in-page explanation, never a sales enquiry.
 * A single-button close keeps `.closingCtaAction`.
 */
export function MarketingAssistedClose({
  primaryLabel,
  primaryHref = "/contact",
  secondary,
  commercial,
  commercialAction,
  commercialExtra,
  productAlternate,
}: {
  primaryLabel: string;
  primaryHref?: string;
  secondary?: { href: string; label: string };
  commercial?: { href: string; label: string };
  commercialAction?: ReactNode;
  commercialExtra?: ReactNode;
  productAlternate?: { href: string; label: string; external?: boolean };
}) {
  const registration = marketingRegistrationOffer();
  const productLed = registration.enabled && commercial;

  if (productLed) {
    const alternate = productAlternate ? (
      productAlternate.external ? (
        <a
          className={`${styles.textLink} ${styles.verticalCtaSecondary}`}
          href={productAlternate.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {productAlternate.label}
        </a>
      ) : (
        <Link
          className={`${styles.textLink} ${styles.verticalCtaSecondary}`}
          href={productAlternate.href}
        >
          {productAlternate.label}
        </Link>
      )
    ) : null;
    return (
      <div
        className={
          alternate || commercialExtra
            ? styles.verticalCtaActions
            : styles.closingCtaAction
        }
      >
        {commercialAction ?? (
          <MarketingPrimaryLink
            href={commercial.href}
            {...knownCommercialLinkAnalytics(
              commercial.href,
              commercial.label,
              "close"
            )}
          >
            {commercial.label}
          </MarketingPrimaryLink>
        )}
        {alternate}
        {commercialExtra}
      </div>
    );
  }

  return (
    <div
      className={
        secondary ? styles.verticalCtaActions : styles.closingCtaAction
      }
    >
      <MarketingPrimaryLink
        href={primaryHref}
        {...knownCommercialLinkAnalytics(primaryHref, primaryLabel, "close")}
      >
        {primaryLabel}
      </MarketingPrimaryLink>
      {secondary ? (
        <Link
          className={`${styles.textLink} ${styles.verticalCtaSecondary}`}
          href={secondary.href}
          {...knownCommercialLinkAnalytics(
            secondary.href,
            secondary.label,
            "close"
          )}
        >
          {secondary.label}
        </Link>
      ) : null}
    </div>
  );
}
