"use client";

import { useEffect, useState } from "react";

import { MarketingPlanCta } from "@/app/(marketing)/components/marketing-plan-cta";
import { MarketingRevealCard } from "@/app/(marketing)/components/marketing-reveal";
import {
  cataloguePlanCta,
  SELECT_PLAN_LABEL,
  type MarketingRegistrationOffer,
} from "@/lib/marketing/registration-cta";
import {
  LAUNCH_PLANS,
  PRICING_TYPOGRAPHY_FEATURE_LABEL,
  PRICING_TYPOGRAPHY_FOOTNOTE_ID,
} from "@/lib/marketing/plans";
import type { RegistrationIntervalQuery } from "@/lib/marketing/registration-selection";
import { trackCommercialSelection } from "@/lib/telemetry/commercial-analytics";

import styles from "../marketing.module.css";

type LaunchPlan = (typeof LAUNCH_PLANS)[number];

function priceLines(plan: LaunchPlan, interval: RegistrationIntervalQuery) {
  if (plan.id === "group") {
    return { amount: "Custom pricing", cadence: null, secondary: null };
  }

  const monthlyPrice = plan.monthlyPrice;
  const annualPrice = plan.annualPrice;
  const annualNote = plan.annualNote;

  if (interval === "yearly") {
    return {
      amount: annualPrice,
      cadence: "per year",
      secondary: annualNote,
    };
  }

  return {
    amount: monthlyPrice,
    cadence: plan.cadence,
    secondary: null,
  };
}

function billingStatus(interval: RegistrationIntervalQuery): string {
  const essential = LAUNCH_PLANS.find((plan) => plan.id === "essential");
  const practice = LAUNCH_PLANS.find((plan) => plan.id === "practice");
  if (
    !essential?.monthlyPrice ||
    !essential.annualPrice ||
    !practice?.monthlyPrice ||
    !practice.annualPrice
  ) {
    return "";
  }

  if (interval === "yearly") {
    return `Annual billing. ${essential.name} ${essential.annualPrice} per year. ${practice.name} ${practice.annualPrice} per year. Annual plans include 2 months free.`;
  }

  return `Monthly billing. ${essential.name} ${essential.monthlyPrice} per month. ${practice.name} ${practice.monthlyPrice} per month.`;
}

function PriceLayer({
  active,
  amount,
  cadence,
}: {
  active: boolean;
  amount: string;
  cadence: string;
}) {
  return (
    <span
      className={styles.planPriceLayer}
      data-active={active ? "true" : "false"}
      aria-hidden={active ? undefined : true}
    >
      <span className={styles.planAmount}>{amount}</span>
      <span className={styles.planCadence}> {cadence}</span>
    </span>
  );
}

function CataloguePrice({
  plan,
  interval,
}: {
  plan: LaunchPlan & {
    monthlyPrice: string;
    annualPrice: string;
    cadence: string;
  };
  interval: RegistrationIntervalQuery;
}) {
  const annual = interval === "yearly";

  return (
    <p className={styles.planPrice}>
      <span className={styles.planPriceFigures}>
        <PriceLayer
          active={!annual}
          amount={plan.monthlyPrice}
          cadence={plan.cadence}
        />
        <PriceLayer
          active={annual}
          amount={plan.annualPrice}
          cadence="per year"
        />
      </span>
      {plan.annualNote ? (
        <span
          className={`${styles.planAnnual} ${styles.planSavings}`}
          data-visible={annual ? "true" : "false"}
          aria-hidden={annual ? undefined : true}
        >
          {plan.annualNote}
        </span>
      ) : null}
      {plan.trialNote ? (
        <span className={styles.planAnnual}>{plan.trialNote}</span>
      ) : null}
    </p>
  );
}

function StaticPrice({
  amount,
  cadence,
  secondary,
  trialNote,
}: {
  amount: string;
  cadence: string | null;
  secondary: string | null;
  trialNote: string | null;
}) {
  return (
    <p className={styles.planPrice}>
      <span className={styles.planAmount}>{amount}</span>
      {cadence ? <span className={styles.planCadence}> {cadence}</span> : null}
      {secondary ? (
        <span className={styles.planAnnual}>{secondary}</span>
      ) : null}
      {trialNote ? (
        <span className={styles.planAnnual}>{trialNote}</span>
      ) : null}
    </p>
  );
}

export function MarketingPlanCards({
  offer,
  interval = "monthly",
}: {
  offer: MarketingRegistrationOffer;
  interval?: RegistrationIntervalQuery;
}) {
  return (
    <div className={`${styles.planGrid} ${styles.headingFollow}`}>
      {LAUNCH_PLANS.map((plan, index) => {
        const price = priceLines(plan, offer.enabled ? interval : "monthly");
        const cta = cataloguePlanCta(plan, offer, interval);
        const selfServe = offer.enabled && cta.label === SELECT_PLAN_LABEL;
        const animatePrice = Boolean(
          offer.enabled && plan.monthlyPrice && plan.annualPrice && plan.cadence
        );

        return (
          <MarketingRevealCard
            key={plan.id}
            index={index}
            className={styles.planRevealSlot}
          >
            <article
              className={
                plan.recommended
                  ? `${styles.planCard} ${styles.planCardRecommended}`
                  : styles.planCard
              }
              aria-labelledby={`plan-${plan.id}`}
              data-plan-card={plan.id}
            >
              {plan.recommended ? (
                <p className={styles.planBadge}>Recommended</p>
              ) : (
                <p className={styles.planBadgeSpacer} aria-hidden="true">
                  &nbsp;
                </p>
              )}
              <h3 id={`plan-${plan.id}`}>{plan.name}</h3>
              {animatePrice &&
              plan.monthlyPrice &&
              plan.annualPrice &&
              plan.cadence ? (
                <CataloguePrice
                  plan={{
                    ...plan,
                    monthlyPrice: plan.monthlyPrice,
                    annualPrice: plan.annualPrice,
                    cadence: plan.cadence,
                  }}
                  interval={interval}
                />
              ) : (
                <StaticPrice
                  amount={price.amount ?? "Custom pricing"}
                  cadence={price.cadence}
                  secondary={price.secondary}
                  trialNote={plan.trialNote}
                />
              )}
              <p className={styles.planPosition}>{plan.position}</p>
              <ul className={styles.planFeatures}>
                {plan.features.map((feature) => (
                  <li key={feature}>
                    {feature}
                    {feature === PRICING_TYPOGRAPHY_FEATURE_LABEL ? (
                      <a
                        className={styles.planFootnoteRef}
                        href={`#${PRICING_TYPOGRAPHY_FOOTNOTE_ID}`}
                        aria-describedby={PRICING_TYPOGRAPHY_FOOTNOTE_ID}
                      >
                        <sup aria-hidden="true">*</sup>
                        <span className={styles.srOnly}>
                          Typography availability note
                        </span>
                      </a>
                    ) : null}
                  </li>
                ))}
              </ul>
              {plan.setupNotes ? (
                <div className={styles.planLocations}>
                  {plan.setupNotes.map((note) => (
                    <p key={note} className={styles.planLocationsNote}>
                      {note}
                    </p>
                  ))}
                </div>
              ) : null}
              <MarketingPlanCta
                href={cta.href}
                label={cta.label}
                recommended={plan.recommended}
                planId={selfServe ? plan.id : undefined}
                interval={selfServe ? interval : undefined}
                onSelect={
                  selfServe
                    ? () =>
                        trackCommercialSelection(
                          "Plan selection",
                          plan.id,
                          interval
                        )
                    : undefined
                }
              />
            </article>
          </MarketingRevealCard>
        );
      })}
    </div>
  );
}

export function MarketingSelfServePlans({
  registerHref,
}: {
  registerHref: string;
}) {
  const [interval, setInterval] =
    useState<RegistrationIntervalQuery>("monthly");
  const [announcement, setAnnouncement] = useState("");
  const [motionReady, setMotionReady] = useState(false);
  const offer: MarketingRegistrationOffer = { enabled: true, registerHref };

  useEffect(() => {
    setMotionReady(true);
  }, []);

  function selectInterval(next: RegistrationIntervalQuery) {
    setInterval(next);
    setAnnouncement(billingStatus(next));
  }

  return (
    <div
      className={styles.planMotion}
      data-motion={motionReady ? "ready" : undefined}
    >
      <fieldset className={styles.planInterval}>
        <legend>Billing interval</legend>
        <div className={styles.planIntervalControl} data-interval={interval}>
          <span
            className={styles.planIntervalIndicator}
            data-pricing-indicator=""
            aria-hidden="true"
          />
          <label className={styles.planIntervalOption}>
            <input
              className={styles.planIntervalInput}
              type="radio"
              name="pricing-interval"
              value="monthly"
              checked={interval === "monthly"}
              onChange={() => selectInterval("monthly")}
            />
            <span className={styles.planIntervalLabel}>Monthly</span>
          </label>
          <label className={styles.planIntervalOption}>
            <input
              className={styles.planIntervalInput}
              type="radio"
              name="pricing-interval"
              value="yearly"
              checked={interval === "yearly"}
              onChange={() => selectInterval("yearly")}
            />
            <span className={styles.planIntervalLabel}>Annual</span>
          </label>
        </div>
      </fieldset>
      <div
        id="pricing-billing-status"
        className={styles.srOnly}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement}
      </div>
      <MarketingPlanCards offer={offer} interval={interval} />
    </div>
  );
}
