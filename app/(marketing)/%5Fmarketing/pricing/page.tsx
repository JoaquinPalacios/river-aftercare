import { JsonLd } from "@/app/(marketing)/components/json-ld";
import { MarketingAssistedClose } from "@/app/(marketing)/components/marketing-assisted-close";
import {
  MarketingRevealCard,
  MarketingRevealGroup,
  MarketingRevealItem,
} from "@/app/(marketing)/components/marketing-experience";
import { MarketingNumberedSteps } from "@/app/(marketing)/components/marketing-numbered-steps";
import { MarketingPageHero } from "@/app/(marketing)/components/marketing-page-hero";
import { MarketingPlanAssistance } from "@/app/(marketing)/components/marketing-plan-assistance";
import { MarketingPlanComparison } from "@/app/(marketing)/components/marketing-plan-comparison";
import {
  MarketingPlanCards,
  MarketingSelfServePlans,
} from "@/app/(marketing)/components/marketing-plan-cards";
import { MarketingShell } from "@/app/(marketing)/components/marketing-shell";
import { PRODUCT_NAME } from "@/lib/branding/product-name";
import {
  GUIDE_AVAILABILITY_NOTE,
  ONBOARDING_STEPS,
  PRICING_CURRENCY_LABEL,
  PRICING_NOTES,
  PRICING_TYPOGRAPHY_FOOTNOTE_ID,
  PRICING_TYPOGRAPHY_NOTE,
} from "@/lib/marketing/plans";
import { marketingConfiguredPublicLinks } from "@/lib/marketing/configured-public-links";
import { marketingRegistrationOffer } from "@/lib/marketing/registration-offer";
import { editorialRevealDelay } from "@/lib/marketing/reveal-timing";
import {
  generateMarketingMetadata,
  loadMarketingJsonLd,
} from "@/lib/seo/marketing-page";

import styles from "../../marketing.module.css";

export const dynamic = "error";

export const generateMetadata = () => generateMarketingMetadata("/pricing");

export default async function MarketingPricingPage() {
  const { staffHref } = marketingConfiguredPublicLinks();
  const jsonLd = await loadMarketingJsonLd("/pricing");
  const registration = marketingRegistrationOffer();

  return (
    <MarketingShell currentPath="/pricing" staffHref={staffHref}>
      <JsonLd data={jsonLd} />
      <main>
        <MarketingPageHero
          variant="pricing"
          eyebrow="Pricing"
          titleId="pricing-hero"
          title="Professional aftercare, built around your practice."
          intro="Choose the River Aftercare plan that suits your clinic, from branded digital patient guidance for a single location to flexible content management and multi-location support. Essential and Practice include a 14-day free trial."
        />

        <div className={styles.marketingSoft} data-mk-chapter="soft">
          <section className={styles.band} aria-labelledby="plans-heading">
            <div className={styles.inner}>
              <div className={styles.headingBlock}>
                <MarketingRevealGroup>
                  <MarketingRevealItem delay={0}>
                    <p className={styles.eyebrow}>Plans</p>
                  </MarketingRevealItem>
                  <MarketingRevealItem delay={editorialRevealDelay(1)}>
                    <h2 id="plans-heading" className={styles.sectionTitle}>
                      Choose the plan that fits your practice
                    </h2>
                  </MarketingRevealItem>
                  <MarketingRevealItem delay={editorialRevealDelay(2)}>
                    <p className={styles.copy}>
                      Durable aftercare URLs under the clinic brand, so staff
                      are not left maintaining awkward PDFs and scattered web
                      pages. {PRICING_CURRENCY_LABEL}
                    </p>
                  </MarketingRevealItem>
                </MarketingRevealGroup>
              </div>
              {registration.enabled ? (
                <MarketingSelfServePlans
                  registerHref={registration.registerHref}
                />
              ) : (
                <MarketingPlanCards offer={registration} />
              )}
              <p
                id={PRICING_TYPOGRAPHY_FOOTNOTE_ID}
                className={styles.planFootnote}
                role="note"
              >
                {PRICING_TYPOGRAPHY_NOTE}
              </p>
              <MarketingPlanComparison />
              {registration.enabled ? <MarketingPlanAssistance /> : null}
            </div>
          </section>

          <section
            className={`${styles.band} ${styles.flowSection}`}
            aria-labelledby="onboarding-heading"
          >
            <div className={`${styles.inner} ${styles.onboardingLayout}`}>
              <div className={styles.headingBlock}>
                <MarketingRevealGroup>
                  <MarketingRevealItem delay={0}>
                    <p className={styles.eyebrow}>Onboarding</p>
                  </MarketingRevealItem>
                  <MarketingRevealItem delay={editorialRevealDelay(1)}>
                    <h2 id="onboarding-heading" className={styles.sectionTitle}>
                      Start with trusted guidance, then make it yours
                    </h2>
                  </MarketingRevealItem>
                  <MarketingRevealItem delay={editorialRevealDelay(2)}>
                    <p className={styles.copy}>
                      {PRODUCT_NAME} helps the clinic turn approved aftercare
                      into a durable branded patient experience.
                    </p>
                  </MarketingRevealItem>
                </MarketingRevealGroup>
              </div>
              <div className={styles.onboardingSteps}>
                <MarketingNumberedSteps items={ONBOARDING_STEPS} />
              </div>
              <MarketingRevealCard
                index={ONBOARDING_STEPS.length}
                className={styles.onboardingNote}
              >
                <p className={styles.copy}>{GUIDE_AVAILABILITY_NOTE}</p>
              </MarketingRevealCard>
            </div>
          </section>
        </div>

        <div className={styles.marketingShowcase} data-mk-chapter="showcase">
          <section className={styles.band} aria-labelledby="notes-heading">
            <div className={styles.inner}>
              <div className={styles.headingBlock}>
                <MarketingRevealGroup>
                  <MarketingRevealItem delay={0}>
                    <p className={styles.eyebrow}>Subscription benefits</p>
                  </MarketingRevealItem>
                  <MarketingRevealItem delay={editorialRevealDelay(1)}>
                    <h2 id="notes-heading" className={styles.sectionTitle}>
                      What these prices include
                    </h2>
                  </MarketingRevealItem>
                </MarketingRevealGroup>
              </div>
              <div className={`${styles.noteGrid} ${styles.headingFollow}`}>
                {PRICING_NOTES.map((note, index) => (
                  <MarketingRevealCard
                    key={note.title}
                    index={index}
                    className={styles.noteCard}
                  >
                    <h3>{note.title}</h3>
                    <p>{note.body}</p>
                  </MarketingRevealCard>
                ))}
              </div>
            </div>
          </section>
        </div>

        {registration.enabled ? null : (
          <div className={styles.marketingClosing} data-mk-chapter="closing">
            <section
              className={styles.ctaBlock}
              aria-labelledby="pricing-closing"
            >
              <MarketingRevealGroup>
                <div className={`${styles.inner} ${styles.closingCta}`}>
                  <div className={styles.closingCtaCopy}>
                    <MarketingRevealItem delay={0}>
                      <p className={styles.eyebrow}>Get started</p>
                      <h2 id="pricing-closing">Tell us about your practice.</h2>
                      <p className={styles.copy}>
                        Tell us how your clinic currently shares aftercare
                        guidance. We&apos;ll walk through branded {PRODUCT_NAME}{" "}
                        pages and what launch looks like for your practice.
                      </p>
                    </MarketingRevealItem>
                  </div>
                  <MarketingRevealItem delay={editorialRevealDelay(1)}>
                    <MarketingAssistedClose primaryLabel="Request a demo" />
                  </MarketingRevealItem>
                </div>
              </MarketingRevealGroup>
            </section>
          </div>
        )}
      </main>
    </MarketingShell>
  );
}
