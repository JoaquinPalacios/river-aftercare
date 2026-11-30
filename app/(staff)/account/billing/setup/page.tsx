import type { Metadata } from "next";
import Link from "next/link";

import { BillingSetupForm } from "@/app/(staff)/account/billing/setup/billing-setup-form";
import { OnboardingAssistance } from "@/app/(staff)/components/onboarding-assistance";
import { billingSetupFormDefaults } from "@/lib/billing/billing-setup-defaults";
import { findCurrentDocumentAcceptance } from "@/lib/billing/legal-acceptance";
import { CATALOGUE_TRIAL_DISCLOSURE } from "@/lib/billing/trial";
import { loadBillingPageContext } from "@/app/(staff)/account/billing/billing-context";
import {
  BILLING_COMPLETE_PATH,
  BILLING_STATUS_PATH,
} from "@/lib/billing/activation-gate";
import { AU_REGION_OPTIONS } from "@/lib/billing/billing-identity";
import {
  billingSetupCancelMessage,
  processingFollowUp,
} from "@/lib/billing/billing-presentation";
import { PRODUCT_NAME } from "@/lib/branding/product-name";
import { templateAvailabilityDisclosures } from "@/lib/marketing/specialty-template-availability";
import { getPrisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: `Billing setup · ${PRODUCT_NAME}`,
};

export default async function BillingSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const context = await loadBillingPageContext();
  const params = await searchParams;
  const cancelMessage = billingSetupCancelMessage(params.checkout);
  const membership = context.membership;
  const view = context.view;
  const templateDisclosures = membership
    ? templateAvailabilityDisclosures(
        (
          await getPrisma().clinicSiteServiceCategory.findMany({
            where: { clinicId: membership.clinic.id },
            select: { serviceCategory: true },
            distinct: ["serviceCategory"],
          })
        ).map((row) => row.serviceCategory)
      )
    : [];
  const priorTerms =
    membership &&
    membership.source !== "operator_support" &&
    membership.role === "ADMIN"
      ? await findCurrentDocumentAcceptance({
          clinicId: membership.clinic.id,
          userId: context.userId,
        })
      : null;

  return (
    <div className="staffBillingSetup mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-staff-muted">
          Account
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          Billing setup
        </h1>
      </header>

      {!membership || membership.source === "operator_support" ? (
        <p className="text-sm text-staff-muted" role="status">
          Clinic administrators complete payment after River Aftercare prepares
          the clinic.
        </p>
      ) : !view || view.presentation.kind === "support" ? (
        <p className="text-sm text-staff-muted" role="status">
          Billing for this clinic is arranged with River Aftercare. No online
          payment is required from this page.
        </p>
      ) : view.negotiatedOffer?.waitingForStart ? (
        <section
          className="rounded-xl border border-staff-line bg-staff-panel p-5"
          role="status"
        >
          <h2 className="text-lg font-semibold">
            {view.negotiatedOffer.planLabel}
          </h2>
          <p className="mt-2 text-sm">
            {view.negotiatedOffer.priceLabel}. {view.negotiatedOffer.taxLabel}.
          </p>
          <p className="mt-2 text-sm">
            Payment opens on {view.negotiatedOffer.startLabel}. Complimentary
            access does not start a charge on its own.
          </p>
          <p className="mt-2 text-sm text-staff-muted">
            {view.negotiatedOffer.policyLabel}
          </p>
        </section>
      ) : view.negotiatedOffer?.payable && membership.role === "ADMIN" ? (
        <BillingSetupForm
          clinicName={view.clinicName}
          planName={view.negotiatedOffer.planLabel}
          priceLabel={view.negotiatedOffer.priceLabel}
          annualNote={null}
          detailLines={[
            view.negotiatedOffer.taxLabel,
            `Payment from ${view.negotiatedOffer.startLabel}.`,
            view.negotiatedOffer.policyLabel,
          ]}
          capacityNote={null}
          contactHref={context.contactHref}
          termsHref={context.termsHref}
          privacyHref={context.privacyHref}
          regions={AU_REGION_OPTIONS}
          cancelMessage={cancelMessage}
          negotiatedTerms={{
            terms: view.negotiatedOffer.terms,
            policyLabel: view.negotiatedOffer.policyLabel,
          }}
          priorTermsAcceptance={
            priorTerms ? { source: priorTerms.source } : null
          }
          defaults={billingSetupFormDefaults({
            clinicName: view.clinicName,
            identity: view.identity,
            accountName: context.accountName,
            accountEmail: context.accountEmail,
          })}
        />
      ) : view.presentation.kind === "active" ? (
        <ActiveBilling view={view} />
      ) : view.presentation.kind === "inactive" ? (
        <InactiveBilling contactHref={context.contactHref} />
      ) : (view.presentation.kind === "processing" &&
          view.presentation.phase !== "complete_payment") ||
        view.presentation.kind === "retry" ? (
        <ProcessingBilling view={view} />
      ) : membership.role !== "ADMIN" ? (
        <section className="rounded-xl border border-staff-line bg-staff-panel p-5">
          <PlanSummary view={view} />
          <p className="mt-4 text-sm text-staff-muted" role="status">
            A clinic administrator needs to complete billing before the clinic
            can use River Aftercare.
          </p>
        </section>
      ) : view.summary ? (
        <>
          {view.presentation.kind === "processing" &&
          view.presentation.phase === "complete_payment" ? (
            <p className="text-sm" role="status">
              {processingFollowUp("complete_payment").message}
            </p>
          ) : null}
          <BillingSetupForm
            clinicName={view.clinicName}
            planName={view.summary.planName}
            priceLabel={
              view.promotion?.quote?.priceLabel ?? view.summary.priceLabel
            }
            annualNote={view.promotion?.quote ? null : view.summary.annualNote}
            detailLines={[
              ...(view.promotion?.quote?.detailLines ??
                view.summary.detailLines ??
                []),
              ...templateDisclosures,
            ]}
            capacityNote={view.summary.capacityNote}
            contactHref={context.contactHref}
            termsHref={context.termsHref}
            privacyHref={context.privacyHref}
            regions={AU_REGION_OPTIONS}
            cancelMessage={cancelMessage}
            trialNote={
              view.promotion?.quote
                ? null
                : view.catalogueTrialDisclosure
                  ? CATALOGUE_TRIAL_DISCLOSURE
                  : null
            }
            checkoutBlockedMessage={view.promotion?.checkoutBlockedMessage}
            priorTermsAcceptance={
              priorTerms ? { source: priorTerms.source } : null
            }
            defaults={billingSetupFormDefaults({
              clinicName: view.clinicName,
              identity: view.identity,
              accountName: context.accountName,
              accountEmail: context.accountEmail,
            })}
          />
        </>
      ) : (
        <p className="text-sm text-staff-muted" role="status">
          This clinic’s plan can’t be paid online. Contact River Aftercare.
        </p>
      )}

      {membership &&
      membership.source !== "operator_support" &&
      (view?.presentation.kind === "setup" ||
        (view?.presentation.kind === "processing" &&
          view.presentation.phase === "complete_payment")) ? (
        <OnboardingAssistance
          stage="billing_setup"
          contactHref={context.contactHref}
        />
      ) : null}
    </div>
  );
}

function PlanSummary({
  view,
}: {
  view: NonNullable<Awaited<ReturnType<typeof loadBillingPageContext>>["view"]>;
}) {
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-staff-muted">
        {view.clinicName}
      </p>
      <h2 className="mt-3 text-lg font-semibold">Your River Aftercare plan</h2>
      <p className="mt-3 text-xl font-semibold">
        {view.summary?.planName ?? view.planLabel}
      </p>
      <p className="mt-1 text-sm">
        {view.promotion?.quote?.priceLabel ?? view.summary?.priceLabel}
      </p>
      {view.promotion?.summary ? (
        <p className="mt-1 text-sm">{view.promotion.summary}</p>
      ) : null}
      {view.summary?.annualNote ? (
        <p className="mt-1 text-sm text-staff-muted">
          {view.summary.annualNote}
        </p>
      ) : null}
      {view.summary?.detailLines?.map((line) => (
        <p key={line} className="mt-1 text-sm">
          {line}
        </p>
      ))}
      {view.summary?.capacityNote ? (
        <p className="mt-2 text-sm text-staff-muted">
          {view.summary.capacityNote}
        </p>
      ) : null}
    </>
  );
}

function ProcessingBilling({
  view,
}: {
  view: NonNullable<Awaited<ReturnType<typeof loadBillingPageContext>>["view"]>;
}) {
  return (
    <section
      className="rounded-xl border border-staff-line bg-staff-panel p-5"
      role="status"
    >
      <PlanSummary view={view} />
      <p className="mt-4 text-sm">
        {view.presentation.kind === "processing"
          ? processingFollowUp(view.presentation.phase).message
          : "We haven’t confirmed payment yet. If you already submitted payment, you can leave this page and we’ll keep processing it."}
      </p>
      <Link
        href={BILLING_COMPLETE_PATH}
        className="staffBtn staffBtnSecondary mt-4 inline-flex h-11 items-center"
      >
        View payment status
      </Link>
    </section>
  );
}

function InactiveBilling({ contactHref }: { contactHref: string }) {
  return (
    <section
      className="rounded-xl border border-staff-line bg-staff-panel p-5"
      role="status"
    >
      <p className="staffStatusPill" data-tone="inactive">
        Not active
      </p>
      <h2 className="mt-4 text-lg font-semibold">
        Your River Aftercare subscription is not active.
      </h2>
      <p className="mt-2 text-sm text-staff-muted">
        Clinic access stays closed until a subscription is active. Contact River
        Aftercare if you need help continuing.
      </p>
      <a
        href={contactHref}
        className="staffBtn staffBtnSecondary mt-4 inline-flex h-11 items-center"
      >
        Contact River Aftercare
      </a>
    </section>
  );
}

function ActiveBilling({
  view,
}: {
  view: NonNullable<Awaited<ReturnType<typeof loadBillingPageContext>>["view"]>;
}) {
  const assisted =
    view.presentation.kind === "active" && view.presentation.assistedSetup;
  return (
    <section
      className="rounded-xl border border-staff-line bg-staff-panel p-5"
      role="status"
    >
      <p className="text-sm font-medium">
        Your River Aftercare subscription is active.
      </p>
      {assisted ? (
        <p className="mt-2 text-sm text-staff-muted">
          Your Practice plan is active. We’ll help you get your River Aftercare
          setup ready.
        </p>
      ) : null}
      <Link
        href="/dashboard"
        className="staffBtn staffBtnPrimary mt-4 inline-flex h-11 items-center"
      >
        Go to dashboard
      </Link>
      <Link
        href={BILLING_STATUS_PATH}
        className="mt-3 block text-sm font-medium text-staff-brand"
      >
        Billing status
      </Link>
    </section>
  );
}
