import Link from "next/link";

import {
  MarketingRevealCard,
  MarketingRevealGroup,
  MarketingRevealHero,
  MarketingRevealItem,
  MarketingRevealPreview,
} from "@/app/(marketing)/components/marketing-experience";
import { MarketingNumberedSteps } from "@/app/(marketing)/components/marketing-numbered-steps";
import { MarketingPillars } from "@/app/(marketing)/components/marketing-pillars";
import { MarketingProcess } from "@/app/(marketing)/components/marketing-process";
import { MarketingProductAssembly } from "@/app/(marketing)/components/marketing-product-assembly";
import { MarketingAssistedClose } from "@/app/(marketing)/components/marketing-assisted-close";
import { MarketingPrimaryAnchor } from "@/app/(marketing)/components/marketing-primary-anchor";
import { MarketingProductPreview } from "@/app/(marketing)/components/marketing-product-preview";
import { JsonLd } from "@/app/(marketing)/components/json-ld";
import { MarketingShell } from "@/app/(marketing)/components/marketing-shell";
import { MarketingPrimaryLink } from "@/app/(marketing)/components/marketing-primary-link";
import {
  GET_STARTED_LABEL,
  VIEW_PLANS_LABEL,
} from "@/lib/marketing/registration-cta";
import { marketingRegistrationOffer } from "@/lib/marketing/registration-offer";
import { MarketingWave } from "@/app/(marketing)/components/marketing-wave";
import { PRODUCT_NAME } from "@/lib/branding/product-name";
import { clinicDirectory } from "@/lib/marketing/clinic-verticals";
import type { SpecialtyReleaseView } from "@/lib/marketing/specialty-directory";
import { MARKETING_DEMO_PATIENT_THEME_CSS } from "@/lib/marketing/demo-patient-preview";
import { marketingConfiguredPublicLinks } from "@/lib/marketing/configured-public-links";
import { editorialRevealDelay } from "@/lib/marketing/reveal-timing";
import {
  demoViewAnalytics,
  knownCommercialLinkAnalytics,
} from "@/lib/telemetry/google-tag-manager/attributes";
import {
  generateMarketingMetadata,
  loadMarketingJsonLd,
} from "@/lib/seo/marketing-page";

import styles from "../marketing.module.css";

const MarketingReveal = {
  Card: MarketingRevealCard,
  Group: MarketingRevealGroup,
  Hero: MarketingRevealHero,
  Item: MarketingRevealItem,
  Preview: MarketingRevealPreview,
};

const FRICTION = [
  "Printed handouts, PDFs and verbal instructions can be difficult for patients to revisit.",
  "Paper is easy to lose once the appointment ends.",
  `Generic handouts can feel disconnected from the clinic. ${PRODUCT_NAME} brings your clinic-approved guidance together in a branded digital experience that remains accessible after the appointment.`,
] as const;

const BRAND_DIMENSIONS = [
  {
    key: "name",
    title: "Your name",
    copy: "The clinic remains recognisable to the patient.",
  },
  {
    key: "colours",
    title: "Your colours",
    copy: "The patient experience can reflect the clinic's visual identity.",
  },
  {
    key: "terminology",
    title: "Your terminology",
    copy: "Guidance can use language appropriate to the practice.",
  },
] as const;

export const dynamic = "error";

export const generateMetadata = () => generateMarketingMetadata("/");

export default async function MarketingHomePage(props?: {
  releaseView?: SpecialtyReleaseView;
}) {
  const releaseView = props?.releaseView === "platform" ? "platform" : "public";
  const clinicTypes = clinicDirectory("", releaseView);
  const { demoHref, staffHref } = marketingConfiguredPublicLinks();
  const registration = marketingRegistrationOffer();
  const jsonLd = await loadMarketingJsonLd("/");

  return (
    <MarketingShell
      currentPath="/"
      staffHref={staffHref}
      releaseView={releaseView}
    >
      <JsonLd data={jsonLd} />
      <style
        dangerouslySetInnerHTML={{ __html: MARKETING_DEMO_PATIENT_THEME_CSS }}
      />
      <main>
        <section
          className={`${styles.hero} ${styles.marketingBase}`}
          aria-labelledby="marketing-hero"
          data-mk-chapter="hero"
        >
          <div className={styles.heroFrame}>
            <MarketingReveal.Hero>
              <div className={`${styles.inner} ${styles.heroLayout}`}>
                <div className={styles.heroTitleBlock}>
                  <MarketingReveal.Item>
                    <p className={`${styles.eyebrow} ${styles.heroEyebrow}`}>
                      Digital patient aftercare for clinics and practices
                    </p>
                  </MarketingReveal.Item>
                  <MarketingReveal.Item>
                    <h1 id="marketing-hero" className={styles.heroTitle}>
                      Aftercare that still feels like your clinic.
                    </h1>
                  </MarketingReveal.Item>
                </div>
                <div className={styles.heroLower}>
                  <div className={styles.heroSupport}>
                    <MarketingReveal.Item>
                      <p className={`${styles.lede} ${styles.heroBody}`}>
                        Create and share clinic-branded treatment instructions,
                        recovery guidance and home-care plans that patients can
                        revisit anytime — by link or QR code, with no app or
                        patient login.
                      </p>
                    </MarketingReveal.Item>
                    <MarketingReveal.Item>
                      {registration.enabled ? (
                        <div
                          className={`${styles.actions} ${styles.heroActions}`}
                          data-mk-hero-actions=""
                        >
                          <MarketingPrimaryLink
                            href="/pricing"
                            {...knownCommercialLinkAnalytics(
                              "/pricing",
                              VIEW_PLANS_LABEL,
                              "hero"
                            )}
                          >
                            {VIEW_PLANS_LABEL}
                          </MarketingPrimaryLink>
                          <Link
                            className={`${styles.button} ${styles.secondary}`}
                            href="#how-it-works"
                          >
                            See how it works
                          </Link>
                        </div>
                      ) : (
                        <div
                          className={`${styles.actions} ${styles.heroActions}`}
                          data-mk-hero-actions=""
                        >
                          <MarketingPrimaryAnchor
                            href={demoHref}
                            {...demoViewAnalytics("hero")}
                          >
                            View the demo
                          </MarketingPrimaryAnchor>
                          <Link
                            className={`${styles.button} ${styles.secondary}`}
                            href="#how-it-works"
                          >
                            See how it works
                          </Link>
                        </div>
                      )}
                    </MarketingReveal.Item>
                  </div>
                  <MarketingReveal.Preview>
                    <MarketingProductPreview />
                  </MarketingReveal.Preview>
                </div>
              </div>
            </MarketingReveal.Hero>
          </div>
          <MarketingWave />
        </section>

        <div className={styles.marketingSoft} data-mk-chapter="soft">
          <section className={styles.band} aria-labelledby="problem-heading">
            <div className={styles.inner}>
              <MarketingReveal.Group>
                <MarketingReveal.Item delay={0}>
                  <p className={styles.eyebrow}>The problem</p>
                </MarketingReveal.Item>
                <div className={styles.problemGrid}>
                  <MarketingReveal.Item delay={editorialRevealDelay(1)}>
                    <h2 id="problem-heading" className={styles.problemTitle}>
                      Patients leave with instructions. They don&apos;t always
                      leave with clarity.
                    </h2>
                  </MarketingReveal.Item>
                  <MarketingNumberedSteps items={FRICTION} />
                </div>
              </MarketingReveal.Group>
            </div>
          </section>

          <section className={styles.band} aria-labelledby="product-heading">
            <MarketingReveal.Group>
              <div className={`${styles.inner} ${styles.productGrid}`}>
                <div className={styles.productCopy} data-mk-product-copy="">
                  <MarketingReveal.Item delay={0}>
                    <p className={styles.eyebrow}>The product</p>
                  </MarketingReveal.Item>
                  <MarketingReveal.Item delay={editorialRevealDelay(1)}>
                    <h2 id="product-heading">
                      A branded patient aftercare home that stays available.
                    </h2>
                  </MarketingReveal.Item>
                  <MarketingReveal.Item delay={editorialRevealDelay(2)}>
                    <p className={styles.copy}>
                      {PRODUCT_NAME} gives each clinic a simple, branded place
                      for the guidance patients need after treatment or between
                      visits. Patients can return to the same clinic-owned
                      experience without creating an account or installing an
                      app.
                    </p>
                  </MarketingReveal.Item>
                </div>
                <div className={styles.productVisual} data-mk-product-visual="">
                  <MarketingProductAssembly />
                </div>
              </div>
            </MarketingReveal.Group>
          </section>

          <section
            id="how-it-works"
            className={`${styles.band} ${styles.flowSection}`}
            aria-labelledby="how-heading"
          >
            <div className={styles.inner}>
              <div className={styles.headingBlock}>
                <MarketingReveal.Group>
                  <MarketingReveal.Item delay={0}>
                    <p className={styles.eyebrow}>How it works</p>
                  </MarketingReveal.Item>
                  <MarketingReveal.Item delay={editorialRevealDelay(1)}>
                    <h2 id="how-heading" className={styles.sectionTitle}>
                      From clinic-approved guidance to a page patients keep
                    </h2>
                  </MarketingReveal.Item>
                </MarketingReveal.Group>
              </div>
              <MarketingProcess />
            </div>
          </section>

          <section className={styles.band} aria-labelledby="why-heading">
            <div className={styles.inner}>
              <div className={styles.headingBlock}>
                <MarketingReveal.Group>
                  <MarketingReveal.Item delay={0}>
                    <p className={styles.eyebrow}>Why clinics use it</p>
                  </MarketingReveal.Item>
                  <MarketingReveal.Item delay={editorialRevealDelay(1)}>
                    <h2 id="why-heading" className={styles.sectionTitle}>
                      Consistent aftercare, under your clinic&apos;s brand
                    </h2>
                  </MarketingReveal.Item>
                </MarketingReveal.Group>
              </div>
              <MarketingPillars />
            </div>
          </section>

          <section className={styles.band} aria-labelledby="brand-heading">
            <MarketingReveal.Group>
              <div className={`${styles.inner} ${styles.brandGrid}`}>
                <div className={styles.brandCopy} data-mk-brand-copy="">
                  <MarketingReveal.Item delay={0}>
                    <p className={styles.eyebrow}>Brand flexibility</p>
                  </MarketingReveal.Item>
                  <MarketingReveal.Item delay={editorialRevealDelay(1)}>
                    <h2 id="brand-heading">
                      Your clinic stays visible after the appointment.
                    </h2>
                  </MarketingReveal.Item>
                  <MarketingReveal.Item delay={editorialRevealDelay(2)}>
                    <p className={styles.copy}>
                      {PRODUCT_NAME} keeps the patient experience consistent
                      while giving each clinic room to carry its own identity
                      into the guidance patients revisit.
                    </p>
                  </MarketingReveal.Item>
                </div>
                <div className={styles.brandVisual} data-mk-brand-visual="">
                  <MarketingReveal.Item delay={editorialRevealDelay(3)} preview>
                    <div
                      className={styles.brandIdentity}
                      data-mk-brand-identity=""
                    >
                      {BRAND_DIMENSIONS.map((dimension) => (
                        <article
                          key={dimension.key}
                          className={styles.brandDimension}
                        >
                          <h3>{dimension.title}</h3>
                          <p>{dimension.copy}</p>
                          <BrandDimensionSample kind={dimension.key} />
                        </article>
                      ))}
                    </div>
                  </MarketingReveal.Item>
                </div>
              </div>
            </MarketingReveal.Group>
          </section>
        </div>

        <div
          className={`${styles.marketingShowcase} ${styles.workflowShowcase}`}
          data-mk-chapter="showcase"
          data-mk-workflow-showcase=""
        >
          <section
            id="clinic-types"
            className={styles.band}
            aria-labelledby="clinic-types-heading"
          >
            <div className={styles.inner}>
              <div className={styles.headingBlock}>
                <MarketingReveal.Group>
                  <MarketingReveal.Item delay={0}>
                    <p className={styles.eyebrow}>
                      Built for different kinds of care
                    </p>
                  </MarketingReveal.Item>
                  <MarketingReveal.Item delay={editorialRevealDelay(1)}>
                    <h2
                      id="clinic-types-heading"
                      className={`${styles.sectionTitle} ${styles.workflowTitle}`}
                    >
                      One aftercare platform. Different clinic workflows.
                    </h2>
                  </MarketingReveal.Item>
                  <MarketingReveal.Item delay={editorialRevealDelay(2)}>
                    <p className={styles.copy}>
                      {PRODUCT_NAME} adapts to the language and guidance
                      different treatment-based practices use, while keeping the
                      patient experience clear, branded and easy to revisit.
                    </p>
                  </MarketingReveal.Item>
                </MarketingReveal.Group>
              </div>
              {clinicTypes.items.length > 4 ? (
                <div
                  className={`${styles.clinicTypeGroups} ${styles.headingFollow}`}
                >
                  {clinicTypes.groups.map((group) => (
                    <section
                      key={group.id}
                      aria-labelledby={`clinic-group-${group.id}`}
                    >
                      <h3
                        id={`clinic-group-${group.id}`}
                        className={styles.clinicTypeGroupLabel}
                      >
                        {group.label}
                      </h3>
                      <div className={styles.clinicTypeGrid}>
                        {group.items.map((item) => (
                          <Link
                            key={item.href}
                            className={styles.clinicTypeCard}
                            href={item.href}
                            data-vertical={item.themeId}
                          >
                            <h3>{item.cardTitle}</h3>
                            <p>{item.cardCopy}</p>
                          </Link>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              ) : (
                <div
                  className={`${styles.clinicTypeGrid} ${styles.headingFollow}`}
                >
                  {clinicTypes.items.map((item, index) => (
                    <MarketingReveal.Card
                      key={item.href}
                      index={index}
                      className={styles.clinicTypeSlot}
                    >
                      <Link
                        className={styles.clinicTypeCard}
                        href={item.href}
                        data-vertical={item.themeId}
                      >
                        <h3>{item.cardTitle}</h3>
                        <p>{item.cardCopy}</p>
                      </Link>
                    </MarketingReveal.Card>
                  ))}
                </div>
              )}
              <MarketingReveal.Card
                index={clinicTypes.items.length}
                className={styles.clinicTypeMore}
              >
                <Link className={styles.textLink} href="/clinics">
                  Explore all clinic types →
                </Link>
              </MarketingReveal.Card>
            </div>
          </section>
        </div>

        <div className={styles.marketingClosing} data-mk-chapter="closing">
          <section
            id="see-it"
            className={styles.ctaBlock}
            aria-labelledby="closing-heading"
          >
            <MarketingReveal.Group>
              <div className={`${styles.inner} ${styles.closingCta}`}>
                <div className={styles.closingCtaCopy}>
                  <MarketingReveal.Item delay={0}>
                    <p className={styles.eyebrow}>Get started</p>
                    <h2 id="closing-heading">Bring your aftercare online.</h2>
                    <p className={styles.copy}>
                      Create your clinic&apos;s branded aftercare experience.
                      Choose the plan that fits your practice and start sharing
                      clear, accessible guidance with your patients.
                    </p>
                  </MarketingReveal.Item>
                </div>
                <MarketingReveal.Item delay={editorialRevealDelay(1)}>
                  {registration.enabled ? (
                    <div className={styles.closingCtaAction}>
                      <MarketingPrimaryLink
                        href="/pricing"
                        {...knownCommercialLinkAnalytics(
                          "/pricing",
                          GET_STARTED_LABEL,
                          "close"
                        )}
                      >
                        {GET_STARTED_LABEL}
                      </MarketingPrimaryLink>
                    </div>
                  ) : (
                    <MarketingAssistedClose primaryLabel="Request a demo" />
                  )}
                </MarketingReveal.Item>
              </div>
            </MarketingReveal.Group>
          </section>
        </div>
      </main>
    </MarketingShell>
  );
}

function BrandDimensionSample({
  kind,
}: {
  kind: (typeof BRAND_DIMENSIONS)[number]["key"];
}) {
  if (kind === "name") {
    return (
      <div className={styles.brandSample} aria-hidden="true">
        <span className={styles.brandName}>
          <span className={styles.brandNameMark} />
          Your clinic
        </span>
      </div>
    );
  }

  if (kind === "colours") {
    return (
      <div className={styles.brandSample}>
        <div className={styles.brandSwatches} aria-hidden="true">
          <span
            className={`${styles.brandSwatch} ${styles.brandTeal}`}
            data-mk-brand-swatch=""
          />
          <span
            className={`${styles.brandSwatch} ${styles.brandNavy}`}
            data-mk-brand-swatch=""
          />
          <span
            className={`${styles.brandSwatch} ${styles.brandWarm}`}
            data-mk-brand-swatch=""
          />
        </div>
        <p className={styles.brandSampleCaption}>Sample clinic identities</p>
      </div>
    );
  }

  return (
    <div className={styles.brandSample} aria-hidden="true">
      <span className={styles.brandTerm}>Post-treatment instructions</span>
      <span className={styles.brandTerm}>Recovery instructions</span>
    </div>
  );
}
