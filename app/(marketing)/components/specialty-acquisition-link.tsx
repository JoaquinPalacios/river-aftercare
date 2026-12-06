import type { ReactNode } from "react";

import { MarketingPrimaryLink } from "@/app/(marketing)/components/marketing-primary-link";
import { knownCommercialLinkAnalytics } from "@/lib/telemetry/google-tag-manager/attributes";
import type { CtaLocation } from "@/lib/telemetry/google-tag-manager/contract";

export const ORIGINATING_SPECIALTY_ATTRIBUTE = "data-originating-specialty";

/**
 * View plans from a specialty landing page. The click is recorded by the
 * existing marketing experience. An unavailable specialty is ignored later.
 */
export function SpecialtyAcquisitionLink({
  specialty,
  href,
  children,
  ctaLocation = "hero",
}: {
  specialty: string;
  href: string;
  children: ReactNode;
  ctaLocation?: CtaLocation;
}) {
  const label = typeof children === "string" ? children : "";
  return (
    <MarketingPrimaryLink
      href={href}
      data-originating-specialty={specialty}
      {...knownCommercialLinkAnalytics(href, label, ctaLocation)}
    >
      {children}
    </MarketingPrimaryLink>
  );
}
