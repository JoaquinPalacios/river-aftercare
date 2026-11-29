import { SERVICE_CATEGORY_CATALOGUE } from "@/lib/aftercare/service-category";

/**
 * Public availability of a marketing URL.
 *
 * Specialty paths follow `publiclyMarketed`. Every other marketing path stays
 * available. Operator SEO rows cannot turn this on.
 */
export function isPubliclyServedMarketingPath(path: string): boolean {
  const specialty = SERVICE_CATEGORY_CATALOGUE.find(
    (item) => item.marketingPath === path
  );
  if (!specialty) {
    return true;
  }
  return specialty.publiclyMarketed;
}

/**
 * Local inspection of unreleased specialty pages.
 *
 * Production builds inline `NODE_ENV=production`, so the preview routes stay
 * 404 even if this variable is set on a host. There is no public query bypass.
 */
export function marketingSpecialtyPreviewEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.RIVER_MARKETING_SPECIALTY_PREVIEW === "1"
  );
}
