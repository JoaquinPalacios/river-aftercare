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
  if (!isPublicClinicVerticalPath("/podiatry")) {
    return { robots: { index: false, follow: false } };
  }
  return generateMarketingMetadata("/podiatry");
}

export default async function MarketingPodiatryPage() {
  if (!isPublicClinicVerticalPath("/podiatry")) {
    notFound();
  }
  const { staffHref, demoHref } = marketingConfiguredPublicLinks();
  const jsonLd = await loadMarketingJsonLd("/podiatry");

  return (
    <MarketingVerticalLanding
      content={VERTICAL_LANDINGS["/podiatry"]}
      staffHref={staffHref}
      demoHref={demoHref}
      jsonLd={jsonLd}
    />
  );
}
