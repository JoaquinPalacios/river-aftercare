import { describe, expect, it } from "vitest";

import {
  registrationPlanHref,
  registrationSelectionFromSearch,
} from "@/lib/marketing/registration-selection";
import { PLAN_PRICES } from "@/lib/marketing/plans";

const REGISTER = "https://app.example.test/register";

describe("registration plan selection", () => {
  it("builds the four catalogue registration URLs", () => {
    expect(registrationPlanHref(REGISTER, "essential", "monthly")).toBe(
      `${REGISTER}?plan=essential&interval=monthly`
    );
    expect(registrationPlanHref(REGISTER, "essential", "yearly")).toBe(
      `${REGISTER}?plan=essential&interval=yearly`
    );
    expect(registrationPlanHref(REGISTER, "practice", "monthly")).toBe(
      `${REGISTER}?plan=practice&interval=monthly`
    );
    expect(registrationPlanHref(REGISTER, "practice", "yearly")).toBe(
      `${REGISTER}?plan=practice&interval=yearly`
    );
  });

  it("drops any existing query or hash before adding the selection", () => {
    expect(
      registrationPlanHref(
        `${REGISTER}?price=1&email=person@example.test#token`,
        "practice",
        "yearly"
      )
    ).toBe(`${REGISTER}?plan=practice&interval=yearly`);
  });

  it("uses Essential monthly when the query is missing", () => {
    expect(registrationSelectionFromSearch({})).toMatchObject({
      plan: "ESSENTIAL",
      interval: "MONTHLY",
      planQuery: "essential",
      intervalQuery: "monthly",
    });
  });

  it("keeps a valid plan when the interval is unsupported", () => {
    expect(
      registrationSelectionFromSearch({
        plan: "practice",
        interval: "weekly",
      })
    ).toMatchObject({
      plan: "PRACTICE",
      interval: "MONTHLY",
    });
  });

  it("rejects Group and other unsupported or repeated parameters", () => {
    expect(
      registrationSelectionFromSearch({
        plan: "group",
        interval: "yearly",
      }).plan
    ).toBe("ESSENTIAL");
    expect(
      registrationSelectionFromSearch({
        plan: "GROUP",
        interval: "YEARLY",
      })
    ).toMatchObject({ plan: "ESSENTIAL", interval: "MONTHLY" });
    expect(
      registrationSelectionFromSearch({
        plan: ["practice", "essential"],
        interval: ["yearly"],
      })
    ).toMatchObject({ plan: "ESSENTIAL", interval: "MONTHLY" });
    expect(
      registrationSelectionFromSearch({
        plan: " essential",
        interval: "annual",
      })
    ).toMatchObject({ plan: "ESSENTIAL", interval: "MONTHLY" });
  });

  it("does not read a price from the query", () => {
    const selection = registrationSelectionFromSearch({
      plan: "practice",
      interval: "yearly",
    });
    expect(selection).not.toHaveProperty("price");
    expect(JSON.stringify(selection)).not.toContain(
      String(PLAN_PRICES.practice.annualAudInclGst)
    );
  });
});
