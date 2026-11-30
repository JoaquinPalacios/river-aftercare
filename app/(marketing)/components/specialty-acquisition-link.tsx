import type { ReactNode } from "react";

import { MarketingPrimaryLink } from "@/app/(marketing)/components/marketing-primary-link";

export const ORIGINATING_SPECIALTY_ATTRIBUTE = "data-originating-specialty";

/**
 * View plans from a specialty landing page. The click is recorded by the
 * existing marketing experience. An unavailable specialty is ignored later.
 */
export function SpecialtyAcquisitionLink({
  specialty,
  href,
  children,
}: {
  specialty: string;
  href: string;
  children: ReactNode;
}) {
  return (
    <MarketingPrimaryLink href={href} data-originating-specialty={specialty}>
      {children}
    </MarketingPrimaryLink>
  );
}
