import { notFound } from "next/navigation";

import { MarketingVerticalLanding } from "@/app/(marketing)/components/marketing-vertical-landing";
import { isPublicClinicVerticalPath } from "@/lib/marketing/clinic-verticals";
import { marketingConfiguredPublicLinks } from "@/lib/marketing/configured-public-links";
import { VERTICAL_LANDINGS } from "@/lib/marketing/vertical-landing";
import {
  generateMarketingMetadata,
  loadMarketingJsonLd,
} from "@/lib/seo/marketing-page";

export const dynamic = "error";

export async function generateMetadata() {
  if (!isPublicClinicVerticalPath("/oral-surgery")) {
    return { robots: { index: false, follow: false } };
  }
  return generateMarketingMetadata("/oral-surgery");
}

export default async function MarketingOralSurgeryPage() {
  if (!isPublicClinicVerticalPath("/oral-surgery")) {
    notFound();
  }
  const { staffHref, demoHref } = marketingConfiguredPublicLinks();
  const jsonLd = await loadMarketingJsonLd("/oral-surgery");

  return (
    <MarketingVerticalLanding
      content={VERTICAL_LANDINGS["/oral-surgery"]}
      staffHref={staffHref}
      demoHref={demoHref}
      jsonLd={jsonLd}
    />
  );
}
