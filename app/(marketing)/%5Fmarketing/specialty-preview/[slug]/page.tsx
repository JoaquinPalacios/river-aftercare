import { notFound } from "next/navigation";

import { MarketingVerticalLanding } from "@/app/(marketing)/components/marketing-vertical-landing";
import MarketingClinicsPage from "@/app/(marketing)/%5Fmarketing/clinics/page";
import MarketingHomePage from "@/app/(marketing)/%5Fmarketing/page";
import {
  ALL_CLINIC_VERTICAL_PATHS,
  isClinicVerticalPath,
} from "@/lib/marketing/clinic-verticals";
import { marketingConfiguredPublicLinks } from "@/lib/marketing/configured-public-links";
import { marketingSpecialtyPreviewEnabled } from "@/lib/marketing/specialty-release";
import { VERTICAL_LANDINGS } from "@/lib/marketing/vertical-landing";
import { loadMarketingJsonLd } from "@/lib/seo/marketing-page";

export const dynamic = "error";

export function generateStaticParams() {
  return [
    { slug: "home" },
    { slug: "clinics" },
    ...ALL_CLINIC_VERTICAL_PATHS.map((path) => ({
      slug: path.slice(1),
    })),
  ];
}

export default async function SpecialtyMarketingPreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  if (!marketingSpecialtyPreviewEnabled()) {
    notFound();
  }
  const { slug } = await params;
  if (slug === "home") {
    return <MarketingHomePage releaseView="platform" />;
  }
  if (slug === "clinics") {
    return <MarketingClinicsPage releaseView="platform" />;
  }

  const path = `/${slug}`;
  if (!isClinicVerticalPath(path)) {
    notFound();
  }
  const { staffHref, demoHref } = marketingConfiguredPublicLinks();
  const jsonLd = await loadMarketingJsonLd(path);

  return (
    <MarketingVerticalLanding
      content={VERTICAL_LANDINGS[path]}
      staffHref={staffHref}
      demoHref={demoHref}
      jsonLd={jsonLd}
      releaseView="platform"
    />
  );
}
