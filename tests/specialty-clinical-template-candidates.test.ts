import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { filterEligibleCanonicalTemplates } from "@/lib/clinic-portal/list-canonical-templates";
import { importCanonicalTemplateDraft } from "@/lib/canonical-templates/import/import-canonical-template-draft";
import { validateCanonicalTemplateImportPayload } from "@/lib/canonical-templates/import/schema";
import {
  CLINICAL_REVIEW_HOLD_SLUGS,
  isClinicalReviewHoldSlug,
} from "@/lib/canonical-templates/clinical-review-hold";
import {
  ESSENTIAL_COMBINED_GUIDE_LIMIT,
  ESSENTIAL_CUSTOM_GUIDE_LIMIT,
  ESSENTIAL_TEMPLATE_ADAPTATION_LIMIT,
  PRACTICE_COMBINED_GUIDE_LIMIT,
  PRACTICE_CUSTOM_GUIDE_LIMIT,
  PRACTICE_TEMPLATE_ADAPTATION_LIMIT,
} from "@/lib/entitlements/plan-policy";
import { SERVICE_CATEGORY_CATALOGUE } from "@/lib/aftercare/service-category";
import { marketingPageSeoFields } from "@/lib/seo/defaults";
import { isPubliclyServedMarketingPath } from "@/lib/marketing/specialty-release";
import { VERTICAL_LANDINGS } from "@/lib/marketing/vertical-landing";
import { rasterImageSize } from "@/lib/platform-assets/image-size";
import { OG_IMAGE_TARGET } from "@/lib/seo/og-policy";

const ROOT = path.resolve(__dirname, "..");
const CANDIDATE_DIR = path.join(ROOT, "content/clinical-review-pending");
const PRODUCTION_IMPORT_DIR = path.join(ROOT, "content/canonical-templates");

const CANDIDATES = [
  {
    file: "oral-soft-tissue-biopsy.json",
    slug: "oral-soft-tissue-biopsy",
    category: "ORAL_SURGERY",
    timeline: false,
  },
  {
    file: "dental-implant-surgery.json",
    slug: "dental-implant-surgery",
    category: "ORAL_SURGERY",
    timeline: false,
  },
  {
    file: "ingrown-toenail-procedure.json",
    slug: "ingrown-toenail-procedure",
    category: "PODIATRY",
    timeline: false,
  },
  {
    file: "orthotic-home-care.json",
    slug: "orthotic-home-care",
    category: "PODIATRY",
    timeline: false,
  },
  {
    file: "punch-biopsy-skin-lesion.json",
    slug: "punch-biopsy-skin-lesion",
    category: "DERMATOLOGY",
    timeline: false,
  },
  {
    file: "skin-lesion-excision.json",
    slug: "skin-lesion-excision",
    category: "DERMATOLOGY",
    timeline: false,
  },
  {
    file: "cataract-surgery-recovery.json",
    slug: "cataract-surgery-recovery",
    category: "OPHTHALMOLOGY",
    timeline: false,
  },
  {
    file: "minor-eyelid-procedure.json",
    slug: "minor-eyelid-procedure",
    category: "OPHTHALMOLOGY",
    timeline: false,
  },
] as const;

const UNRELEASED = ["PODIATRY", "OPHTHALMOLOGY"] as const;

const PLACEHOLDER = "Practitioner review placeholder.";
const DOSE = /\b\d+(?:\.\d+)?\s*mg\b/i;
const COPIED_REGIMEN =
  /\b(savacol|prodeine|panadol|difflam|ibuprofen|paracetamol)\b/i;

function readCandidate(file: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path.join(CANDIDATE_DIR, file), "utf8"));
}

function walkStrings(value: unknown, found: string[] = []): string[] {
  if (typeof value === "string") {
    found.push(value);
    return found;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      walkStrings(item, found);
    }
    return found;
  }
  if (value && typeof value === "object") {
    for (const item of Object.values(value)) {
      walkStrings(item, found);
    }
  }
  return found;
}

describe("specialty clinical template candidates", () => {
  it("keeps the directory to the eight draft payloads", () => {
    expect(
      readdirSync(CANDIDATE_DIR)
        .filter((name) => name.endsWith(".json"))
        .sort()
    ).toEqual(CANDIDATES.map((candidate) => candidate.file).sort());
  });

  it("validates each payload as an unpublished create draft", () => {
    for (const candidate of CANDIDATES) {
      const payload = readCandidate(candidate.file);
      const result = validateCanonicalTemplateImportPayload(payload);
      expect(result.errors, result.errors.join("\n")).toEqual([]);
      expect(result.ok).toBe(true);
      expect(result.parsed?.mode).toBe("create");
      expect(result.parsed?.template.slug).toBe(candidate.slug);
      expect(result.parsed?.template.serviceCategory).toBe(candidate.category);
      const text = walkStrings(payload).join("\n");
      expect(text).toContain(
        "Clinical review of this draft is still outstanding"
      );
      expect(text).toContain(PLACEHOLDER);
      expect(text).not.toMatch(DOSE);
      expect(text).not.toMatch(COPIED_REGIMEN);
      const timeline = result.parsed?.sections.filter(
        (section) => section.kind === "RECOVERY_TIMELINE"
      );
      expect((timeline?.length ?? 0) > 0).toBe(candidate.timeline);
    }
  });

  it("does not give orthotic home care a wear schedule", () => {
    const result = validateCanonicalTemplateImportPayload(
      readCandidate("orthotic-home-care.json")
    );
    const plan = result.parsed?.sections.find(
      (section) => section.kind === "HOME_CARE_PLAN"
    );
    expect(plan?.homeCareInstructions.length).toBeGreaterThan(0);
    for (const instruction of plan?.homeCareInstructions ?? []) {
      expect(instruction.frequencyCount).toBeNull();
      expect(instruction.frequencyPeriod).toBeNull();
      expect(instruction.durationValue).toBeNull();
      expect(instruction.body).toContain(PLACEHOLDER);
    }
  });

  it("does not give the ingrown toenail candidate a universal day timeline", () => {
    const result = validateCanonicalTemplateImportPayload(
      readCandidate("ingrown-toenail-procedure.json")
    );
    const stages = result.parsed?.sections.filter(
      (section) => section.kind === "RECOVERY_TIMELINE"
    );
    expect(stages).toEqual([]);
    const activity = result.parsed?.sections.find(
      (section) => section.key === "activity"
    );
    expect(activity?.kind).toBe("RESTRICTIONS");
    expect(activity?.startDay).toBeNull();
    expect(activity?.body).toContain("no recovery timeline");
  });

  it("keeps candidate JSON out of the production import directory and public assets", () => {
    expect(
      readdirSync(PRODUCTION_IMPORT_DIR).filter((name) =>
        name.endsWith(".json")
      )
    ).toEqual([]);
    const publicFiles = readdirSync(path.join(ROOT, "public"), {
      recursive: true,
    }).map((entry) => String(entry));
    for (const candidate of CANDIDATES) {
      expect(publicFiles.some((entry) => entry.endsWith(candidate.file))).toBe(
        false
      );
    }
  });

  it("holds every candidate slug and refuses a remote apply before any write", async () => {
    expect(CLINICAL_REVIEW_HOLD_SLUGS).toEqual(
      CANDIDATES.map((candidate) => candidate.slug)
    );
    expect(isClinicalReviewHoldSlug("extraction")).toBe(false);
    expect(isClinicalReviewHoldSlug("home-exercise-plan")).toBe(false);

    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL =
      "postgresql://review:review@ep-example.neon.tech/care_guide?sslmode=verify-full";
    try {
      const report = await importCanonicalTemplateDraft({
        payload: readCandidate("cataract-surgery-recovery.json"),
        apply: true,
        operatorEmail: "operator@example.test",
      });
      expect(report.outcome).toBe("invalid");
      expect(report.validationErrors.join("\n")).toContain(
        "Remote import of “cataract-surgery-recovery” is refused"
      );
      expect(report.reviewNotice).toContain("Clinical review hold");
    } finally {
      if (previous === undefined) {
        delete process.env.DATABASE_URL;
      } else {
        process.env.DATABASE_URL = previous;
      }
    }
  });

  it("hides a draft from every clinic and hides a published template from the wrong specialty", () => {
    for (const candidate of CANDIDATES) {
      const hidden = filterEligibleCanonicalTemplates({
        clinicSlug: "harbour-test",
        serviceCategories: [candidate.category],
        templates: [
          {
            id: candidate.slug,
            slug: candidate.slug,
            title: candidate.slug,
            serviceCategory: candidate.category,
            isSample: false,
            revisions: [{ id: "draft", version: 1, status: "DRAFT" }],
          },
        ],
      });
      expect(hidden).toEqual([]);

      const wrongClinic = filterEligibleCanonicalTemplates({
        clinicSlug: "harbour-test",
        serviceCategories: ["DENTAL"],
        templates: [
          {
            id: candidate.slug,
            slug: candidate.slug,
            title: candidate.slug,
            serviceCategory: candidate.category,
            isSample: false,
            revisions: [{ id: "published", version: 1, status: "PUBLISHED" }],
          },
        ],
      });
      expect(wrongClinic).toEqual([]);
    }
  });

  it("does not seed or auto-import candidates, and keeps unreleased specialties off", () => {
    const seed = readFileSync(path.join(ROOT, "prisma/seed.mjs"), "utf8");
    const packageJson = readFileSync(path.join(ROOT, "package.json"), "utf8");
    for (const candidate of CANDIDATES) {
      expect(seed).not.toContain(candidate.slug);
    }
    expect(packageJson).not.toContain("content/canonical-templates");
    for (const id of ["ORAL_SURGERY", "DERMATOLOGY"] as const) {
      const entry = SERVICE_CATEGORY_CATALOGUE.find((item) => item.id === id);
      expect(entry).toMatchObject({
        commerciallySelectable: true,
        publiclyMarketed: true,
      });
      expect(isPubliclyServedMarketingPath(entry!.marketingPath)).toBe(true);
    }
    for (const id of UNRELEASED) {
      const entry = SERVICE_CATEGORY_CATALOGUE.find((item) => item.id === id);
      expect(entry?.commerciallySelectable).toBe(false);
      expect(entry?.publiclyMarketed).toBe(false);
      expect(isPubliclyServedMarketingPath(entry!.marketingPath)).toBe(false);
    }
  });

  it("leaves the commercial guide limits unchanged", () => {
    expect(ESSENTIAL_CUSTOM_GUIDE_LIMIT).toBe(2);
    expect(ESSENTIAL_TEMPLATE_ADAPTATION_LIMIT).toBe(2);
    expect(ESSENTIAL_COMBINED_GUIDE_LIMIT).toBe(4);
    expect(PRACTICE_CUSTOM_GUIDE_LIMIT).toBe(30);
    expect(PRACTICE_TEMPLATE_ADAPTATION_LIMIT).toBe(30);
    expect(PRACTICE_COMBINED_GUIDE_LIMIT).toBe(40);
  });

  it("keeps the text pathway and serves a specialty Open Graph image only as metadata", () => {
    const images = [
      ["/oral-surgery", "/marketing/og/oral-surgery.png"],
      ["/podiatry", "/marketing/og/podiatry.png"],
      ["/dermatology", "/marketing/og/dermatology.png"],
      ["/ophthalmology", "/marketing/og/ophthalmology.png"],
    ] as const;
    for (const [route, imagePath] of images) {
      expect(VERTICAL_LANDINGS[route].hero.panel.items).toHaveLength(4);
      expect(marketingPageSeoFields(route).ogImagePath).toBe(imagePath);
      const bytes = readFileSync(path.join(ROOT, "public", imagePath));
      expect(rasterImageSize(bytes)).toEqual({
        width: OG_IMAGE_TARGET.width,
        height: OG_IMAGE_TARGET.height,
      });
      expect(bytes.byteLength).toBeLessThan(200_000);
    }
  });
});
