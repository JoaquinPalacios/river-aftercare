import "dotenv/config";

import { readFileSync } from "node:fs";
import path from "node:path";

import { GuideRevisionStatus } from "@prisma/client";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { publishCanonicalTemplateRevision } from "@/lib/canonical-templates/publish-canonical-template-revision";
import { updateCanonicalTemplateMetadata } from "@/lib/canonical-templates/update-canonical-template-metadata";
import { importCanonicalTemplateDraft } from "@/lib/canonical-templates/import/import-canonical-template-draft";
import { listCanonicalGuideTemplates } from "@/lib/clinic-portal/list-canonical-templates";
import { ensurePrimarySiteForClinic } from "@/lib/clinics/primary-site-location.mjs";
import {
  SITE_SERVICE_CATEGORY_UNSUPPORTED_MESSAGE,
  assignPrimarySiteServiceCategories,
} from "@/lib/clinics/site-service-categories";
import { getPrisma } from "@/lib/prisma";
import { withServiceCategoryFlagsAsync } from "./helpers/service-category-flag-fixture";

const hasDatabase = Boolean(process.env.DATABASE_URL?.trim());
const describeDb = hasDatabase ? describe : describe.skip;

const OPERATOR_ID = "p3c_operator";
const STAFF_ID = "p3c_staff";
const CLINIC_ID = "p3c_clinic";
const OPERATOR_EMAIL = "operator@p3c.example.test";
const SLUGS = [
  "oral-soft-tissue-biopsy",
  "dental-implant-surgery",
  "ingrown-toenail-procedure",
  "orthotic-home-care",
  "punch-biopsy-skin-lesion",
  "skin-lesion-excision",
  "cataract-surgery-recovery",
  "minor-eyelid-procedure",
];

function payload(file: string) {
  return JSON.parse(
    readFileSync(
      path.join(
        path.resolve(__dirname, ".."),
        "content/clinical-review-pending",
        file
      ),
      "utf8"
    )
  );
}

async function cleanup() {
  const prisma = getPrisma();
  await prisma.clinic.deleteMany({ where: { id: CLINIC_ID } });
  await prisma.guideTemplate.deleteMany({ where: { slug: { in: SLUGS } } });
  await prisma.user.deleteMany({
    where: { email: { endsWith: "@p3c.example.test" } },
  });
}

describeDb("specialty candidate draft import", () => {
  beforeEach(async () => {
    await cleanup();
    const prisma = getPrisma();
    await prisma.user.create({
      data: {
        id: OPERATOR_ID,
        email: OPERATOR_EMAIL,
        name: "Phase 3 Operator",
        platformRole: "OPERATOR",
      },
    });
    await prisma.user.create({
      data: {
        id: STAFF_ID,
        email: "staff@p3c.example.test",
        name: "Phase 3 Staff",
        platformRole: "NONE",
      },
    });
  });

  afterAll(async () => {
    if (hasDatabase) {
      await cleanup();
    }
  });

  it("imports every candidate as a draft that clinics cannot discover", async () => {
    for (const slug of SLUGS) {
      const report = await importCanonicalTemplateDraft({
        payload: payload(`${slug}.json`),
        apply: true,
        operatorEmail: OPERATOR_EMAIL,
      });
      expect(report.outcome).toBe("applied");
      expect(report.draftVersion).toBe(1);
    }

    const prisma = getPrisma();
    const revisions = await prisma.guideTemplateRevision.findMany({
      where: { guideTemplate: { slug: { in: SLUGS } } },
      select: {
        status: true,
        reviewerName: true,
        reviewedAt: true,
        publishedAt: true,
        guideTemplate: { select: { isSample: true, isActive: true } },
      },
    });
    expect(revisions).toHaveLength(SLUGS.length);
    for (const revision of revisions) {
      expect(revision.status).toBe(GuideRevisionStatus.DRAFT);
      expect(revision.reviewerName).toBeNull();
      expect(revision.reviewedAt).toBeNull();
      expect(revision.publishedAt).toBeNull();
      expect(revision.guideTemplate.isSample).toBe(false);
    }

    await prisma.clinic.create({
      data: {
        id: CLINIC_ID,
        name: "Phase 3 Oral Surgery Test",
        slug: "p3c-oral",
        memberships: { create: { userId: STAFF_ID, role: "ADMIN" } },
      },
    });
    await ensurePrimarySiteForClinic(prisma, CLINIC_ID);
    await withServiceCategoryFlagsAsync(
      "OPHTHALMOLOGY",
      { commerciallySelectable: false },
      async () => {
        await expect(
          assignPrimarySiteServiceCategories(prisma, CLINIC_ID, [
            "OPHTHALMOLOGY",
          ])
        ).rejects.toThrow(SITE_SERVICE_CATEGORY_UNSUPPORTED_MESSAGE);
      }
    );
    await assignPrimarySiteServiceCategories(prisma, CLINIC_ID, [
      "ORAL_SURGERY",
    ]);

    const listed = await listCanonicalGuideTemplates(CLINIC_ID);
    expect(listed.serviceCategories).toContain("ORAL_SURGERY");
    for (const slug of SLUGS) {
      expect(listed.templates.map((item) => item.slug)).not.toContain(slug);
    }

    const held = await prisma.guideTemplate.findUniqueOrThrow({
      where: { slug: "oral-soft-tissue-biopsy" },
      select: {
        id: true,
        revisions: { select: { id: true, version: true, status: true } },
      },
    });
    await expect(
      updateCanonicalTemplateMetadata({
        actorUserId: OPERATOR_ID,
        templateId: held.id,
        slug: "oral-soft-tissue-biopsy-renamed",
      })
    ).rejects.toThrow(/stays in place while clinical review is pending/);
    await updateCanonicalTemplateMetadata({
      actorUserId: OPERATOR_ID,
      templateId: held.id,
      title: "Oral soft-tissue biopsy draft",
    });
    const renamed = await prisma.guideTemplate.findUniqueOrThrow({
      where: { id: held.id },
      select: { slug: true, title: true },
    });
    expect(renamed.slug).toBe("oral-soft-tissue-biopsy");
    expect(renamed.title).toBe("Oral soft-tissue biopsy draft");

    await expect(
      publishCanonicalTemplateRevision({
        templateId: held.id,
        revisionId: held.revisions[0].id,
        actorUserId: OPERATOR_ID,
        expectedVersion: held.revisions[0].version,
      })
    ).rejects.toThrow(/unreviewed specialty-expansion candidate/);
    const stillDraft = await prisma.guideTemplateRevision.findUniqueOrThrow({
      where: { id: held.revisions[0].id },
      select: { status: true, publishedAt: true },
    });
    expect(stillDraft.status).toBe(GuideRevisionStatus.DRAFT);
    expect(stillDraft.publishedAt).toBeNull();
  });
});
