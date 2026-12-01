import "dotenv/config";

import { type PrismaClient } from "@prisma/client";
import { afterAll, describe, expect, it, vi } from "vitest";

vi.mock("next-auth", () => ({
  default: () => ({
    auth: vi.fn(),
    handlers: { GET: vi.fn(), POST: vi.fn() },
    signIn: vi.fn(),
    signOut: vi.fn(),
  }),
}));

vi.mock("@auth/prisma-adapter", () => ({
  PrismaAdapter: vi.fn(() => ({})),
}));

import { getPublishedPracticeGuide } from "@/lib/aftercare/get-published-practice-guide";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { provisionRegisteredClinic } from "@/lib/auth/provision-registration-clinic";
import { requestRegistrationVerification } from "@/lib/auth/request-registration";
import { REGISTRATION_INTENT_GENERIC_MESSAGE } from "@/lib/auth/registration-copy";
import { decideClinicProductAccess } from "@/lib/billing/activation-gate";
import {
  projectEntitlement,
  type LocalEntitlementSnapshot,
} from "@/lib/billing/projection";
import * as stripeClient from "@/lib/billing/stripe-client";
import {
  CATALOGUE_TRIAL_PERIOD_DAYS,
  catalogueTrialDaysForState,
} from "@/lib/billing/trial";
import { CLINICAL_REVIEW_HOLD_SLUGS } from "@/lib/canonical-templates/clinical-review-hold";
import { createCustomPracticeGuide } from "@/lib/clinic-portal/create-practice-guide";
import { guideQrDownloadPath } from "@/lib/clinic-portal/guide-qr";
import { listCanonicalGuideTemplates } from "@/lib/clinic-portal/list-canonical-templates";
import { loadOwnerGettingStarted } from "@/lib/clinic-portal/load-owner-setup";
import { loadPublishedGuideShareTarget } from "@/lib/clinic-portal/published-guide-share";
import { publishPracticeGuide } from "@/lib/clinic-portal/publish-practice-guide";
import { savePracticeGuideDraft } from "@/lib/clinic-portal/save-practice-guide-draft";
import { ensurePrimarySiteForClinic } from "@/lib/clinics/primary-site-location.mjs";
import { isLocalDevelopmentDatabase } from "@/lib/dev/database-target";
import {
  clearTransactionalEmailMemoryInbox,
  getTransactionalEmailMemoryInbox,
} from "@/lib/email/transactional-mailer";
import {
  ESSENTIAL_CUSTOM_GUIDE_LIMIT,
  PRACTICE_CUSTOM_GUIDE_LIMIT,
} from "@/lib/entitlements/plan-policy";
import {
  DERMATOLOGY_EMPTY_LIBRARY,
  OPHTHALMOLOGY_EMPTY_LIBRARY,
  ORAL_SURGERY_EMPTY_LIBRARY,
  PODIATRY_EMPTY_LIBRARY,
} from "@/lib/marketing/specialty-template-availability";
import { getPrisma } from "@/lib/prisma";

const PASSWORD = "registration-secret-1";
const FICTIONAL_BODY =
  "This is a fictional practice page used to check publishing. It is not a clinical instruction.";
const FICTIONAL_TEMPLATE_SLUG = "p4b4-fictional-dermatology-page";
const local = isLocalDevelopmentDatabase(process.env.DATABASE_URL);
const describeDb = local ? describe : describe.skip;
const TRIAL_END = new Date("2026-12-15T00:00:00.000Z");
const PERIOD_START = new Date("2026-12-01T00:00:00.000Z");

const COMBINATIONS = [
  ["ESSENTIAL", "MONTHLY", "p4b4em"],
  ["ESSENTIAL", "YEARLY", "p4b4ey"],
  ["PRACTICE", "MONTHLY", "p4b4pm"],
  ["PRACTICE", "YEARLY", "p4b4py"],
] as const;

const EXTRA_SLUGS = [
  "p4b4ess",
  "p4b4prac",
  "p4b4mix",
  "p4b4all",
  "p4b4dent",
  "p4b4cosm",
] as const;

type Category =
  | "OPHTHALMOLOGY"
  | "DERMATOLOGY"
  | "COSMETIC_AESTHETIC"
  | "DENTAL"
  | "ORAL_SURGERY"
  | "PODIATRY";

const stripeSpy = vi
  .spyOn(stripeClient, "getStripeClient")
  .mockImplementation(() => {
    throw new Error("stripe_called");
  });

function db(): PrismaClient {
  return getPrisma();
}

async function cleanup() {
  const slugs = [...COMBINATIONS.map(([, , key]) => key), ...EXTRA_SLUGS];
  const emails = slugs.map((slug) => `${slug}@example.test`);
  await db().session.deleteMany({ where: { user: { email: { in: emails } } } });
  await db().clinic.deleteMany({ where: { slug: { in: slugs } } });
  await db().user.deleteMany({ where: { email: { in: emails } } });
  await db().clinicRegistrationIntent.deleteMany({
    where: { email: { in: emails } },
  });
  await db().guideTemplate.deleteMany({
    where: { slug: FICTIONAL_TEMPLATE_SLUG },
  });
}

async function createClinic(input: {
  slug: string;
  plan: "ESSENTIAL" | "PRACTICE";
  interval: "MONTHLY" | "YEARLY";
  categories: Category[];
}) {
  const userId = `${input.slug}_user`;
  await db().user.create({
    data: {
      id: userId,
      email: `${input.slug}@example.test`,
      name: "Harbour Owner",
      passwordHash: hashPassword(PASSWORD),
    },
  });
  const clinic = await db().clinic.create({
    data: {
      name: "Harbour Eye Clinic",
      slug: input.slug,
      assistedOnboarding: true,
      memberships: { create: { userId, role: "ADMIN" } },
      entitlement: {
        create: {
          commercialPlan: input.plan,
          billingInterval: input.interval,
          billingStatus: "OFFER_PREPARED",
          entitlementStatus: "PENDING",
        },
      },
    },
  });
  await ensurePrimarySiteForClinic(db(), clinic.id);
  const site = await db().clinicSite.findFirstOrThrow({
    where: { clinicId: clinic.id, isPrimary: true },
    include: { locations: true },
  });
  for (const serviceCategory of input.categories) {
    await db().clinicSiteServiceCategory.create({
      data: {
        clinicSiteId: site.id,
        clinicId: clinic.id,
        serviceCategory,
      },
    });
  }
  return { clinic, site, userId };
}

describeDb("ophthalmology empty-library customer workflow", () => {
  afterAll(async () => {
    stripeSpy.mockRestore();
    if (!local) {
      return;
    }
    await cleanup();
    await db().$disconnect();
  });

  it("emails a generic acknowledgement and provisions each Essential and Practice interval", async () => {
    await cleanup();
    clearTransactionalEmailMemoryInbox();

    for (const [plan, interval, slug] of COMBINATIONS) {
      const email = `${slug}@example.test`;
      const result = await requestRegistrationVerification({
        email,
        password: PASSWORD,
        ownerName: "Harbour Owner",
        practiceName: "Harbour Eye Clinic",
        slug,
        serviceCategories: ["OPHTHALMOLOGY"],
        commercialPlan: plan,
        billingInterval: interval,
      });
      expect(result).toEqual({
        status: "accepted",
        message: REGISTRATION_INTENT_GENERIC_MESSAGE,
      });
      const message = getTransactionalEmailMemoryInbox().find(
        (item) => item.to === email
      );
      const token = decodeURIComponent(
        message?.text.match(/#token=([^\s]+)/)?.[1] ?? ""
      );
      expect(token.length).toBeGreaterThan(20);
      const provisioned = await provisionRegisteredClinic({ rawToken: token });
      expect(provisioned).toMatchObject({
        status: "provisioned",
        commercialPlan: plan,
        billingInterval: interval,
      });
      const clinic = await db().clinic.findUniqueOrThrow({
        where: { slug },
        include: {
          entitlement: true,
          billingProfile: true,
          sites: { include: { serviceCategories: true } },
          memberships: { include: { user: true } },
        },
      });
      expect(
        clinic.sites[0]?.serviceCategories.map((row) => row.serviceCategory)
      ).toEqual(["OPHTHALMOLOGY"]);
      expect(clinic.entitlement).toMatchObject({
        commercialPlan: plan,
        billingInterval: interval,
        billingStatus: "OFFER_PREPARED",
        entitlementStatus: "PENDING",
      });
      expect(clinic.billingProfile).toBeNull();
      expect(
        catalogueTrialDaysForState({
          commercialPlan: plan,
          billingInterval: interval,
          billingStatus: "OFFER_PREPARED",
          entitlementStatus: "PENDING",
          stripeSubscriptionId:
            clinic.billingProfile?.stripeSubscriptionId ?? null,
          trialEndsAt: null,
        })
      ).toBe(CATALOGUE_TRIAL_PERIOD_DAYS);
      const user = clinic.memberships[0]?.user;
      expect(user?.email).toBe(email);
      expect(verifyPassword(PASSWORD, user?.passwordHash ?? "")).toBe(true);
      expect(
        decideClinicProductAccess({
          membershipSource: "membership",
          entitlementStatus: "PENDING",
          billingStatus: "OFFER_PREPARED",
          assistedOnboarding: clinic.assistedOnboarding,
        })
      ).toMatchObject({ kind: "billing_required" });
    }

    expect(stripeSpy).not.toHaveBeenCalled();
  });

  it.each([
    ["ESSENTIAL", "MONTHLY", "p4b4ess"],
    ["PRACTICE", "YEARLY", "p4b4prac"],
  ] as const)(
    "lets a stored %s ophthalmology clinic publish its own guide",
    async (plan, interval, slug) => {
      await cleanup();
      const { clinic, site, userId } = await createClinic({
        slug,
        plan,
        interval,
        categories: ["OPHTHALMOLOGY"],
      });
      const previous: LocalEntitlementSnapshot = {
        commercialPlan: plan,
        billingInterval: interval,
        billingStatus: "OFFER_PREPARED",
        entitlementStatus: "PENDING",
        stripePriceId: null,
        currentPeriodStart: null,
        currentPeriodEnd: null,
        paidThrough: null,
        trialEndsAt: null,
        cancelAtPeriodEnd: false,
        subscriptionEndedAt: null,
        publicGuideRetentionUntil: null,
      };
      const pending = projectEntitlement({
        eventType: "customer.subscription.updated",
        previous,
        clinicId: clinic.id,
        stripeCustomerId: null,
        stripeSubscriptionId: null,
        stripePriceId: null,
        mappedPrice: { plan, interval },
        unknownPrice: false,
        subscriptionStatus: "trialing",
        cancelAtPeriodEnd: false,
        currentPeriodStart: PERIOD_START,
        currentPeriodEnd: TRIAL_END,
        invoiceIsPaid: false,
        trialEndsAt: TRIAL_END,
        paymentMethodPresent: false,
      });
      expect(pending).toMatchObject({
        kind: "apply",
        entitlement: {
          entitlementStatus: "PENDING",
          billingStatus: "PAYMENT_PENDING",
        },
      });
      const trialing = projectEntitlement({
        eventType: "customer.subscription.updated",
        previous,
        clinicId: clinic.id,
        stripeCustomerId: null,
        stripeSubscriptionId: null,
        stripePriceId: null,
        mappedPrice: { plan, interval },
        unknownPrice: false,
        subscriptionStatus: "trialing",
        cancelAtPeriodEnd: false,
        currentPeriodStart: PERIOD_START,
        currentPeriodEnd: TRIAL_END,
        invoiceIsPaid: false,
        trialEndsAt: TRIAL_END,
        paymentMethodPresent: true,
      });
      expect(trialing).toMatchObject({
        kind: "apply",
        entitlement: {
          entitlementStatus: "ACTIVE",
          billingStatus: "TRIALING",
          trialEndsAt: TRIAL_END,
          paidThrough: null,
        },
      });

      const location = site.locations[0];
      if (!location) {
        throw new Error("missing root location");
      }
      await db().clinicSite.update({
        where: { id: site.id },
        data: {
          displayName: "Harbour Eye Clinic",
          primaryColor: "#1a7c96",
          accentColor: "#5097bf",
          themeMode: "SYSTEM",
        },
      });
      await db().clinicLocation.update({
        where: { id: location.id },
        data: {
          phone: "0255500196",
          emergencyInstructions:
            "This fictional page tells the reader to contact the practice.",
        },
      });

      const catalogue = await listCanonicalGuideTemplates(clinic.id);
      expect(catalogue.templates).toEqual([]);
      expect(catalogue.serviceCategories).toEqual(["OPHTHALMOLOGY"]);
      expect(catalogue.templates.map((template) => template.slug)).not.toEqual(
        expect.arrayContaining([
          "cataract-surgery-recovery",
          "minor-eyelid-procedure",
        ])
      );
      const held = await db().guideTemplate.findMany({
        where: { slug: { in: [...CLINICAL_REVIEW_HOLD_SLUGS] } },
        select: {
          slug: true,
          revisions: { where: { status: "PUBLISHED" }, select: { id: true } },
        },
      });
      expect(held.every((row) => row.revisions.length === 0)).toBe(true);

      const setup = await loadOwnerGettingStarted(clinic.id, "admin");
      expect(
        setup?.items.find((item) => item.id === "categories")?.detail
      ).toBe("Ophthalmology");
      expect(setup?.items.find((item) => item.id === "guide")?.detail).toBe(
        OPHTHALMOLOGY_EMPTY_LIBRARY
      );
      expect(JSON.stringify(setup)).not.toContain("cataract-surgery-recovery");
      expect(JSON.stringify(setup)).not.toContain("minor-eyelid-procedure");

      const created = await createCustomPracticeGuide({
        clinicId: clinic.id,
        actorUserId: userId,
        values: {
          title: "Harbour practice page",
          publicSlug: `${slug}-page`,
          serviceCategory: "OPHTHALMOLOGY",
        },
      });
      await savePracticeGuideDraft({
        clinicId: clinic.id,
        actorUserId: userId,
        values: {
          guideId: created.id,
          title: "Harbour practice page",
          publicSlug: `${slug}-page`,
          introduction: "A short fictional introduction.",
          serviceCategory: "OPHTHALMOLOGY",
          sections: [
            {
              key: "introduction",
              kind: "INTRODUCTION",
              title: "About this page",
              body: FICTIONAL_BODY,
              periodLabel: null,
              startDay: null,
              endDay: null,
              homeCareInstructions: [],
            },
            {
              key: "contact",
              kind: "CONTACT_PRACTICE",
              title: "Contact the practice",
              body: "Use the practice phone shown on this page.",
              periodLabel: null,
              startDay: null,
              endDay: null,
              homeCareInstructions: [],
            },
          ],
        },
      });
      expect(
        await publishPracticeGuide({
          clinicId: clinic.id,
          actorUserId: userId,
          guideId: created.id,
        })
      ).toMatchObject({ version: 1 });

      const share = await loadPublishedGuideShareTarget({
        clinicId: clinic.id,
        guideId: created.id,
        requestHost: "app.localhost:3000",
        protocol: "http",
      });
      expect(share?.publicUrl).toContain(`${slug}-page`);
      expect(guideQrDownloadPath(created.id, "svg")).toBe(
        `/guides/${created.id}/qr?format=svg`
      );
      const patient = await getPublishedPracticeGuide({
        clinicSlug: slug,
        publicSlug: `${slug}-page`,
        now: new Date("2026-12-01T01:00:00.000Z"),
      });
      expect(patient?.template).toBeNull();
      expect(patient?.profile?.displayName).toBe("Harbour Eye Clinic");
      expect(patient?.profile?.primaryColor).toBe("#1a7c96");
      expect(JSON.stringify(patient?.sections)).toContain(FICTIONAL_BODY);

      const extraCount =
        plan === "ESSENTIAL" ? ESSENTIAL_CUSTOM_GUIDE_LIMIT : 3;
      for (let index = 1; index < extraCount; index += 1) {
        await createCustomPracticeGuide({
          clinicId: clinic.id,
          actorUserId: userId,
          values: {
            title: `Harbour practice page ${index + 1}`,
            publicSlug: `${slug}-page-${index + 1}`,
            serviceCategory: "OPHTHALMOLOGY",
          },
        });
      }
      if (plan === "ESSENTIAL") {
        await expect(
          createCustomPracticeGuide({
            clinicId: clinic.id,
            actorUserId: userId,
            values: {
              title: "Over the Essential allowance",
              publicSlug: `${slug}-page-over`,
              serviceCategory: "OPHTHALMOLOGY",
            },
          })
        ).rejects.toMatchObject({
          code: "custom_guide_limit",
          message: "Essential includes up to 2 original custom clinic guides.",
        });
      } else {
        expect(PRACTICE_CUSTOM_GUIDE_LIMIT).toBe(30);
        expect(
          await db().practiceGuide.count({ where: { clinicId: clinic.id } })
        ).toBe(3);
      }
      expect(stripeSpy).not.toHaveBeenCalled();
    }
  );

  it("keeps a published dermatology template beside an empty ophthalmology group", async () => {
    await cleanup();
    const { clinic } = await createClinic({
      slug: "p4b4mix",
      plan: "ESSENTIAL",
      interval: "MONTHLY",
      categories: ["DERMATOLOGY", "OPHTHALMOLOGY"],
    });
    await db().guideTemplate.create({
      data: {
        slug: FICTIONAL_TEMPLATE_SLUG,
        title: "Fictional dermatology page",
        serviceCategory: "DERMATOLOGY",
        isActive: true,
        isSample: false,
        revisions: {
          create: {
            version: 1,
            status: "PUBLISHED",
            publishedAt: new Date("2026-12-01T00:00:00.000Z"),
          },
        },
      },
    });
    const catalogue = await listCanonicalGuideTemplates(clinic.id);
    expect(catalogue.templates.map((template) => template.slug)).toContain(
      FICTIONAL_TEMPLATE_SLUG
    );
    expect(catalogue.templates.map((template) => template.slug)).not.toEqual(
      expect.arrayContaining([
        "cataract-surgery-recovery",
        "minor-eyelid-procedure",
        "punch-biopsy-skin-lesion",
        "skin-lesion-excision",
      ])
    );
    const setup = await loadOwnerGettingStarted(clinic.id, "admin");
    const mixedDetail = setup?.items.find(
      (item) => item.id === "guide"
    )?.detail;
    expect(mixedDetail).toMatch(/published template/);
    expect(mixedDetail).not.toContain("these categories");
    expect(mixedDetail).not.toContain(OPHTHALMOLOGY_EMPTY_LIBRARY);
    expect(
      setup?.templateGroups.find(
        (group) => group.serviceCategory === "DERMATOLOGY"
      )?.templates
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ title: "Fictional dermatology page" }),
      ])
    );
    expect(
      setup?.templateGroups.find(
        (group) => group.serviceCategory === "OPHTHALMOLOGY"
      )?.templates
    ).toEqual([]);
    await db().guideTemplate.deleteMany({
      where: { slug: FICTIONAL_TEMPLATE_SLUG },
    });

    const cosmetic = await createClinic({
      slug: "p4b4cosm",
      plan: "ESSENTIAL",
      interval: "MONTHLY",
      categories: ["COSMETIC_AESTHETIC", "OPHTHALMOLOGY"],
    });
    const cosmeticSetup = await loadOwnerGettingStarted(
      cosmetic.clinic.id,
      "admin"
    );
    expect(
      cosmeticSetup?.items.find((item) => item.id === "guide")?.detail
    ).toContain("these categories");
    expect(
      cosmeticSetup?.templateGroups.find(
        (group) => group.serviceCategory === "OPHTHALMOLOGY"
      )?.templates
    ).toEqual([]);

    const authored = await createClinic({
      slug: "p4b4all",
      plan: "ESSENTIAL",
      interval: "MONTHLY",
      categories: ["ORAL_SURGERY", "PODIATRY", "DERMATOLOGY", "OPHTHALMOLOGY"],
    });
    const authoredSetup = await loadOwnerGettingStarted(
      authored.clinic.id,
      "admin"
    );
    expect(
      authoredSetup?.items.find((item) => item.id === "guide")?.detail
    ).toBe(
      `${ORAL_SURGERY_EMPTY_LIBRARY} ${PODIATRY_EMPTY_LIBRARY} ${DERMATOLOGY_EMPTY_LIBRARY} ${OPHTHALMOLOGY_EMPTY_LIBRARY}`
    );

    const dental = await createClinic({
      slug: "p4b4dent",
      plan: "ESSENTIAL",
      interval: "MONTHLY",
      categories: ["DENTAL"],
    });
    const dentalSetup = await loadOwnerGettingStarted(
      dental.clinic.id,
      "admin"
    );
    expect(JSON.stringify(dentalSetup)).not.toContain(
      OPHTHALMOLOGY_EMPTY_LIBRARY
    );
    expect(stripeSpy).not.toHaveBeenCalled();
  });
});
