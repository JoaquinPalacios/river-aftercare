import Link from "next/link";
import type { ReactNode } from "react";

import { MarketingPrimaryLink } from "@/app/(marketing)/components/marketing-primary-link";
import { marketingRegistrationOffer } from "@/lib/marketing/registration-offer";

import styles from "../marketing.module.css";

/**
 * While registration is off, the assisted action stays primary.
 * While it is on, `commercial` becomes the primary and the assisted action
 * stays as the alternative. A single-button close keeps `.closingCtaAction`.
 */
export function MarketingAssistedClose({
  primaryLabel,
  primaryHref = "/contact",
  secondary,
  commercial,
  commercialAction,
}: {
  primaryLabel: string;
  primaryHref?: string;
  secondary?: { href: string; label: string };
  commercial?: { href: string; label: string };
  commercialAction?: ReactNode;
}) {
  const registration = marketingRegistrationOffer();
  const productLed = registration.enabled && commercial;

  if (productLed) {
    return (
      <div className={styles.verticalCtaActions}>
        {commercialAction ?? (
          <MarketingPrimaryLink href={commercial.href}>
            {commercial.label}
          </MarketingPrimaryLink>
        )}
        <Link
          className={`${styles.textLink} ${styles.verticalCtaSecondary}`}
          href={primaryHref}
        >
          {primaryLabel}
        </Link>
      </div>
    );
  }

  return (
    <div
      className={
        secondary ? styles.verticalCtaActions : styles.closingCtaAction
      }
    >
      <MarketingPrimaryLink href={primaryHref}>
        {primaryLabel}
      </MarketingPrimaryLink>
      {secondary ? (
        <Link
          className={`${styles.textLink} ${styles.verticalCtaSecondary}`}
          href={secondary.href}
        >
          {secondary.label}
        </Link>
      ) : null}
    </div>
  );
}
