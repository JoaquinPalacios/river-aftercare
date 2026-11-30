import {
  MARKETING_DEMO_PATIENT_THEME_CSS,
  MARKETING_DEMO_THEME_APPEARANCE,
  MARKETING_DEMO_THEME_SCOPE,
} from "@/lib/marketing/demo-patient-preview";
import type { VerticalLandingContent } from "@/lib/marketing/vertical-landing";

import styles from "../marketing.module.css";

const IPHONE_FRAME = {
  src: "/marketing/iphone-frame.webp",
  width: 800,
  height: 1620,
} as const;

type SpecialtyPhonePreview = NonNullable<
  VerticalLandingContent["phonePreview"]
>;

/**
 * Same phone frame as the homepage product preview. The screen is a
 * demonstration layout, not a published guide and not a clinical template.
 * The shell is decorative. The hero aside names it for assistive technology.
 */
export function MarketingSpecialtyPhone({
  preview,
}: {
  preview: SpecialtyPhonePreview;
}) {
  return (
    <div
      className={`${styles.phoneShell} ${styles.specialtyPhoneShell}`}
      aria-hidden="true"
      data-specialty-phone={preview.title}
    >
      <style
        dangerouslySetInnerHTML={{ __html: MARKETING_DEMO_PATIENT_THEME_CSS }}
      />
      <div
        className={`${styles.phoneScreen} ${MARKETING_DEMO_THEME_SCOPE}`}
        data-patient-theme={MARKETING_DEMO_THEME_APPEARANCE}
        data-mk-patient-surface="phone"
      >
        <p className={styles.phoneSample}>Sample</p>
        <div className={styles.phoneBrand}>
          <span className={styles.phoneMark} />
          Sample practice
        </div>
        <p className={styles.phoneKicker}>Patient page</p>
        <p className={styles.phoneTitle}>{preview.title}</p>
        <div className={styles.phoneTimeline}>
          {preview.sections.map((section) => (
            <div key={section.title} className={styles.phoneStage}>
              <span className={styles.phoneStageRail} aria-hidden="true" />
              <div className={styles.phoneStageBody}>
                <p className={styles.phoneStageTitle}>{section.title}</p>
                <p className={styles.phoneStageSummary}>{section.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Native img keeps this Server Component JS-free. The frame is shared. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.phoneFrame}
        src={IPHONE_FRAME.src}
        alt=""
        width={IPHONE_FRAME.width}
        height={IPHONE_FRAME.height}
        fetchPriority="low"
        draggable={false}
      />
    </div>
  );
}
