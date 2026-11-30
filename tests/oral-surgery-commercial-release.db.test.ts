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

import {
  generateAccountToken,
  hashAccountToken,
} from "@/lib/auth/account-token";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { provisionRegisteredClinic } from "@/lib/auth/provision-registration-clinic";
import { requestRegistrationVerification } from "@/lib/auth/request-registration";
import { REGISTRATION_INTENT_GENERIC_MESSAGE } from "@/lib/auth/registration-copy";
import { isCommerciallySelectableServiceCategory } from "@/lib/aftercare/service-category";
import { getPublishedPracticeGuide } from "@/lib/aftercare/get-published-practice-guide";
import { decideClinicProductAccess } from "@/lib/billing/activation-gate";
import {
  projectEntitlement,
  type LocalEntitlementSnapshot,
} from "@/lib/billing/projection";
import {
  CATALOGUE_TRIAL_PERIOD_DAYS,
  catalogueTrialDaysForState,
} from "@/lib/billing/trial";
import * as stripeClient from "@/lib/billing/stripe-client";
import { CLINICAL_REVIEW_HOLD_SLUGS } from "@/lib/canonical-templates/clinical-review-hold";
import { createCustomPracticeGuide } from "@/lib/clinic-portal/create-practice-guide";
import { guideQrDownloadPath } from "@/lib/clinic-portal/guide-qr";
import { listCanonicalGuideTemplates } from "@/lib/clinic-portal/list-canonical-templates";
import { loadOwnerGettingStarted } from "@/lib/clinic-portal/load-owner-setup";
import { loadPublishedGuideShareTarget } from "@/lib/clinic-portal/published-guide-share";
import { publishPracticeGuide } from "@/lib/clinic-portal/publish-practice-guide";
import { savePracticeGuideDraft } from "@/lib/clinic-portal/save-practice-guide-draft";
import { ensurePrimarySiteForClinic } from "@/lib/clinics/primary-site-location.mjs";
import {
  ESSENTIAL_CUSTOM_GUIDE_LIMIT,
  PRACTICE_CUSTOM_GUIDE_LIMIT,
} from "@/lib/entitlements/plan-policy";
import { isLocalDevelopmentDatabase } from "@/lib/dev/database-target";
import {
  PRIVACY_ACKNOWLEDGEMENT_VERSION,
  TERMS_ACCEPTANCE_VERSION,
} from "@/lib/legal/status";
import {
  clearTransactionalEmailMemoryInbox,
  getTransactionalEmailMemoryInbox,
} from "@/lib/email/transactional-mailer";
import { getPrisma } from "@/lib/prisma";

const PASSWORD = "registration-secret-1";
const FICTIONAL_BODY =
  "This is a fictional practice page used to check publishing. It is not a clinical instruction.";
const local = isLocalDevelopmentDatabase(process.env.DATABASE_URL);
const describeDb = local ? describe : describe.skip;
const TRIAL_END = new Date("2026-12-14T00:00:00.000Z");
const PERIOD_START = new Date("2026-11-30T00:00:00.000Z");

const COMBINATIONS = [
  ["ESSENTIAL", "MONTHLY", "os4bem"],
  ["ESSENTIAL", "YEARLY", "os4bey"],
  ["PRACTICE", "MONTHLY", "os4bpm"],
  ["PRACTICE", "YEARLY", "os4bpy"],
] as const;

const stripeSpy = vi
  .spyOn(stripeClient, "getStripeClient")
  .mockImplementation(() => {
    throw new Error("stripe_called");
  });

function db(): PrismaClient {
  return getPrisma();
}

const MAIL_CASES = [
  ["ESSENTIAL", "MONTHLY", "os4bmailm"],
  ["PRACTICE", "YEARLY", "os4bmaily"],
] as const;

async function cleanup() {
  const emails = [...COMBINATIONS, ...MAIL_CASES].map(
    ([, , key]) => `${key}@example.test`
  );
  const slugs = [...COMBINATIONS, ...MAIL_CASES].map(([, , key]) => key);
  await db().session.deleteMany({ where: { user: { email: { in: emails } } } });
  await db().clinic.deleteMany({ where: { slug: { in: slugs } } });
  await db().user.deleteMany({ where: { email: { in: emails } } });
  await db().clinicRegistrationIntent.deleteMany({
    where: { email: { in: emails } },
  });
}

async function insertIntent(
  commercialPlan: "ESSENTIAL" | "PRACTICE",
  billingInterval: "MONTHLY" | "YEARLY",
  slug: string
) {
  const rawToken = generateAccountToken();
  await db().clinicRegistrationIntent.create({
    data: {
      email: `${slug}@example.test`,
      ownerName: "Harbour Owner",
      passwordHash: hashPassword(PASSWORD),
      practiceName: "Harbour Oral Surgery",
      slug,
      serviceCategories: ["ORAL_SURGERY"],
      commercialPlan,
      billingInterval,
      termsVersion: TERMS_ACCEPTANCE_VERSION,
      privacyVersionAcknowledged: PRIVACY_ACKNOWLEDGEMENT_VERSION,
      tokenHash: hashAccountToken(rawToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });
  return rawToken;
}

describeDb("oral surgery empty-library customer workflow", () => {
  afterAll(async () => {
    stripeSpy.mockRestore();
    if (!local) {
      return;
    }
    await cleanup();
    await db().$disconnect();
  });

  it("follows the live selectable gate for all four registration combinations", async () => {
    await cleanup();
    const selectable = isCommerciallySelectableServiceCategory("ORAL_SURGERY");

    for (const [plan, interval, slug] of COMBINATIONS) {
      const rawToken = await insertIntent(plan, interval, slug);
      if (!selectable) {
        await expect(
          provisionRegisteredClinic({ rawToken })
        ).rejects.toMatchObject({
          code: "invalid",
          message: "Choose only supported service categories.",
        });
        expect(await db().clinic.findUnique({ where: { slug } })).toBeNull();
        const intent = await db().clinicRegistrationIntent.findFirstOrThrow({
          where: { email: `${slug}@example.test` },
        });
        expect(intent.consumedAt).toBeNull();
        expect(intent.serviceCategories).toEqual(["ORAL_SURGERY"]);
        continue;
      }

      const result = await provisionRegisteredClinic({ rawToken });
      expect(result).toMatchObject({
        status: "provisioned",
        commercialPlan: plan,
        billingInterval: interval,
      });
      if (result.status !== "provisioned") {
        throw new Error("expected a provisioned clinic");
      }
      const clinic = await db().clinic.findUniqueOrThrow({
        where: { id: result.clinicId },
        include: {
          entitlement: true,
          billingProfile: true,
          sites: { include: { serviceCategories: true } },
          memberships: { include: { user: true } },
        },
      });
      expect(
        clinic.sites.flatMap((site) =>
          site.serviceCategories.map((row) => row.serviceCategory)
        )
      ).toEqual(["ORAL_SURGERY"]);
      expect(clinic.entitlement).toMatchObject({
        commercialPlan: plan,
        billingInterval: interval,
        billingStatus: "OFFER_PREPARED",
        entitlementStatus: "PENDING",
      });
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
      expect(
        verifyPassword(PASSWORD, clinic.memberships[0]?.user.passwordHash)
      ).toBe(true);
    }

    expect(stripeSpy).not.toHaveBeenCalled();
  });

  it("emails a verification link and provisions only when Oral surgery is selectable", async () => {
    await cleanup();
    clearTransactionalEmailMemoryInbox();
    const selectable = isCommerciallySelectableServiceCategory("ORAL_SURGERY");

    for (const [plan, interval, slug] of MAIL_CASES) {
      const email = `${slug}@example.test`;
      const result = await requestRegistrationVerification({
        email,
        password: PASSWORD,
        ownerName: "Harbour Owner",
        practiceName: "Harbour Oral Surgery",
        slug,
        serviceCategories: ["ORAL_SURGERY"],
        commercialPlan: plan,
        billingInterval: interval,
      });

      if (!selectable) {
        expect(result).toMatchObject({
          status: "invalid",
          field: "serviceCategories",
        });
        expect(
          getTransactionalEmailMemoryInbox().some(
            (message) => message.to === email
          )
        ).toBe(false);
        expect(await db().clinic.findUnique({ where: { slug } })).toBeNull();
        continue;
      }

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
      expect(provisioned.status).toBe("provisioned");
      const clinic = await db().clinic.findUniqueOrThrow({
        where: { slug },
        include: {
          entitlement: true,
          sites: { include: { serviceCategories: true } },
        },
      });
      expect(clinic.entitlement).toMatchObject({
        commercialPlan: plan,
        billingInterval: interval,
        billingStatus: "OFFER_PREPARED",
        entitlementStatus: "PENDING",
      });
      expect(
        clinic.sites.flatMap((site) =>
          site.serviceCategories.map((row) => row.serviceCategory)
        )
      ).toEqual(["ORAL_SURGERY"]);
      expect(
        catalogueTrialDaysForState({
          commercialPlan: plan,
          billingInterval: interval,
          billingStatus: "OFFER_PREPARED",
          entitlementStatus: "PENDING",
          stripeSubscriptionId: null,
          trialEndsAt: null,
        })
      ).toBe(14);
    }

    expect(stripeSpy).not.toHaveBeenCalled();
  });

  it.each([
    ["ESSENTIAL", "os4bem"],
    ["PRACTICE", "os4bpy"],
  ] as const)(
    "lets a stored %s oral surgery clinic publish its own guide",
    async (plan, slug) => {
      await cleanup();
      const userId = `${slug}_user`;
      await db().user.create({
        data: {
          id: userId,
          email: `${slug}@example.test`,
          name: "Harbour Owner",
          passwordHash: hashPassword(PASSWORD),
        },
      });
      const clinic = await db().clinic.create({
        data: {
          name: "Harbour Oral Surgery",
          slug,
          assistedOnboarding: true,
          memberships: { create: { userId, role: "ADMIN" } },
          entitlement: {
            create: {
              commercialPlan: plan,
              billingInterval: plan === "ESSENTIAL" ? "MONTHLY" : "YEARLY",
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
      await db().clinicSiteServiceCategory.create({
        data: {
          clinicSiteId: site.id,
          clinicId: clinic.id,
          serviceCategory: "ORAL_SURGERY",
        },
      });
      expect(
        catalogueTrialDaysForState({
          commercialPlan: plan,
          billingInterval: plan === "ESSENTIAL" ? "MONTHLY" : "YEARLY",
          billingStatus: "OFFER_PREPARED",
          entitlementStatus: "PENDING",
          stripeSubscriptionId: null,
          trialEndsAt: null,
        })
      ).toBe(14);
      expect(
        decideClinicProductAccess({
          membershipSource: "membership",
          entitlementStatus: "PENDING",
          billingStatus: "OFFER_PREPARED",
          assistedOnboarding: true,
        })
      ).toMatchObject({ kind: "billing_required" });

      const interval = (plan === "ESSENTIAL" ? "MONTHLY" : "YEARLY") as
        "MONTHLY" | "YEARLY";
      const previous: LocalEntitlementSnapshot = {
        commercialPlan: plan,
        billingInterval: interval,
        billingStatus: "OFFER_PREPARED" as const,
        entitlementStatus: "PENDING" as const,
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
        mappedPrice: {
          plan,
          interval,
        },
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
        mappedPrice: {
          plan,
          interval,
        },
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
      if (trialing.kind !== "apply") {
        throw new Error("expected the trial projection to apply");
      }
      await db().clinicEntitlement.update({
        where: { clinicId: clinic.id },
        data: {
          billingStatus: trialing.entitlement.billingStatus,
          entitlementStatus: trialing.entitlement.entitlementStatus,
          trialEndsAt: trialing.entitlement.trialEndsAt,
          paidThrough: null,
        },
      });
      expect(
        catalogueTrialDaysForState({
          commercialPlan: plan,
          billingInterval: plan === "ESSENTIAL" ? "MONTHLY" : "YEARLY",
          billingStatus: "TRIALING",
          entitlementStatus: "ACTIVE",
          stripeSubscriptionId: null,
          trialEndsAt: TRIAL_END,
        })
      ).toBeNull();

      const location = site.locations[0];
      if (!location) {
        throw new Error("missing root location");
      }
      await db().clinicSite.update({
        where: { id: site.id },
        data: {
          displayName: "Harbour Oral Surgery",
          logoUrl: "/brand/harbour-mark.svg",
          primaryColor: "#3b4bd1",
          accentColor: "#8ea0ff",
          themeMode: "SYSTEM",
        },
      });
      await db().clinicLocation.update({
        where: { id: location.id },
        data: {
          phone: "0255500194",
          emergencyInstructions:
            "This fictional page tells the reader to contact the practice.",
        },
      });

      const catalogue = await listCanonicalGuideTemplates(clinic.id);
      expect(catalogue.templates).toEqual([]);
      expect(catalogue.serviceCategories).toEqual(["ORAL_SURGERY"]);
      const held = await db().guideTemplate.findMany({
        where: { slug: { in: [...CLINICAL_REVIEW_HOLD_SLUGS] } },
        select: {
          revisions: { where: { status: "PUBLISHED" }, select: { id: true } },
        },
      });
      expect(held.every((row) => row.revisions.length === 0)).toBe(true);

      const setup = await loadOwnerGettingStarted(clinic.id, "admin");
      expect(
        setup?.items.find((item) => item.id === "categories")?.detail
      ).toBe("Oral surgery");
      expect(setup?.items.find((item) => item.id === "guide")).toMatchObject({
        detail:
          "Ready-made oral surgery templates are not currently available. Create a custom guide using your practice's own approved instructions.",
        actions: [
          { href: "/guides/new#custom-guide", label: "Create a custom guide" },
        ],
      });
      expect(JSON.stringify(setup)).not.toMatch(/biopsy|implant/);

      const created = await createCustomPracticeGuide({
        clinicId: clinic.id,
        actorUserId: userId,
        values: {
          title: "Harbour practice page",
          publicSlug: `${slug}-page`,
          serviceCategory: "ORAL_SURGERY",
        },
      });
      await savePracticeGuideDraft({
        clinicId: clinic.id,
        actorUserId: userId,
        values: {
          guideId: created.id,
          title: "Harbour practice page",
          publicSlug: `${slug}-page`,
          introduction: null,
          serviceCategory: "ORAL_SURGERY",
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
        now: new Date("2026-11-30T01:00:00.000Z"),
      });
      expect(patient?.template).toBeNull();
      expect(patient?.profile?.displayName).toBe("Harbour Oral Surgery");
      expect(patient?.profile?.primaryColor).toBe("#3b4bd1");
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
            serviceCategory: "ORAL_SURGERY",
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
              serviceCategory: "ORAL_SURGERY",
            },
          })
        ).rejects.toMatchObject({
          code: "custom_guide_limit",
          message: "Essential includes up to 2 original custom clinic guides.",
        });
      } else {
        expect(PRACTICE_CUSTOM_GUIDE_LIMIT).toBeGreaterThan(3);
        expect(
          await db().practiceGuide.count({ where: { clinicId: clinic.id } })
        ).toBe(3);
      }
      expect(stripeSpy).not.toHaveBeenCalled();
    }
  );
});
