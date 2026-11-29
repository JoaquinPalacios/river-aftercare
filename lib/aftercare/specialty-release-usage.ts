import "server-only";

import type { Prisma, PrismaClient } from "@prisma/client";

import { APPENDED_SERVICE_CATEGORIES } from "@/lib/aftercare/service-category";

type UsageDb = Prisma.TransactionClient | PrismaClient;

export interface AppendedSpecialtyUsage {
  siteAssociations: number;
  canonicalTemplates: number;
  practiceGuides: number;
  registrationIntents: number;
}

/**
 * Read-only count of rows that store an enum value added by
 * `20261129120000_add_practice_specialty_categories`.
 * Any non-zero count means the previous application SHA cannot read those rows.
 */
export async function countAppendedSpecialtyUsage(
  db: UsageDb
): Promise<AppendedSpecialtyUsage> {
  const categories = [...APPENDED_SERVICE_CATEGORIES];
  const siteAssociations = await db.clinicSiteServiceCategory.count({
    where: { serviceCategory: { in: categories } },
  });
  const canonicalTemplates = await db.guideTemplate.count({
    where: { serviceCategory: { in: categories } },
  });
  const practiceGuides = await db.practiceGuide.count({
    where: { serviceCategory: { in: categories } },
  });
  const registrationIntents = await db.clinicRegistrationIntent.count({
    where: { serviceCategories: { hasSome: categories } },
  });
  return {
    siteAssociations,
    canonicalTemplates,
    practiceGuides,
    registrationIntents,
  };
}
