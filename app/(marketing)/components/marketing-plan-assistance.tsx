import { MarketingPrimaryLink } from "@/app/(marketing)/components/marketing-primary-link";
import { REQUEST_DEMO_LABEL } from "@/lib/marketing/registration-cta";

import styles from "../marketing.module.css";

export function MarketingPlanAssistance() {
  return (
    <section
      className={styles.planAssistance}
      aria-labelledby="plan-assistance"
    >
      <h2 id="plan-assistance" className={styles.sectionTitle}>
        Need help choosing a plan?
      </h2>
      <p className={styles.copy}>
        We can walk you through River Aftercare and help you find the right
        solution for your practice.
      </p>
      <MarketingPrimaryLink href="/contact">
        {REQUEST_DEMO_LABEL}
      </MarketingPrimaryLink>
    </section>
  );
}
