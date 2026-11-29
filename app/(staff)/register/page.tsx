import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { OnboardingAssistance } from "@/app/(staff)/components/onboarding-assistance";
import { StaffAuthShell } from "@/app/(staff)/components/staff-auth-shell";
import { RegisterForm } from "@/app/(staff)/register/register-form";
import { PRODUCT_NAME } from "@/lib/branding/product-name";
import { isRegistrationEnabled } from "@/lib/auth/registration-flag";
import { registrationSelectionFromSearch } from "@/lib/marketing/registration-selection";
import { getTurnstileSiteKey } from "@/lib/marketing/contact-config";
import {
  marketingContactHref,
  marketingPublicLinks,
} from "@/lib/marketing/public-links";
import { PRIVATE_ROBOTS } from "@/lib/seo/robots-policy";
import { getRootDomain } from "@/lib/tenancy/root-domain";

export const metadata: Metadata = {
  title: `Register · ${PRODUCT_NAME}`,
  description: `Register a clinic on ${PRODUCT_NAME}.`,
  robots: PRIVATE_ROBOTS,
};

function documentHref(homeHref: string, path: "terms" | "privacy"): string {
  const home = homeHref.endsWith("/") ? homeHref : `${homeHref}/`;
  return new URL(path, home).href;
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{
    plan?: string | string[];
    interval?: string | string[];
  }>;
}) {
  if (!isRegistrationEnabled()) {
    notFound();
  }

  const selection = registrationSelectionFromSearch(await searchParams);
  const links = await marketingPublicLinks();
  const contactHref = marketingContactHref(links);

  return (
    <StaffAuthShell
      width="subscription"
      title="Get started with River Aftercare"
      description="Create your clinic workspace and deliver better patient aftercare."
      backHref="/login"
      backLabel="Back to sign in"
    >
      <RegisterForm
        turnstileSiteKey={getTurnstileSiteKey()}
        termsHref={documentHref(links.homeHref, "terms")}
        privacyHref={documentHref(links.homeHref, "privacy")}
        slugHost={getRootDomain()}
        initialPlan={selection.plan}
        initialInterval={selection.interval}
      />
      <OnboardingAssistance stage="registration" contactHref={contactHref} />
    </StaffAuthShell>
  );
}
