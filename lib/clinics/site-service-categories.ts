import "server-only";

import type { Prisma, PrismaClient, ServiceCategory } from "@prisma/client";

import {
  isCommerciallySelectableServiceCategory,
  mergeSiteServiceCategoryEdit,
  uniqueServiceCategories,
} from "@/lib/aftercare/service-category";
import { guideServiceMismatchMessage } from "@/lib/aftercare/service-compatibility";
import { ClinicPortalError } from "@/lib/clinic-portal/errors";
import { lockClinicAccountStructure } from "@/lib/entitlements/locks";
import { getPrisma } from "@/lib/prisma";

export const SITE_SERVICE_CATEGORY_UNSUPPORTED_MESSAGE =
  "Choose only supported service categories.";

type CategoryDb = Prisma.TransactionClient | ReturnType<typeof getPrisma>;

async function requireOwnedSite(
  db: CategoryDb,
  clinicId: string,
  siteId: string
) {
  const site = await db.clinicSite.findFirst({
    where: { id: siteId, clinicId },
    select: { id: true, clinicId: true },
  });
  if (!site || site.clinicId !== clinicId) {
    throw new ClinicPortalError("Clinic site not found.", "not_found");
  }
  return site;
}

export async function listAccountServiceCategories(
  db: CategoryDb,
  clinicId: string
): Promise<ServiceCategory[]> {
  const sites = await db.clinicSite.findMany({
    where: { clinicId, active: true },
    select: {
      clinicId: true,
      serviceCategories: { select: { serviceCategory: true } },
    },
  });
  return uniqueServiceCategories(
    sites
      .filter((site) => site.clinicId === clinicId)
      .flatMap((site) =>
        site.serviceCategories.map((row) => row.serviceCategory)
      )
  );
}

async function assertEnabledPlacementsRemainCompatible(
  db: CategoryDb,
  input: {
    clinicId: string;
    clinicSiteId: string;
    serviceCategories: ServiceCategory[];
  }
): Promise<void> {
  const site = await db.clinicSite.findFirst({
    where: { id: input.clinicSiteId, clinicId: input.clinicId },
    select: { id: true, name: true, clinicId: true },
  });
  if (!site || site.clinicId !== input.clinicId) {
    throw new ClinicPortalError("Clinic site not found.", "not_found");
  }
  const placements = await db.practiceGuidePlacement.findMany({
    where: {
      clinicId: input.clinicId,
      isEnabled: true,
      location: { clinicSiteId: site.id, clinicId: input.clinicId },
    },
    select: {
      location: { select: { name: true, clinicId: true } },
      practiceGuide: { select: { serviceCategory: true, clinicId: true } },
    },
  });
  for (const placement of placements) {
    if (
      placement.location.clinicId !== input.clinicId ||
      placement.practiceGuide.clinicId !== input.clinicId
    ) {
      throw new ClinicPortalError("Guide not found.", "not_found");
    }
    const message = guideServiceMismatchMessage({
      guideServiceCategory: placement.practiceGuide.serviceCategory,
      siteServiceCategories: input.serviceCategories,
      locationName: placement.location.name,
      siteName: site.name,
    });
    if (message) {
      throw new ClinicPortalError(message, "conflict");
    }
  }
}

function assertNewAssociationsAreSelectable(
  serviceCategories: readonly ServiceCategory[]
): ServiceCategory[] {
  const categories = uniqueServiceCategories(serviceCategories);
  if (
    categories.some(
      (category) => !isCommerciallySelectableServiceCategory(category)
    )
  ) {
    throw new ClinicPortalError(
      SITE_SERVICE_CATEGORY_UNSUPPORTED_MESSAGE,
      "invalid"
    );
  }
  return categories;
}

/** New clinic and site writes. This does not retain an existing association. */
export function assertCommerciallySelectableServiceCategories(
  serviceCategories: readonly ServiceCategory[]
): ServiceCategory[] {
  return assertNewAssociationsAreSelectable(serviceCategories);
}

async function persistedSiteCategories(
  db: CategoryDb,
  clinicId: string,
  siteId: string
): Promise<ServiceCategory[]> {
  const rows = await db.clinicSiteServiceCategory.findMany({
    where: { clinicSiteId: siteId, clinicId },
    select: { serviceCategory: true, clinicId: true },
  });
  return rows
    .filter((row) => row.clinicId === clinicId)
    .map((row) => row.serviceCategory);
}

/**
 * Replaces the commercially selectable categories on one owned site.
 * Categories already stored and not commercially selectable are read inside
 * this transaction and kept. The submitted list cannot add one.
 */
async function replaceOwnedSiteServiceCategories(
  tx: Prisma.TransactionClient,
  input: {
    clinicId: string;
    siteId: string;
    serviceCategories: readonly ServiceCategory[];
  }
): Promise<void> {
  await lockClinicAccountStructure(tx, input.clinicId);
  const site = await requireOwnedSite(tx, input.clinicId, input.siteId);
  const persisted = await persistedSiteCategories(tx, input.clinicId, site.id);
  const merged = mergeSiteServiceCategoryEdit(
    input.serviceCategories,
    persisted
  );
  if (!merged.ok) {
    throw new ClinicPortalError(
      SITE_SERVICE_CATEGORY_UNSUPPORTED_MESSAGE,
      "invalid"
    );
  }
  await assertEnabledPlacementsRemainCompatible(tx, {
    clinicId: input.clinicId,
    clinicSiteId: site.id,
    serviceCategories: merged.categories,
  });
  await tx.clinicSiteServiceCategory.deleteMany({
    where: { clinicSiteId: site.id, clinicId: input.clinicId },
  });
  if (merged.categories.length === 0) {
    return;
  }
  await tx.clinicSiteServiceCategory.createMany({
    data: merged.categories.map((serviceCategory) => ({
      clinicSiteId: site.id,
      clinicId: input.clinicId,
      serviceCategory,
    })),
  });
}

function isPrismaClient(db: CategoryDb): db is PrismaClient {
  return "$transaction" in db && typeof db.$transaction === "function";
}

export async function replaceClinicSiteServiceCategories(input: {
  clinicId: string;
  siteId: string;
  serviceCategories: ServiceCategory[];
}): Promise<void> {
  await getPrisma().$transaction((tx) =>
    replaceOwnedSiteServiceCategories(tx, input)
  );
}

/** Copies a site's categories onto another site in the destination account. */
export async function copyClinicSiteServiceCategories(
  tx: CategoryDb,
  input: {
    sourceClinicId: string;
    sourceClinicSiteId: string;
    destinationClinicId: string;
    destinationClinicSiteId: string;
  }
): Promise<void> {
  const source = await tx.clinicSite.findFirst({
    where: { id: input.sourceClinicSiteId, clinicId: input.sourceClinicId },
    select: {
      clinicId: true,
      serviceCategories: { select: { serviceCategory: true } },
    },
  });
  if (!source || source.clinicId !== input.sourceClinicId) {
    throw new ClinicPortalError("Clinic site not found.", "not_found");
  }
  const destination = await tx.clinicSite.findFirst({
    where: {
      id: input.destinationClinicSiteId,
      clinicId: input.destinationClinicId,
    },
    select: { id: true, clinicId: true },
  });
  if (!destination || destination.clinicId !== input.destinationClinicId) {
    throw new ClinicPortalError("Clinic site not found.", "not_found");
  }
  if (source.serviceCategories.length === 0) {
    return;
  }
  await tx.clinicSiteServiceCategory.createMany({
    data: source.serviceCategories.map((row) => ({
      clinicSiteId: destination.id,
      clinicId: input.destinationClinicId,
      serviceCategory: row.serviceCategory,
    })),
    skipDuplicates: true,
  });
}

async function assignPrimarySiteServiceCategoriesInTransaction(
  tx: Prisma.TransactionClient,
  clinicId: string,
  serviceCategories: readonly ServiceCategory[]
): Promise<void> {
  const site = await tx.clinicSite.findFirst({
    where: { clinicId, isPrimary: true },
    select: { id: true, clinicId: true },
  });
  if (!site || site.clinicId !== clinicId) {
    throw new ClinicPortalError("Clinic site not found.", "not_found");
  }
  await replaceOwnedSiteServiceCategories(tx, {
    clinicId,
    siteId: site.id,
    serviceCategories,
  });
}

export async function assignPrimarySiteServiceCategories(
  db: CategoryDb,
  clinicId: string,
  serviceCategories: ServiceCategory[]
): Promise<void> {
  if (isPrismaClient(db)) {
    await db.$transaction((tx) =>
      assignPrimarySiteServiceCategoriesInTransaction(
        tx,
        clinicId,
        serviceCategories
      )
    );
    return;
  }
  await assignPrimarySiteServiceCategoriesInTransaction(
    db,
    clinicId,
    serviceCategories
  );
}
