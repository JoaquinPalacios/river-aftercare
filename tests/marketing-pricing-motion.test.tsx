/** @vitest-environment jsdom */

import { readFileSync } from "node:fs";

import { act, type AnchorHTMLAttributes, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: ReactNode;
    href: string;
  } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/telemetry/commercial-analytics", () => ({
  trackCommercialSelection: vi.fn(),
}));

import { MarketingSelfServePlans } from "@/app/(marketing)/components/marketing-plan-cards";

const REGISTER = "https://app.example.com/register";

describe("pricing motion contract", () => {
  const styles = readFileSync("app/(marketing)/marketing.module.css", "utf8");
  const source = readFileSync(
    "app/(marketing)/components/marketing-plan-cards.tsx",
    "utf8"
  );
  const motion = styles.slice(
    styles.indexOf(".planIntervalControl {"),
    styles.indexOf(".planAssistance {")
  );

  it("keeps the billing transition in CSS on the existing client island", () => {
    expect(source).not.toContain('from "motion');
    expect(source).not.toContain("from 'motion");
    expect(source).not.toContain("framer-motion");
    expect(source).toContain('name="pricing-interval"');
    expect(source).toContain('role="status"');
    expect(source).toContain('aria-live="polite"');
    expect(source).toContain("useState");
    expect(motion).toContain("cubic-bezier(0.22, 1, 0.36, 1)");
    expect(motion).toContain("--plan-motion-micro: 180ms");
    expect(motion).toContain("--plan-motion-price: 200ms");
    expect(motion).toContain("--plan-motion-reveal: 220ms");
    expect(motion).toContain("--plan-motion-shift: 4px");
    expect(motion).toContain("--plan-motion-lift: 2px");
    expect(motion).toContain("translateX(100%)");
    expect(motion).toContain("prefers-reduced-motion: reduce");
    expect(motion).toContain("--plan-motion-shift: 0px");
    expect(motion).toContain("--plan-motion-lift: 0px");
    expect(motion).toContain('data-motion="ready"');
    expect(motion).not.toContain("will-change");
    expect(motion).not.toContain("scale(");
    expect(motion).not.toContain("@keyframes");

    const amount = styles.slice(
      styles.indexOf(".planAmount {"),
      styles.indexOf(".planCadence {")
    );
    expect(amount).toContain("font-variant-numeric: tabular-nums");

    const hover = styles.slice(
      styles.indexOf(".planCardRecommended {"),
      styles.indexOf(".planBadge,")
    );
    expect(hover).toContain("@media (hover: hover) and (pointer: fine)");
    expect(hover).toContain("translateY(calc(var(--plan-motion-lift) * -1))");
    expect(hover).toContain("prefers-reduced-motion: reduce");
    expect(hover).not.toContain("scale(");
    expect(hover).not.toContain("will-change");
  });
});

describe("pricing interval interaction", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    class IntersectionObserverStub {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
    vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  function renderPlans() {
    act(() => {
      root.render(<MarketingSelfServePlans registerHref={REGISTER} />);
    });
  }

  function radio(value: "monthly" | "yearly"): HTMLInputElement {
    const input = container.querySelector<HTMLInputElement>(
      `input[name="pricing-interval"][value="${value}"]`
    );
    if (!input) {
      throw new Error(`Missing ${value} radio`);
    }
    return input;
  }

  function card(id: string): HTMLElement {
    const article = container.querySelector<HTMLElement>(
      `[data-plan-card="${id}"]`
    );
    if (!article) {
      throw new Error(`Missing ${id} card`);
    }
    return article;
  }

  function planLink(id: string): string {
    const link = card(id).querySelector<HTMLAnchorElement>(
      "a[data-plan-selection], a[href='/contact']"
    );
    return link?.getAttribute("href") ?? "";
  }

  it("updates the selected price, link, and one polite announcement immediately", () => {
    renderPlans();

    expect(container.querySelector("[data-motion]")).toBeTruthy();
    expect(
      container.querySelector("#pricing-billing-status")?.textContent
    ).toBe("");
    expect(radio("monthly").checked).toBe(true);
    expect(planLink("essential")).toBe(
      `${REGISTER}?plan=essential&interval=monthly`
    );
    expect(
      card("essential")
        .querySelector('[data-visible="false"]')
        ?.getAttribute("aria-hidden")
    ).toBe("true");
    expect(card("group").querySelector("[data-active]")).toBeNull();
    expect(card("group").textContent).toContain("Custom pricing");

    act(() => {
      radio("yearly").click();
      radio("yearly").dispatchEvent(new Event("change", { bubbles: true }));
    });

    expect(radio("yearly").checked).toBe(true);
    expect(planLink("essential")).toBe(
      `${REGISTER}?plan=essential&interval=yearly`
    );
    expect(planLink("practice")).toBe(
      `${REGISTER}?plan=practice&interval=yearly`
    );
    expect(planLink("group")).toBe("/contact");
    const essentialActive = card("essential").querySelector(
      '[data-active="true"]'
    );
    expect(essentialActive?.textContent).toContain("A$490");
    expect(essentialActive?.getAttribute("aria-hidden")).toBeNull();
    expect(
      card("essential")
        .querySelector('[data-visible="true"]')
        ?.getAttribute("aria-hidden")
    ).toBeNull();
    expect(
      card("essential")
        .querySelector('[data-active="false"]')
        ?.getAttribute("aria-hidden")
    ).toBe("true");
    expect(
      container.querySelector("#pricing-billing-status")?.textContent
    ).toBe(
      "Annual billing. Essential A$490 per year. Practice A$1,190 per year. Annual plans include 2 months free."
    );

    act(() => {
      radio("monthly").click();
      radio("monthly").dispatchEvent(new Event("change", { bubbles: true }));
    });

    expect(planLink("practice")).toContain("interval=monthly");
    expect(
      card("practice")
        .querySelector('[data-visible="false"]')
        ?.getAttribute("aria-hidden")
    ).toBe("true");
    expect(
      container.querySelector("#pricing-billing-status")?.textContent
    ).toBe(
      "Monthly billing. Essential A$49 per month. Practice A$119 per month."
    );
    expect(card("group").textContent).toContain("Custom pricing");
    expect(card("group").textContent).not.toContain("A$");
  });
});
