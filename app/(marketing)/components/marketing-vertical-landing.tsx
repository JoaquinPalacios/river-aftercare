import Link from "next/link";

import {
  MarketingRevealCard,
  MarketingRevealGroup,
  MarketingRevealItem,
} from "@/app/(marketing)/components/marketing-experience";
import { MarketingAssistedClose } from "@/app/(marketing)/components/marketing-assisted-close";
import { MarketingFaq } from "@/app/(marketing)/components/marketing-faq";
import { MarketingPrimaryAnchor } from "@/app/(marketing)/components/marketing-primary-anchor";
import { marketingPrimaryClassName } from "@/app/(marketing)/components/marketing-primary-class";
import { MarketingShell } from "@/app/(marketing)/components/marketing-shell";
import { SpecialtyAcquisitionLink } from "@/app/(marketing)/components/specialty-acquisition-link";
import {
  MarketingVerticalHero,
  verticalHeroSecondary,
} from "@/app/(marketing)/components/marketing-vertical-hero";
import { JsonLd } from "@/app/(marketing)/components/json-ld";
import {
  SELF_SERVE_CLOSE_BODY,
  VIEW_PLANS_LABEL,
} from "@/lib/marketing/registration-cta";
import { marketingRegistrationOffer } from "@/lib/marketing/registration-offer";
import {
  demoViewAnalytics,
  knownCommercialLinkAnalytics,
} from "@/lib/telemetry/google-tag-manager/attributes";
import { editorialRevealDelay } from "@/lib/marketing/reveal-timing";
import type { SpecialtyReleaseView } from "@/lib/marketing/specialty-directory";
import type {
  VerticalContextLink,
  VerticalLandingContent,
} from "@/lib/marketing/vertical-landing";
import type { JsonLdGraph } from "@/lib/seo/json-ld";

import styles from "../marketing.module.css";

function ContextLinkSentence({ link }: { link: VerticalContextLink }) {
  return (
    <p className={styles.copy}>
      {link.before}
      <Link className={styles.legalInlineLink} href={link.href}>
        {link.label}
      </Link>
      {link.after}
    </p>
  );
}

function RequestDemoLink({ location }: { location: "hero" | "close" }) {
  return (
    <Link
      className={`${styles.legalInlineLink} ${styles.verticalDemoLink}`}
      href="/contact"
      {...knownCommercialLinkAnalytics("/contact", "Request a demo", location)}
    >
      Request a demo
    </Link>
  );
}

function LiveExampleAction({
  href,
  label,
  prominent,
}: {
  href: string | null;
  label: string;
  prominent?: boolean;
}) {
  const className = prominent
    ? undefined
    : `${styles.button} ${styles.secondary}`;
  if (!href) {
    return (
      <button
        type="button"
        className={prominent ? marketingPrimaryClassName() : className}
        disabled
        aria-disabled="true"
        data-live-example="unavailable"
      >
        {label}
      </button>
    );
  }
  if (prominent) {
    return (
      <MarketingPrimaryAnchor
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        data-live-example="ready"
        {...demoViewAnalytics("inline")}
      >
        {label}
      </MarketingPrimaryAnchor>
    );
  }
  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-live-example="ready"
      {...demoViewAnalytics("inline")}
    >
      {label}
    </a>
  );
}

export function MarketingVerticalLanding({
  content,
  staffHref,
  demoHref,
  exampleHref = null,
  jsonLd,
  releaseView = "public",
}: {
  content: VerticalLandingContent;
  staffHref: string;
  demoHref: string;
  exampleHref?: string | null;
  jsonLd: JsonLdGraph;
  releaseView?: SpecialtyReleaseView;
}) {
  const id = content.themeId;
  const isPublicDentalOrOralSurgery =
    releaseView === "public" &&
    (content.path === "/dental" || content.path === "/oral-surgery");
  const example = content.extras.find((extra) => extra.kind === "example");
  const anchorSecondary =
    content.hero.secondaryCta.kind === "anchor"
      ? content.hero.secondaryCta
      : null;
  const promotedDemo =
    exampleHref && anchorSecondary && content.hero.demoHeroLabel
      ? { href: exampleHref, label: content.hero.demoHeroLabel }
      : null;
  const exampleAction = example ? (
    <LiveExampleAction href={exampleHref} label={example.ctaLabel} />
  ) : null;
  const currentSecondary = promotedDemo ? (
    <LiveExampleAction href={promotedDemo.href} label={promotedDemo.label} />
  ) : (
    verticalHeroSecondary(content, demoHref)
  );
  const registration = marketingRegistrationOffer();
  const specialtySlug = content.path.slice(1);
  const fitLinkIndex =
    content.contextLink?.placement === "fit"
      ? content.extras.findIndex((extra) => extra.kind === "copy")
      : -1;
  const acquisitionLink = (ctaLocation: "hero" | "close" = "hero") =>
    registration.enabled ? (
      <SpecialtyAcquisitionLink
        specialty={specialtySlug}
        href="/pricing"
        ctaLocation={ctaLocation}
      >
        {VIEW_PLANS_LABEL}
      </SpecialtyAcquisitionLink>
    ) : null;
  return (
    <MarketingShell
      currentPath={content.path}
      staffHref={staffHref}
      verticalId={content.themeId}
      releaseView={releaseView}
    >
      <JsonLd data={jsonLd} />
      <main
        className={
          isPublicDentalOrOralSurgery && content.path === "/oral-surgery"
            ? styles.oralSurgeryLanding
            : undefined
        }
      >
        <MarketingVerticalHero
          content={content}
          heading={
            releaseView === "platform" ? content.hero.previewH1 : undefined
          }
          primaryHref={registration.enabled ? "/pricing" : "/contact"}
          primaryLabel={
            registration.enabled
              ? VIEW_PLANS_LABEL
              : content.hero.primaryCtaLabel
          }
          primary={acquisitionLink() ?? undefined}
          secondary={currentSecondary}
          extra={
            registration.enabled
              ? isPublicDentalOrOralSurgery && (
                  <RequestDemoLink location="hero" />
                )
              : promotedDemo
                ? undefined
                : exampleAction
          }
          note={
            isPublicDentalOrOralSurgery && (
              <p className={styles.verticalHeroPricing}>
                <Link className={styles.legalInlineLink} href="/pricing">
                  Plans from A$39/month
                </Link>
                . Essential and Practice include a 14-day free trial for
                eligible new clinics. A valid payment method is required.
              </p>
            )
          }
        />

        <section
          className={`${styles.verticalBand} ${styles.verticalSurfaceSoft}`}
          aria-labelledby={`${id}-problem`}
        >
          <div className={styles.inner}>
            <div className={`${styles.verticalIntro} ${styles.sectionStack}`}>
              <MarketingRevealGroup>
                <MarketingRevealItem delay={0}>
                  <p className={styles.eyebrow}>{content.problem.eyebrow}</p>
                </MarketingRevealItem>
                <MarketingRevealItem delay={editorialRevealDelay(1)}>
                  <h2 id={`${id}-problem`} className={styles.sectionTitle}>
                    {content.problem.h2}
                  </h2>
                </MarketingRevealItem>
              </MarketingRevealGroup>
            </div>
            <div className={styles.verticalProblemGrid}>
              {content.problem.cards.map((card, index) => (
                <MarketingRevealCard
                  key={card.title}
                  index={index}
                  className={styles.verticalProblemSlot}
                >
                  <article className={styles.verticalProblemCard}>
                    <h3>{card.title}</h3>
                    <p>{card.body}</p>
                  </article>
                </MarketingRevealCard>
              ))}
            </div>
          </div>
        </section>

        {/* Solution omits an eyebrow on purpose: problem has one, then the
            branded-home section leads with the H2 so the page can breathe. */}
        <section
          className={`${styles.verticalBand} ${styles.verticalSurfaceCanvas}`}
          aria-labelledby={`${id}-solution`}
        >
          <div className={styles.inner}>
            <div className={styles.verticalSolutionLayout}>
              <div
                className={`${styles.verticalSolutionCopy} ${styles.sectionStack}`}
              >
                <MarketingRevealGroup>
                  <MarketingRevealItem delay={0}>
                    <h2 id={`${id}-solution`} className={styles.sectionTitle}>
                      {content.solution.h2}
                    </h2>
                  </MarketingRevealItem>
                  <MarketingRevealItem delay={editorialRevealDelay(1)}>
                    <p className={styles.copy}>{content.solution.body}</p>
                    {content.contextLink?.placement === "solution" ? (
                      <ContextLinkSentence link={content.contextLink} />
                    ) : null}
                  </MarketingRevealItem>
                </MarketingRevealGroup>
              </div>
              <ul className={styles.verticalBenefitList}>
                {content.solution.benefits.map((card, index) => (
                  <MarketingRevealCard
                    key={card.title}
                    as="li"
                    index={index}
                    className={styles.verticalBenefitRow}
                  >
                    <h3>{card.title}</h3>
                    <p>{card.body}</p>
                  </MarketingRevealCard>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section
          className={`${styles.verticalBand} ${styles.verticalSurfaceSoft}`}
          aria-labelledby={`${id}-guidance`}
        >
          <div className={styles.inner}>
            <MarketingRevealGroup>
              <div
                className={`${styles.verticalGuidanceLayout} ${styles.sectionStack}`}
              >
                <div>
                  <MarketingRevealItem delay={0}>
                    <p className={styles.eyebrow}>{content.guidance.eyebrow}</p>
                  </MarketingRevealItem>
                  <MarketingRevealItem delay={editorialRevealDelay(1)}>
                    <h2 id={`${id}-guidance`} className={styles.sectionTitle}>
                      {content.guidance.h2}
                    </h2>
                  </MarketingRevealItem>
                  <MarketingRevealItem delay={editorialRevealDelay(2)}>
                    <p className={styles.copy}>{content.guidance.body}</p>
                    {content.guidance.items ? (
                      <ul className={styles.verticalExampleList}>
                        {content.guidance.items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    ) : null}
                    {isPublicDentalOrOralSurgery &&
                    content.guidance.procedureParagraph ? (
                      <p className={styles.copy}>
                        {content.guidance.procedureParagraph}
                      </p>
                    ) : null}
                  </MarketingRevealItem>
                </div>
                <aside className={styles.verticalGuidanceAside}>
                  {content.guidance.status ? (
                    <MarketingRevealItem delay={editorialRevealDelay(3)}>
                      <p className={styles.verticalStatus}>
                        <span className={styles.verticalStatusLabel}>
                          {content.guidance.status.label}
                        </span>
                        <span className={styles.verticalStatusValue}>
                          {content.guidance.status.value}
                        </span>
                      </p>
                    </MarketingRevealItem>
                  ) : null}
                  {content.guidance.boundary ? (
                    <MarketingRevealItem
                      delay={editorialRevealDelay(
                        content.guidance.status ? 4 : 3
                      )}
                    >
                      <p className={styles.verticalBoundary}>
                        {content.guidance.boundary}
                      </p>
                    </MarketingRevealItem>
                  ) : null}
                  {content.guidance.note ? (
                    <MarketingRevealItem
                      delay={editorialRevealDelay(
                        3 +
                          Number(Boolean(content.guidance.status)) +
                          Number(Boolean(content.guidance.boundary))
                      )}
                    >
                      <p className={styles.verticalNote}>
                        {content.guidance.note}
                      </p>
                    </MarketingRevealItem>
                  ) : null}
                </aside>
              </div>
            </MarketingRevealGroup>
          </div>
        </section>

        {/* Workflow also stays eyebrow-free: guidance carries the label,
            then the numbered rail starts from the H2. */}
        <section
          id="workflow"
          className={`${styles.verticalBand} ${styles.verticalSurfaceCanvas}`}
          aria-labelledby={`${id}-workflow`}
        >
          <div className={styles.inner}>
            <div className={`${styles.verticalIntro} ${styles.sectionStack}`}>
              <MarketingRevealGroup>
                <MarketingRevealItem delay={0}>
                  <h2 id={`${id}-workflow`} className={styles.sectionTitle}>
                    {content.workflow.h2}
                  </h2>
                </MarketingRevealItem>
                {promotedDemo && !example && anchorSecondary ? (
                  <MarketingRevealItem delay={editorialRevealDelay(1)}>
                    <div className={styles.actions}>
                      <Link
                        className={`${styles.button} ${styles.secondary}`}
                        href={anchorSecondary.href}
                      >
                        {anchorSecondary.label}
                      </Link>
                    </div>
                  </MarketingRevealItem>
                ) : null}
              </MarketingRevealGroup>
            </div>
            <div className={styles.verticalRailWrap}>
              <MarketingRevealItem
                as="span"
                delay={0}
                rail
                className={styles.verticalRailLine}
                ariaHidden
              >
                {null}
              </MarketingRevealItem>
              <ol className={styles.verticalRail}>
                {content.workflow.steps.map((step, index) => (
                  <MarketingRevealCard
                    key={step.title}
                    as="li"
                    index={index}
                    className={styles.verticalRailStep}
                  >
                    <span
                      className={styles.verticalRailIndex}
                      aria-hidden="true"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className={styles.verticalRailCopy}>
                      <h3>{step.title}</h3>
                      <p>{step.body}</p>
                    </div>
                  </MarketingRevealCard>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {content.extras.map((extra, index) =>
          extra.kind === "demo" || extra.kind === "example" ? (
            <section
              key={extra.h2}
              className={`${styles.verticalBand} ${styles.verticalSurfaceShowcase}`}
              aria-labelledby={`${id}-demo`}
            >
              <div className={styles.inner}>
                <MarketingRevealGroup>
                  <div
                    className={`${styles.verticalProofLayout} ${styles.sectionStack}`}
                  >
                    <div>
                      <MarketingRevealItem delay={0}>
                        <p className={styles.eyebrow}>{extra.eyebrow}</p>
                      </MarketingRevealItem>
                      <MarketingRevealItem delay={editorialRevealDelay(1)}>
                        <h2 id={`${id}-demo`} className={styles.sectionTitle}>
                          {extra.h2}
                        </h2>
                      </MarketingRevealItem>
                      <MarketingRevealItem delay={editorialRevealDelay(2)}>
                        <p className={styles.copy}>{extra.body}</p>
                        <div className={styles.actions}>
                          {extra.kind === "example" ? (
                            <LiveExampleAction
                              href={exampleHref}
                              label={extra.ctaLabel}
                              prominent
                            />
                          ) : (
                            <MarketingPrimaryAnchor
                              href={demoHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              {...demoViewAnalytics("inline")}
                            >
                              {extra.ctaLabel}
                            </MarketingPrimaryAnchor>
                          )}
                          {extra.kind === "example" &&
                          promotedDemo &&
                          anchorSecondary ? (
                            <Link
                              className={`${styles.button} ${styles.secondary}`}
                              href={anchorSecondary.href}
                            >
                              {anchorSecondary.label}
                            </Link>
                          ) : null}
                        </div>
                      </MarketingRevealItem>
                    </div>
                    <MarketingRevealItem delay={editorialRevealDelay(2)}>
                      <div className={styles.verticalProofPanel}>
                        <p className={styles.verticalProofKicker}>
                          {extra.preview.kicker}
                        </p>
                        <p className={styles.verticalProofTitle}>
                          {extra.preview.title}
                        </p>
                        <ul className={styles.verticalProofFacts}>
                          {extra.preview.facts.map((fact) => (
                            <li key={fact}>{fact}</li>
                          ))}
                        </ul>
                      </div>
                    </MarketingRevealItem>
                  </div>
                </MarketingRevealGroup>
              </div>
            </section>
          ) : (
            <section
              key={extra.h2}
              className={`${styles.verticalBand} ${styles.verticalSurfaceShowcase}`}
              aria-labelledby={`${id}-extra`}
            >
              <div className={styles.inner}>
                <div
                  className={`${styles.verticalFitLayout} ${styles.sectionStack}`}
                >
                  <MarketingRevealGroup>
                    <MarketingRevealItem delay={0}>
                      <p className={styles.eyebrow}>{extra.eyebrow}</p>
                    </MarketingRevealItem>
                    <MarketingRevealItem delay={editorialRevealDelay(1)}>
                      <h2 id={`${id}-extra`} className={styles.sectionTitle}>
                        {extra.h2}
                      </h2>
                    </MarketingRevealItem>
                    <MarketingRevealItem delay={editorialRevealDelay(2)}>
                      <p className={styles.copy}>{extra.body}</p>
                      {index === fitLinkIndex && content.contextLink ? (
                        <ContextLinkSentence link={content.contextLink} />
                      ) : null}
                    </MarketingRevealItem>
                  </MarketingRevealGroup>
                  <ul className={styles.verticalFitList}>
                    {extra.highlights.map((item, index) => (
                      <MarketingRevealCard
                        key={item.title}
                        as="li"
                        index={index}
                        className={styles.verticalFitItem}
                      >
                        <h3>{item.title}</h3>
                        <p>{item.body}</p>
                      </MarketingRevealCard>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )
        )}

        <section
          className={`${styles.verticalBand} ${styles.verticalSurfaceSoft} ${styles.verticalFaqBand}`}
          aria-labelledby={`${id}-faq`}
        >
          <div className={styles.inner}>
            <MarketingRevealGroup>
              <div
                className={`${styles.verticalFaqIntro} ${styles.sectionStack}`}
              >
                <MarketingRevealItem delay={0}>
                  <p className={styles.eyebrow}>{content.faq.eyebrow}</p>
                </MarketingRevealItem>
                <MarketingRevealItem delay={editorialRevealDelay(1)}>
                  <h2 id={`${id}-faq`} className={styles.sectionTitle}>
                    {content.faq.h2}
                  </h2>
                </MarketingRevealItem>
              </div>
              <MarketingRevealItem delay={editorialRevealDelay(1)}>
                <MarketingFaq
                  headingId={`${id}-faq`}
                  items={content.faq.items}
                />
              </MarketingRevealItem>
            </MarketingRevealGroup>
          </div>
        </section>

        <div className={styles.marketingClosing} data-mk-chapter="closing">
          <section
            className={`${styles.ctaBlock} ${styles.verticalCtaBlock}`}
            aria-labelledby={`${id}-cta`}
          >
            <MarketingRevealGroup>
              <div className={`${styles.inner} ${styles.closingCta}`}>
                <div className={styles.closingCtaCopy}>
                  <MarketingRevealItem delay={0}>
                    <h2 id={`${id}-cta`}>{content.cta.h2}</h2>
                    <p className={styles.copy}>
                      {registration.enabled
                        ? SELF_SERVE_CLOSE_BODY
                        : content.cta.body}
                    </p>
                  </MarketingRevealItem>
                </div>
                <MarketingRevealItem delay={editorialRevealDelay(1)}>
                  <MarketingAssistedClose
                    primaryLabel={content.cta.label}
                    secondary={{
                      href: content.cta.secondaryHref,
                      label: content.cta.secondaryLabel,
                    }}
                    commercial={{ href: "/pricing", label: VIEW_PLANS_LABEL }}
                    commercialAction={acquisitionLink("close") ?? undefined}
                    commercialExtra={
                      isPublicDentalOrOralSurgery && (
                        <RequestDemoLink location="close" />
                      )
                    }
                    productAlternate={
                      registration.enabled && promotedDemo && anchorSecondary
                        ? {
                            href: anchorSecondary.href,
                            label: anchorSecondary.label,
                          }
                        : undefined
                    }
                  />
                </MarketingRevealItem>
              </div>
            </MarketingRevealGroup>
          </section>
        </div>
      </main>
    </MarketingShell>
  );
}
