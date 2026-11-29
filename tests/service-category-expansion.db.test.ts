import "dotenv/config";

import { type PrismaClient, type ServiceCategory } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";

import { createCustomPracticeGuide } from "@/lib/clinic-portal/create-practice-guide";
import { ClinicPortalError } from "@/lib/clinic-portal/errors";
import { listCanonicalGuideTemplates } from "@/lib/clinic-portal/list-canonical-templates";
import { loadPracticeGuideEditor } from "@/lib/clinic-portal/load-practice-guide-editor";
import { publishPracticeGuide } from "@/lib/clinic-portal/publish-practice-guide";
import { ensurePrimarySiteForClinic } from "@/lib/clinics/primary-site-location.mjs";
import { listAccountServiceCategories } from "@/lib/clinics/site-service-categories";
import { isLocalDevelopmentDatabase } from "@/lib/dev/database-target";
import { getPrisma } from "@/lib/prisma";

const PREFIX = "spx8a1";
const local = isLocalDevelopmentDatabase(process.env.DATABASE_URL);
const describeDb = local ? describe : describe.skip;

describeDb("platform specialties in the database", () => {
  let prisma: PrismaClient | null = null;

  function db(): PrismaClient {
    if (!prisma) {
      throw new Error("Prisma is not connected.");
    }
    return prisma;
  }

  async function cleanup() {
    await db().clinic.deleteMany({
      where: { id: { startsWith: `${PREFIX}_` } },
    });
    await db().user.deleteMany({
      where: { id: { startsWith: `${PREFIX}_` } },
    });
  }

  afterAll(async () => {
    if (!prisma) {
      return;
    }
    await cleanup();
  });

  async function createAccount(key: string, plan: "PRACTICE" | "GROUP") {
    const clinicId = `${PREFIX}_${key}`;
    const userId = `${PREFIX}_user_${key}`;
    await db().user.create({
      data: {
        id: userId,
        email: `${key}@specialty.example.test`,
        name: key,
      },
    });
    await db().clinic.create({
      data: {
        id: clinicId,
        name: key,
        slug: `${PREFIX}-${key}`,
        profile: { create: { displayName: key } },
        memberships: { create: { userId, role: "ADMIN" } },
        entitlement: {
          create: {
            commercialPlan: plan,
            billingInterval: "MONTHLY",
            billingStatus: "ACTIVE",
            entitlementStatus: "ACTIVE",
            siteAllowance: 2,
            locationAllowance: 2,
          },
        },
      },
    });
    await ensurePrimarySiteForClinic(db(), clinicId);
    const site = await db().clinicSite.findFirstOrThrow({
      where: { clinicId, isPrimary: true },
    });
    return { clinicId, userId, siteId: site.id };
  }

  it("stores a new specialty on a Practice site and a Group site, then publishes only inside that account", async () => {
    prisma = getPrisma();
    await cleanup();
    const practice = await createAccount("practice", "PRACTICE");
    const group = await createAccount("group", "GROUP");

    await db().clinicSiteServiceCategory.createMany({
      data: (["DENTAL", "ORAL_SURGERY"] as const).map((serviceCategory) => ({
        clinicSiteId: practice.siteId,
        clinicId: practice.clinicId,
        serviceCategory,
      })),
    });
    await db().clinicSite.create({
      data: {
        clinicId: practice.clinicId,
        name: "Foot and skin rooms",
        slug: `${PREFIX}-rooms`,
        displayName: "Foot and skin rooms",
        active: true,
        isPrimary: false,
        serviceCategories: {
          create: (["PODIATRY", "DERMATOLOGY", "OPHTHALMOLOGY"] as const).map(
            (serviceCategory: ServiceCategory) => ({
              serviceCategory,
            })
          ),
        },
        locations: {
          create: {
            name: "Procedure rooms",
            displayName: "Procedure rooms",
            slug: null,
            isPrimary: true,
            servesSiteRoot: true,
            active: true,
          },
        },
      },
    });

    await expect(
      listAccountServiceCategories(db(), practice.clinicId)
    ).resolves.toEqual([
      "DENTAL",
      "ORAL_SURGERY",
      "PODIATRY",
      "DERMATOLOGY",
      "OPHTHALMOLOGY",
    ]);

    const listed = await listCanonicalGuideTemplates(practice.clinicId);
    const listedCategories = listed.templates.map(
      (template) => template.serviceCategory
    );
    expect(listedCategories).not.toContain("ORAL_SURGERY");
    expect(listedCategories).not.toContain("PODIATRY");
    expect(listedCategories).not.toContain("DERMATOLOGY");
    expect(listedCategories).not.toContain("OPHTHALMOLOGY");
    expect(listedCategories).not.toContain("PHYSIOTHERAPY");
    expect(listedCategories).not.toContain("CHIROPRACTIC");
    expect(listedCategories).not.toContain("COSMETIC_AESTHETIC");

    await expect(
      createCustomPracticeGuide({
        clinicId: practice.clinicId,
        actorUserId: practice.userId,
        values: {
          title: "Not this account",
          publicSlug: "not-this-account",
          serviceCategory: "PHYSIOTHERAPY",
        },
      })
    ).rejects.toMatchObject({
      message: "Choose a service this account's sites provide.",
      code: "invalid",
    });

    const created = await createCustomPracticeGuide({
      clinicId: practice.clinicId,
      actorUserId: practice.userId,
      values: {
        title: "After oral surgery",
        publicSlug: "after-oral-surgery",
        serviceCategory: "ORAL_SURGERY",
      },
    });
    const published = await publishPracticeGuide({
      clinicId: practice.clinicId,
      actorUserId: practice.userId,
      guideId: created.id,
    });
    expect(published.version).toBe(1);

    const stored = await db().practiceGuide.findFirstOrThrow({
      where: { id: created.id, clinicId: practice.clinicId },
    });
    expect(stored.serviceCategory).toBe("ORAL_SURGERY");
    expect(stored.status).toBe("PUBLISHED");
    const placement = await db().practiceGuidePlacement.findFirstOrThrow({
      where: { practiceGuideId: created.id, clinicId: practice.clinicId },
    });
    expect(placement.isEnabled).toBe(true);

    await expect(
      loadPracticeGuideEditor({
        clinicId: group.clinicId,
        guideId: created.id,
      })
    ).rejects.toBeInstanceOf(ClinicPortalError);

    await db().clinicSiteServiceCategory.create({
      data: {
        clinicSiteId: group.siteId,
        clinicId: group.clinicId,
        serviceCategory: "OPHTHALMOLOGY",
      },
    });
    await expect(
      listAccountServiceCategories(db(), group.clinicId)
    ).resolves.toEqual(["OPHTHALMOLOGY"]);
    const groupGuide = await createCustomPracticeGuide({
      clinicId: group.clinicId,
      actorUserId: group.userId,
      values: {
        title: "After an eye procedure",
        publicSlug: "after-eye-procedure",
        serviceCategory: "OPHTHALMOLOGY",
      },
    });
    expect(groupGuide.id).not.toBe(created.id);
  });
});
