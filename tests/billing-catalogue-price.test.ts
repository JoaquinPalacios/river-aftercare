import { describe, expect, it } from "vitest";

import { cataloguePriceRejection } from "@/lib/billing/catalogue-price-check";
import {
  ESSENTIAL_MONTHLY_CENTS,
  ESSENTIAL_YEARLY_CENTS,
  PRACTICE_ADDITIONAL_LOCATION_MONTHLY_CENTS,
  PRACTICE_ADDITIONAL_LOCATION_YEARLY_CENTS,
  PRACTICE_MONTHLY_CENTS,
  PRACTICE_YEARLY_CENTS,
  catalogueBaseUnitAmountCents,
  catalogueGroupSiteUnitAmountCents,
  cataloguePracticeRecurringCents,
  cataloguePriceMismatchReason,
} from "@/lib/billing/catalogue-price";
import {
  GROUP_ADDITIONAL_SITE_MONTHLY_CENTS,
  GROUP_ADDITIONAL_SITE_YEARLY_CENTS,
} from "@/lib/clinics/group-commercial";
import {
  conformingCataloguePrice,
  GROUP_BILLING_TEST_ENV,
  PRACTICE_LOCATION_BILLING_TEST_ENV,
} from "./helpers/billing";

describe("catalogue price amounts", () => {
  it("charges 10 monthly payments for 12 months of access", () => {
    expect(ESSENTIAL_MONTHLY_CENTS).toBe(3_900);
    expect(ESSENTIAL_YEARLY_CENTS).toBe(39_000);
    expect(PRACTICE_MONTHLY_CENTS).toBe(9_900);
    expect(PRACTICE_YEARLY_CENTS).toBe(99_000);
    expect(ESSENTIAL_YEARLY_CENTS).toBe(ESSENTIAL_MONTHLY_CENTS * 10);
    expect(PRACTICE_YEARLY_CENTS).toBe(PRACTICE_MONTHLY_CENTS * 10);
    expect(PRACTICE_ADDITIONAL_LOCATION_MONTHLY_CENTS).toBe(4_900);
    expect(PRACTICE_ADDITIONAL_LOCATION_YEARLY_CENTS).toBe(49_000);
    expect(PRACTICE_ADDITIONAL_LOCATION_YEARLY_CENTS).toBe(
      PRACTICE_ADDITIONAL_LOCATION_MONTHLY_CENTS * 10
    );
    expect(cataloguePracticeRecurringCents("MONTHLY", 0)).toBe(
      PRACTICE_MONTHLY_CENTS
    );
    expect(cataloguePracticeRecurringCents("MONTHLY", 1)).toBe(
      PRACTICE_MONTHLY_CENTS + PRACTICE_ADDITIONAL_LOCATION_MONTHLY_CENTS
    );
    expect(cataloguePracticeRecurringCents("YEARLY", 3)).toBe(
      PRACTICE_YEARLY_CENTS + PRACTICE_ADDITIONAL_LOCATION_YEARLY_CENTS * 3
    );
    expect(cataloguePracticeRecurringCents("MONTHLY", 2)).not.toBe(
      PRACTICE_MONTHLY_CENTS + 7_900 + 5_900
    );
  });

  it("accepts an AUD exclusive recurring Price at the advertised amount", () => {
    expect(
      cataloguePriceMismatchReason(
        ESSENTIAL_MONTHLY_CENTS,
        "MONTHLY",
        conformingCataloguePrice("price_test_essential_monthly")
      )
    ).toBeNull();
  });

  it("rejects the previous Essential and Practice amounts", () => {
    expect(
      cataloguePriceMismatchReason(
        ESSENTIAL_MONTHLY_CENTS,
        "MONTHLY",
        conformingCataloguePrice("price_test_essential_monthly", {
          unit_amount: 4_900,
          unit_amount_decimal: "4900",
        })
      )
    ).toBe("amount");
    expect(
      cataloguePriceMismatchReason(
        ESSENTIAL_YEARLY_CENTS,
        "YEARLY",
        conformingCataloguePrice("price_test_essential_yearly", {
          unit_amount: 49_000,
          unit_amount_decimal: "49000",
        })
      )
    ).toBe("amount");
    expect(
      cataloguePriceMismatchReason(
        ESSENTIAL_MONTHLY_CENTS,
        "MONTHLY",
        conformingCataloguePrice("price_test_essential_monthly", {
          unit_amount: 5_900,
          unit_amount_decimal: "5900",
        })
      )
    ).toBe("amount");
    expect(
      cataloguePriceMismatchReason(
        ESSENTIAL_MONTHLY_CENTS,
        "MONTHLY",
        conformingCataloguePrice("price_test_essential_monthly", {
          unit_amount: 7_900,
          unit_amount_decimal: "7900",
        })
      )
    ).toBe("amount");
    expect(
      cataloguePriceMismatchReason(
        PRACTICE_MONTHLY_CENTS,
        "MONTHLY",
        conformingCataloguePrice("price_test_practice_monthly", {
          unit_amount: 11_900,
          unit_amount_decimal: "11900",
        })
      )
    ).toBe("amount");
    expect(
      cataloguePriceMismatchReason(
        PRACTICE_YEARLY_CENTS,
        "YEARLY",
        conformingCataloguePrice("price_test_practice_yearly", {
          unit_amount: 119_000,
          unit_amount_decimal: "119000",
        })
      )
    ).toBe("amount");
    expect(
      cataloguePriceMismatchReason(
        PRACTICE_YEARLY_CENTS,
        "YEARLY",
        conformingCataloguePrice("price_test_practice_yearly", {
          unit_amount: 129_000,
          unit_amount_decimal: "129000",
        })
      )
    ).toBe("amount");
    expect(
      cataloguePriceMismatchReason(
        PRACTICE_YEARLY_CENTS,
        "YEARLY",
        conformingCataloguePrice("price_test_practice_yearly", {
          unit_amount: 149_000,
          unit_amount_decimal: "149000",
        })
      )
    ).toBe("amount");
  });

  it("accepts Stripe's Decimal unit amount when it matches the catalogue", () => {
    expect(
      cataloguePriceMismatchReason(
        ESSENTIAL_MONTHLY_CENTS,
        "MONTHLY",
        conformingCataloguePrice("price_test_essential_monthly", {
          unit_amount_decimal: {
            toString() {
              return "3900.00";
            },
          },
        })
      )
    ).toBeNull();
    expect(
      cataloguePriceMismatchReason(
        ESSENTIAL_MONTHLY_CENTS,
        "MONTHLY",
        conformingCataloguePrice("price_test_essential_monthly", {
          unit_amount_decimal: {
            toString() {
              return "7900";
            },
          },
        })
      )
    ).toBe("amount");
  });

  it("expects Group base at A$359 and A$3,590 and additional sites at A$40 and A$400", async () => {
    expect(catalogueBaseUnitAmountCents("GROUP", "MONTHLY")).toBe(35_900);
    expect(catalogueBaseUnitAmountCents("GROUP", "YEARLY")).toBe(359_000);
    expect(catalogueBaseUnitAmountCents("GROUP", "YEARLY")).toBe(
      catalogueBaseUnitAmountCents("GROUP", "MONTHLY") * 10
    );
    expect(catalogueGroupSiteUnitAmountCents("MONTHLY")).toBe(
      GROUP_ADDITIONAL_SITE_MONTHLY_CENTS
    );
    expect(catalogueGroupSiteUnitAmountCents("YEARLY")).toBe(
      GROUP_ADDITIONAL_SITE_YEARLY_CENTS
    );
    expect(GROUP_ADDITIONAL_SITE_MONTHLY_CENTS).toBe(4_000);
    expect(GROUP_ADDITIONAL_SITE_YEARLY_CENTS).toBe(40_000);
    expect(GROUP_ADDITIONAL_SITE_YEARLY_CENTS).toBe(
      GROUP_ADDITIONAL_SITE_MONTHLY_CENTS * 10
    );
    const priceId = GROUP_BILLING_TEST_ENV.STRIPE_GROUP_MONTHLY_PRICE_ID;
    await expect(
      cataloguePriceRejection({
        priceId,
        env: GROUP_BILLING_TEST_ENV,
        retrieve: async () => conformingCataloguePrice(priceId),
      })
    ).resolves.toBeNull();
    await expect(
      cataloguePriceRejection({
        priceId,
        env: GROUP_BILLING_TEST_ENV,
        retrieve: async () =>
          conformingCataloguePrice(priceId, {
            unit_amount: 44_900,
            unit_amount_decimal: "44900",
          }),
      })
    ).resolves.toBe("catalogue_price_mismatch_amount");
  });

  it("accepts a per-unit additional-location Price and refuses tiered Volume pricing", async () => {
    const priceId =
      PRACTICE_LOCATION_BILLING_TEST_ENV.STRIPE_PRACTICE_ADDITIONAL_LOCATION_MONTHLY_PRICE_ID;
    await expect(
      cataloguePriceRejection({
        priceId,
        env: PRACTICE_LOCATION_BILLING_TEST_ENV,
        retrieve: async () =>
          conformingCataloguePrice(priceId, {
            unit_amount: PRACTICE_ADDITIONAL_LOCATION_MONTHLY_CENTS,
            unit_amount_decimal: "4900",
            recurring: { interval: "month", interval_count: 1 },
          }),
      })
    ).resolves.toBeNull();
    await expect(
      cataloguePriceRejection({
        priceId,
        env: PRACTICE_LOCATION_BILLING_TEST_ENV,
        retrieve: async () =>
          conformingCataloguePrice(priceId, {
            billing_scheme: "tiered",
            unit_amount: null,
            unit_amount_decimal: null,
            recurring: { interval: "month", interval_count: 1 },
          }),
      })
    ).resolves.toBe("catalogue_price_mismatch_billing_scheme");
    // A one-tier Volume Price is still billing_scheme "tiered". Stripe leaves
    // unit_amount null and stores the amount on the tier. Matching the tier
    // amount does not make that Price acceptable.
    await expect(
      cataloguePriceRejection({
        priceId,
        env: PRACTICE_LOCATION_BILLING_TEST_ENV,
        retrieve: async () =>
          conformingCataloguePrice(priceId, {
            billing_scheme: "tiered",
            unit_amount: PRACTICE_ADDITIONAL_LOCATION_MONTHLY_CENTS,
            unit_amount_decimal: "4900",
            recurring: { interval: "month", interval_count: 1 },
          }),
      })
    ).resolves.toBe("catalogue_price_mismatch_billing_scheme");
    await expect(
      cataloguePriceRejection({
        priceId,
        env: PRACTICE_LOCATION_BILLING_TEST_ENV,
        retrieve: async () =>
          conformingCataloguePrice(priceId, {
            unit_amount: 5_900,
            unit_amount_decimal: "5900",
            recurring: { interval: "month", interval_count: 1 },
          }),
      })
    ).resolves.toBe("catalogue_price_mismatch_amount");
    await expect(
      cataloguePriceRejection({
        priceId,
        env: PRACTICE_LOCATION_BILLING_TEST_ENV,
        retrieve: async () =>
          conformingCataloguePrice(priceId, {
            unit_amount: 7_900,
            unit_amount_decimal: "7900",
            recurring: { interval: "month", interval_count: 1 },
          }),
      })
    ).resolves.toBe("catalogue_price_mismatch_amount");
  });

  it("rejects a tax-inclusive Price and a monthly interval on a yearly charge", () => {
    expect(
      cataloguePriceMismatchReason(
        ESSENTIAL_MONTHLY_CENTS,
        "MONTHLY",
        conformingCataloguePrice("price_test_essential_monthly", {
          tax_behavior: "inclusive",
        })
      )
    ).toBe("tax_behavior");
    expect(
      cataloguePriceMismatchReason(
        ESSENTIAL_YEARLY_CENTS,
        "YEARLY",
        conformingCataloguePrice("price_test_essential_yearly", {
          recurring: { interval: "month", interval_count: 1 },
        })
      )
    ).toBe("interval");
  });
});
