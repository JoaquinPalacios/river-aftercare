import Link from "next/link";

import { MarketingPrimaryAnchor } from "@/app/(marketing)/components/marketing-primary-anchor";
import { MarketingPrimaryLink } from "@/app/(marketing)/components/marketing-primary-link";
import {
  knownCommercialLinkAnalytics,
  selectPlanAnalytics,
  talkToUsAnalytics,
} from "@/lib/telemetry/google-tag-manager/attributes";

import styles from "../marketing.module.css";

function isStaffHref(href: string): boolean {
  return href.startsWith("http://") || href.startsWith("https://");
}

export function MarketingPlanCta({
  href,
  label,
  recommended,
  planId,
  interval,
  onSelect,
}: {
  href: string;
  label: string;
  recommended: boolean;
  planId?: string;
  interval?: string;
  onSelect?: () => void;
}) {
  const selection =
    planId && interval
      ? { "data-plan-selection": planId, "data-billing-interval": interval }
      : {};
  const analytics =
    (planId === "essential" || planId === "practice") &&
    (interval === "monthly" || interval === "yearly")
      ? selectPlanAnalytics(planId, interval)
      : label === "Talk to us" && href === "/contact"
        ? talkToUsAnalytics()
        : knownCommercialLinkAnalytics(href, label, "pricing_card");

  if (recommended) {
    return isStaffHref(href) ? (
      <MarketingPrimaryAnchor
        className={styles.planCta}
        href={href}
        onClick={onSelect}
        {...selection}
        {...analytics}
      >
        {label}
      </MarketingPrimaryAnchor>
    ) : (
      <MarketingPrimaryLink
        className={styles.planCta}
        href={href}
        onClick={onSelect}
        {...selection}
        {...analytics}
      >
        {label}
      </MarketingPrimaryLink>
    );
  }

  const className = `${styles.button} ${styles.secondary} ${styles.planCta}`;
  return isStaffHref(href) ? (
    <a
      className={className}
      href={href}
      onClick={onSelect}
      {...selection}
      {...analytics}
    >
      {label}
    </a>
  ) : (
    <Link
      className={className}
      href={href}
      onClick={onSelect}
      {...selection}
      {...analytics}
    >
      {label}
    </Link>
  );
}
