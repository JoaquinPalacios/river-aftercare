import Link from "next/link";
import { notFound } from "next/navigation";

import { MarketingShell } from "@/app/(marketing)/components/marketing-shell";
import { ALL_CLINIC_VERTICAL_PATHS } from "@/lib/marketing/clinic-verticals";
import { marketingConfiguredPublicLinks } from "@/lib/marketing/configured-public-links";
import { marketingSpecialtyPreviewEnabled } from "@/lib/marketing/specialty-release";

import styles from "../../marketing.module.css";

export const dynamic = "error";

const PREVIEW_LINKS = [
  { href: "/specialty-preview/home", label: "Homepage" },
  { href: "/specialty-preview/clinics", label: "Clinics hub" },
  ...ALL_CLINIC_VERTICAL_PATHS.map((path) => ({
    href: `/specialty-preview${path}`,
    label: path,
  })),
];

export default function SpecialtyMarketingPreviewIndex() {
  if (!marketingSpecialtyPreviewEnabled()) {
    notFound();
  }
  const { staffHref } = marketingConfiguredPublicLinks();

  return (
    <MarketingShell
      currentPath="/"
      staffHref={staffHref}
      releaseView="platform"
    >
      <main className={styles.band}>
        <div className={styles.inner}>
          <h1>Specialty marketing preview</h1>
          <p className={styles.copy}>
            Local inspection only. These routes stay unavailable in production,
            and they do not publish a specialty.
          </p>
          <ul>
            {PREVIEW_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </MarketingShell>
  );
}
