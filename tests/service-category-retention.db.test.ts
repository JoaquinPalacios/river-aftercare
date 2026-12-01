import "dotenv/config";

import { GuideRevisionStatus, type PrismaClient } from "@prisma/client";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";

import { uniqueServiceCategories } from "@/lib/aftercare/service-category";
import { applyServiceCategoryFlags } from "./helpers/service-category-flag-fixture";
import { countAppendedSpecialtyUsage } from "@/lib/aftercare/specialty-release-usage";
import { DUMMY_PASSWORD_HASH } from "@/lib/auth/password";
import { createCustomPracticeGuide } from "@/lib/clinic-portal/create-practice-guide";
import { listCanonicalGuideTemplates } from "@/lib/clinic-portal/list-canonical-templates";
import { publishPracticeGuide } from "@/lib/clinic-portal/publish-practice-guide";
import { insertAssistedClinicGraph } from "@/lib/clinics/assisted-clinic-graph";
import { ensurePrimarySiteForClinic } from "@/lib/clinics/primary-site-location.mjs";
import { createClinicSiteWithRootLocation } from "@/lib/clinics/site-location-mutations";
import type { CreateSiteInput } from "@/lib/clinics/site-location-schemas";
import {
  assignPrimarySiteServiceCategories,
  copyClinicSiteServiceCategories,
  listAccountServiceCategories,
  replaceClinicSiteServiceCategories,
} from "@/lib/clinics/site-service-categories";
import { isLocalDevelopmentDatabase } from "@/lib/dev/database-target";
import {
  clinicAccountStructureLockKey,
  lockClinicAccountStructure,
} from "@/lib/entitlements/locks";
import { getPrisma } from "@/lib/prisma";

const PREFIX = "spret1";
const local = isLocalDevelopmentDatabase(process.env.DATABASE_URL);
const describeDb = local ? describe : describe.skip;

function deferred() {
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describeDb(
  "persisted specialties survive a commercial-selection change",
  () => {
    let restoreFlags = () => undefined as void;
    beforeEach(() => {
      restoreFlags = applyServiceCategoryFlags("OPHTHALMOLOGY", {
        commerciallySelectable: false,
        publiclyMarketed: false,
      });
    });
    afterEach(() => {
      restoreFlags();
    });

    let prisma: PrismaClient | null = null;

    function db(): PrismaClient {
      if (!prisma) {
        throw new Error("Prisma is not connected.");
      }
      return prisma;
    }

    async function cleanup() {
      await db().guideTemplate.deleteMany({
        where: { id: { startsWith: `${PREFIX}_` } },
      });
      await db().clinicRegistrationIntent.deleteMany({
        where: { email: { startsWith: `${PREFIX}-` } },
      });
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

    async function createAccount(
      key: string,
      plan: "PRACTICE" | "GROUP" = "PRACTICE"
    ) {
      const clinicId = `${PREFIX}_${key}`;
      const userId = `${PREFIX}_user_${key}`;
      await db().user.create({
        data: {
          id: userId,
          email: `${PREFIX}-${key}@specialty.example.test`,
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
              siteAllowance: 3,
              locationAllowance: 3,
            },
          },
        },
      });
      await ensurePrimarySiteForClinic(db(), clinicId);
      const site = await db().clinicSite.findFirstOrThrow({
        where: { clinicId, isPrimary: true },
        include: { locations: true },
      });
      return { clinicId, userId, site };
    }

    async function categoriesOf(siteId: string) {
      const rows = await db().clinicSiteServiceCategory.findMany({
        where: { clinicSiteId: siteId },
        select: { serviceCategory: true, clinicId: true },
      });
      const clinicId = rows[0]?.clinicId;
      return uniqueServiceCategories(
        rows.map((row) => row.serviceCategory)
      ).map((serviceCategory) => ({
        serviceCategory,
        clinicId:
          rows.find((row) => row.serviceCategory === serviceCategory)
            ?.clinicId ?? clinicId,
      }));
    }

    it("rejects a newly submitted unavailable specialty and keeps an existing one", async () => {
      prisma = getPrisma();
      await cleanup();
      const practice = await createAccount("practice");
      const other = await createAccount("other");
      await db().clinicSiteServiceCategory.createMany({
        data: [
          {
            clinicSiteId: practice.site.id,
            clinicId: practice.clinicId,
            serviceCategory: "DENTAL",
          },
          {
            clinicSiteId: practice.site.id,
            clinicId: practice.clinicId,
            serviceCategory: "OPHTHALMOLOGY",
          },
        ],
      });

      await expect(
        replaceClinicSiteServiceCategories({
          clinicId: practice.clinicId,
          siteId: practice.site.id,
          serviceCategories: ["DENTAL", "OPHTHALMOLOGY"],
        })
      ).rejects.toMatchObject({
        code: "invalid",
        message: "Choose only supported service categories.",
      });
      expect(
        (await categoriesOf(practice.site.id)).map((row) => row.serviceCategory)
      ).toEqual(["DENTAL", "OPHTHALMOLOGY"]);

      await replaceClinicSiteServiceCategories({
        clinicId: practice.clinicId,
        siteId: practice.site.id,
        serviceCategories: ["PHYSIOTHERAPY"],
      });
      expect(
        (await categoriesOf(practice.site.id)).map((row) => row.serviceCategory)
      ).toEqual(["PHYSIOTHERAPY", "OPHTHALMOLOGY"]);

      await replaceClinicSiteServiceCategories({
        clinicId: practice.clinicId,
        siteId: practice.site.id,
        serviceCategories: ["ORAL_SURGERY"],
      });
      expect(
        (await categoriesOf(practice.site.id)).map((row) => row.serviceCategory)
      ).toEqual(["ORAL_SURGERY", "OPHTHALMOLOGY"]);

      await replaceClinicSiteServiceCategories({
        clinicId: practice.clinicId,
        siteId: practice.site.id,
        serviceCategories: [],
      });
      expect(
        (await categoriesOf(practice.site.id)).map((row) => row.serviceCategory)
      ).toEqual(["OPHTHALMOLOGY"]);

      await expect(
        replaceClinicSiteServiceCategories({
          clinicId: other.clinicId,
          siteId: practice.site.id,
          serviceCategories: ["CHIROPRACTIC"],
        })
      ).rejects.toMatchObject({ code: "not_found" });
      expect(
        (await categoriesOf(practice.site.id)).map((row) => row.serviceCategory)
      ).toEqual(["OPHTHALMOLOGY"]);
      expect(await categoriesOf(other.site.id)).toEqual([]);
    });

    it("keeps guides and template eligibility for a retained specialty on Practice and Group sites", async () => {
      prisma = getPrisma();
      await cleanup();
      const reviewerId = `${PREFIX}_reviewer`;
      await db().user.create({
        data: {
          id: reviewerId,
          email: `${PREFIX}-reviewer@specialty.example.test`,
          name: "Reviewer",
        },
      });
      await db().guideTemplate.create({
        data: {
          id: `${PREFIX}_oral_tpl`,
          slug: `${PREFIX}-oral-tpl`,
          title: "Oral biopsy placeholder",
          serviceCategory: "ORAL_SURGERY",
          isActive: true,
          isSample: false,
          revisions: {
            create: {
              version: 1,
              status: GuideRevisionStatus.PUBLISHED,
              publishedAt: new Date("2026-11-29T00:00:00.000Z"),
              reviewedAt: new Date("2026-11-29T00:00:00.000Z"),
              reviewerName: "Fixture reviewer",
              reviewRecordedByUserId: reviewerId,
              sections: {
                create: {
                  key: "introduction",
                  kind: "INTRODUCTION",
                  title: "Introduction",
                  body: "Placeholder body.",
                  sortOrder: 1,
                },
              },
            },
          },
        },
      });

      const practice = await createAccount("guides", "PRACTICE");
      const group = await createAccount("group", "GROUP");
      await db().clinicSiteServiceCategory.createMany({
        data: [
          {
            clinicSiteId: practice.site.id,
            clinicId: practice.clinicId,
            serviceCategory: "DENTAL",
          },
          {
            clinicSiteId: practice.site.id,
            clinicId: practice.clinicId,
            serviceCategory: "ORAL_SURGERY",
          },
          {
            clinicSiteId: practice.site.id,
            clinicId: practice.clinicId,
            serviceCategory: "OPHTHALMOLOGY",
          },
        ],
      });
      const secondLocation = await db().clinicLocation.create({
        data: {
          clinicSiteId: practice.site.id,
          clinicId: practice.clinicId,
          name: "Procedure room",
          displayName: "Procedure room",
          slug: "procedure-room",
          isPrimary: false,
          servesSiteRoot: false,
          active: true,
        },
      });
      const groupWing = await db().clinicSite.create({
        data: {
          clinicId: group.clinicId,
          name: "Eye rooms",
          slug: `${PREFIX}-eye-rooms`,
          displayName: "Eye rooms",
          active: true,
          isPrimary: false,
          serviceCategories: {
            create: [{ serviceCategory: "OPHTHALMOLOGY" }],
          },
          locations: {
            create: {
              name: "Eye rooms",
              displayName: "Eye rooms",
              slug: null,
              isPrimary: true,
              servesSiteRoot: true,
              active: true,
            },
          },
        },
      });

      const oral = await createCustomPracticeGuide({
        clinicId: practice.clinicId,
        actorUserId: practice.userId,
        values: {
          title: "After oral surgery",
          publicSlug: "after-oral-surgery",
          serviceCategory: "ORAL_SURGERY",
        },
      });
      await publishPracticeGuide({
        clinicId: practice.clinicId,
        actorUserId: practice.userId,
        guideId: oral.id,
      });
      const dental = await createCustomPracticeGuide({
        clinicId: practice.clinicId,
        actorUserId: practice.userId,
        values: {
          title: "After dental care",
          publicSlug: "after-dental-care",
          serviceCategory: "DENTAL",
        },
      });
      await publishPracticeGuide({
        clinicId: practice.clinicId,
        actorUserId: practice.userId,
        guideId: dental.id,
      });

      await expect(
        replaceClinicSiteServiceCategories({
          clinicId: practice.clinicId,
          siteId: practice.site.id,
          serviceCategories: ["PHYSIOTHERAPY"],
        })
      ).rejects.toMatchObject({ code: "conflict" });
      expect(
        (await categoriesOf(practice.site.id)).map((row) => row.serviceCategory)
      ).toEqual(["DENTAL", "ORAL_SURGERY", "OPHTHALMOLOGY"]);

      await db().practiceGuidePlacement.updateMany({
        where: { practiceGuideId: dental.id, clinicId: practice.clinicId },
        data: { isEnabled: false },
      });
      await replaceClinicSiteServiceCategories({
        clinicId: practice.clinicId,
        siteId: practice.site.id,
        serviceCategories: ["CHIROPRACTIC", "ORAL_SURGERY"],
      });
      expect(
        (await categoriesOf(practice.site.id)).map((row) => [
          row.serviceCategory,
          row.clinicId,
        ])
      ).toEqual([
        ["ORAL_SURGERY", practice.clinicId],
        ["CHIROPRACTIC", practice.clinicId],
        ["OPHTHALMOLOGY", practice.clinicId],
      ]);

      const publishedOral = await db().practiceGuide.findFirstOrThrow({
        where: { id: oral.id, clinicId: practice.clinicId },
        include: { placements: true },
      });
      expect(publishedOral.status).toBe("PUBLISHED");
      expect(publishedOral.serviceCategory).toBe("ORAL_SURGERY");
      expect(publishedOral.placements.some((row) => row.isEnabled)).toBe(true);
      expect(
        await db().clinicLocation.count({
          where: { id: secondLocation.id, clinicSiteId: practice.site.id },
        })
      ).toBe(1);

      const listed = await listCanonicalGuideTemplates(practice.clinicId);
      expect(listed.serviceCategories).toEqual([
        "ORAL_SURGERY",
        "CHIROPRACTIC",
        "OPHTHALMOLOGY",
      ]);
      expect(listed.templates.map((template) => template.id)).toContain(
        `${PREFIX}_oral_tpl`
      );
      expect(
        listed.templates.every(
          (template) =>
            template.serviceCategory === "ORAL_SURGERY" ||
            template.serviceCategory === "CHIROPRACTIC"
        )
      ).toBe(true);

      await expect(
        createCustomPracticeGuide({
          clinicId: practice.clinicId,
          actorUserId: practice.userId,
          values: {
            title: "Dental again",
            publicSlug: "dental-again",
            serviceCategory: "DENTAL",
          },
        })
      ).rejects.toMatchObject({ code: "invalid" });

      await assignPrimarySiteServiceCategories(db(), practice.clinicId, [
        "DENTAL",
        "ORAL_SURGERY",
      ]);
      expect(
        (await categoriesOf(practice.site.id)).map((row) => row.serviceCategory)
      ).toEqual(["DENTAL", "ORAL_SURGERY", "OPHTHALMOLOGY"]);

      await replaceClinicSiteServiceCategories({
        clinicId: group.clinicId,
        siteId: group.site.id,
        serviceCategories: ["PHYSIOTHERAPY", "DENTAL"],
      });
      expect(
        (await categoriesOf(group.site.id)).map((row) => row.serviceCategory)
      ).toEqual(["DENTAL", "PHYSIOTHERAPY"]);
      expect(
        (await categoriesOf(groupWing.id)).map((row) => row.serviceCategory)
      ).toEqual(["OPHTHALMOLOGY"]);
      expect(await listAccountServiceCategories(db(), group.clinicId)).toEqual([
        "DENTAL",
        "PHYSIOTHERAPY",
        "OPHTHALMOLOGY",
      ]);
    });

    it("does not add an unavailable specialty through clinic or site creation, and a split copy keeps one", async () => {
      prisma = getPrisma();
      await cleanup();
      const source = await createAccount("source", "GROUP");
      const destination = await createAccount("destination", "GROUP");
      await db().clinicSiteServiceCategory.createMany({
        data: [
          {
            clinicSiteId: source.site.id,
            clinicId: source.clinicId,
            serviceCategory: "DENTAL",
          },
          {
            clinicSiteId: source.site.id,
            clinicId: source.clinicId,
            serviceCategory: "DERMATOLOGY",
          },
        ],
      });
      await replaceClinicSiteServiceCategories({
        clinicId: destination.clinicId,
        siteId: destination.site.id,
        serviceCategories: ["PHYSIOTHERAPY"],
      });

      const blankSite: CreateSiteInput = {
        siteName: "North",
        siteSlug: `${PREFIX}-north`,
        locationName: "North rooms",
        locationDisplayName: null,
        phone: null,
        addressLine1: null,
        addressLine2: null,
        city: null,
        region: null,
        postalCode: null,
        country: null,
        contactUrl: null,
        contactEmail: null,
        bookingUrl: null,
        emergencyInstructions: null,
        serviceCategories: [
          "OPHTHALMOLOGY",
        ] as unknown as CreateSiteInput["serviceCategories"],
      };
      await expect(
        createClinicSiteWithRootLocation({
          clinicId: source.clinicId,
          values: blankSite,
        })
      ).rejects.toMatchObject({ code: "invalid" });
      expect(
        await db().clinicSite.count({
          where: { clinicId: source.clinicId, slug: `${PREFIX}-north` },
        })
      ).toBe(0);

      await expect(
        db().$transaction((tx) =>
          insertAssistedClinicGraph(tx, {
            name: "Blocked specialty",
            slug: `${PREFIX}-blocked`,
            serviceCategories: ["OPHTHALMOLOGY"],
          })
        )
      ).rejects.toMatchObject({ code: "invalid" });
      expect(
        await db().clinic.count({ where: { slug: `${PREFIX}-blocked` } })
      ).toBe(0);

      await copyClinicSiteServiceCategories(db(), {
        sourceClinicId: source.clinicId,
        sourceClinicSiteId: source.site.id,
        destinationClinicId: destination.clinicId,
        destinationClinicSiteId: destination.site.id,
      });
      expect(
        (await categoriesOf(destination.site.id)).map(
          (row) => row.serviceCategory
        )
      ).toEqual(["DENTAL", "PHYSIOTHERAPY", "DERMATOLOGY"]);
      expect(
        (await categoriesOf(source.site.id)).map((row) => row.serviceCategory)
      ).toEqual(["DENTAL", "DERMATOLOGY"]);
      expect(
        (await categoriesOf(destination.site.id)).every(
          (row) => row.clinicId === destination.clinicId
        )
      ).toBe(true);
    });

    it("waits for the account structure lock before replacing categories", async () => {
      prisma = getPrisma();
      await cleanup();
      const account = await createAccount("locked");
      await db().clinicSiteServiceCategory.create({
        data: {
          clinicSiteId: account.site.id,
          clinicId: account.clinicId,
          serviceCategory: "OPHTHALMOLOGY",
        },
      });
      const release = deferred();
      const ready = deferred();
      const holder = db().$transaction(
        async (tx) => {
          await lockClinicAccountStructure(tx, account.clinicId);
          ready.resolve();
          await release.promise;
        },
        { maxWait: 10_000, timeout: 20_000 }
      );
      await ready.promise;
      let finished = false;
      const mutation = replaceClinicSiteServiceCategories({
        clinicId: account.clinicId,
        siteId: account.site.id,
        serviceCategories: ["DENTAL"],
      }).finally(() => {
        finished = true;
      });
      const lockKey = clinicAccountStructureLockKey(account.clinicId);
      const started = Date.now();
      let waiting = 0;
      while (Date.now() - started < 8_000) {
        const rows = await db().$queryRaw<Array<{ waiting: number }>>`
        SELECT COALESCE(SUM(CASE WHEN NOT l.granted THEN 1 ELSE 0 END), 0)::int AS waiting
        FROM pg_locks l
        WHERE l.locktype = 'advisory'
          AND l.objsubid = 1
          AND ((l.classid::bigint << 32) | l.objid::bigint) = hashtext(${lockKey})::bigint
      `;
        waiting = Number(rows[0]?.waiting ?? 0);
        if (waiting >= 1) {
          break;
        }
      }
      expect(waiting).toBeGreaterThanOrEqual(1);
      expect(finished).toBe(false);
      expect(
        (await categoriesOf(account.site.id)).map((row) => row.serviceCategory)
      ).toEqual(["OPHTHALMOLOGY"]);
      release.resolve();
      await holder;
      await mutation;
      expect(finished).toBe(true);
      expect(
        (await categoriesOf(account.site.id)).map((row) => row.serviceCategory)
      ).toEqual(["DENTAL", "OPHTHALMOLOGY"]);
    });

    it("counts appended specialty values without writing any", async () => {
      prisma = getPrisma();
      await cleanup();
      const before = await countAppendedSpecialtyUsage(db());
      const account = await createAccount("usage");
      await db().clinicSiteServiceCategory.create({
        data: {
          clinicSiteId: account.site.id,
          clinicId: account.clinicId,
          serviceCategory: "DERMATOLOGY",
        },
      });
      await db().guideTemplate.create({
        data: {
          id: `${PREFIX}_derm_tpl`,
          slug: `${PREFIX}-derm-tpl`,
          title: "Dermatology placeholder",
          serviceCategory: "DERMATOLOGY",
          isActive: true,
          isSample: false,
        },
      });
      await db().practiceGuide.create({
        data: {
          clinicId: account.clinicId,
          title: "Skin biopsy placeholder",
          publicSlug: "skin-biopsy-placeholder",
          serviceCategory: "DERMATOLOGY",
        },
      });
      await db().clinicRegistrationIntent.create({
        data: {
          email: `${PREFIX}-intent@specialty.example.test`,
          ownerName: "Owner",
          passwordHash: DUMMY_PASSWORD_HASH,
          practiceName: "Intent practice",
          slug: `${PREFIX}-intent`,
          serviceCategories: ["DERMATOLOGY"],
          commercialPlan: "ESSENTIAL",
          billingInterval: "MONTHLY",
          termsVersion: "2026-11-28",
          privacyVersionAcknowledged: "2026-11-28",
          tokenHash: "a".repeat(64),
          expiresAt: new Date("2026-12-29T00:00:00.000Z"),
        },
      });
      const during = await countAppendedSpecialtyUsage(db());
      expect(during.siteAssociations).toBe(before.siteAssociations + 1);
      expect(during.canonicalTemplates).toBe(before.canonicalTemplates + 1);
      expect(during.practiceGuides).toBe(before.practiceGuides + 1);
      expect(during.registrationIntents).toBe(before.registrationIntents + 1);
    });
  }
);
