"use client";

import { useState } from "react";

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

function priceLines(
  plan: (typeof LAUNCH_PLANS)[number],
  interval: RegistrationIntervalQuery
) {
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
      secondary: annualNote
        ? `${monthlyPrice} per month — ${annualNote}`
        : `${monthlyPrice} per month`,
    };
  }

  return {
    amount: monthlyPrice,
    cadence: plan.cadence,
    secondary: `${annualPrice}/year${annualNote ? ` — ${annualNote}` : ""}`,
  };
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
              <p className={styles.planPrice}>
                <span className={styles.planAmount}>{price.amount}</span>
                {price.cadence ? (
                  <span className={styles.planCadence}> {price.cadence}</span>
                ) : null}
                {price.secondary ? (
                  <span className={styles.planAnnual}>{price.secondary}</span>
                ) : null}
                {plan.trialNote ? (
                  <span className={styles.planAnnual}>{plan.trialNote}</span>
                ) : null}
              </p>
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
  const offer: MarketingRegistrationOffer = { enabled: true, registerHref };

  return (
    <>
      <fieldset className={styles.planInterval}>
        <legend>Billing interval</legend>
        <label className={styles.planIntervalOption}>
          <input
            type="radio"
            name="pricing-interval"
            value="monthly"
            checked={interval === "monthly"}
            onChange={() => setInterval("monthly")}
          />
          Monthly
        </label>
        <label className={styles.planIntervalOption}>
          <input
            type="radio"
            name="pricing-interval"
            value="yearly"
            checked={interval === "yearly"}
            onChange={() => setInterval("yearly")}
          />
          Annual
        </label>
      </fieldset>
      <MarketingPlanCards offer={offer} interval={interval} />
    </>
  );
}
