import { formatAudInclGst, PLAN_PRICES } from "@/lib/marketing/plans";

import styles from "../marketing.module.css";

const startingPrice = formatAudInclGst(PLAN_PRICES.essential.monthlyAudInclGst);

export function MarketingHeroPricingNote() {
  return (
    <p className={styles.verticalHeroPricing}>
      {`Plans from ${startingPrice}/month · 14-day free trial for new clinics.`}
    </p>
  );
}
