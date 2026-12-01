/** @vitest-environment jsdom */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/telemetry/commercial-analytics", () => ({
  trackCommercialSelection: vi.fn(),
  trackRegistrationSource: vi.fn(),
  analyticsOptedOut: () => {
    try {
      return localStorage.getItem("va-disable") === "1";
    } catch {
      return false;
    }
  },
}));

import { RegisterForm } from "@/app/(staff)/register/register-form";
import {
  ORIGINATING_SPECIALTY_STORAGE_KEY,
  storeOriginatingSpecialty,
} from "@/lib/marketing/originating-specialty";
import {
  trackCommercialSelection,
  trackRegistrationSource,
} from "@/lib/telemetry/commercial-analytics";

const track = vi.mocked(trackCommercialSelection);
const trackSource = vi.mocked(trackRegistrationSource);

function summaryPrice(container: HTMLElement): string {
  return (
    container
      .querySelector(".staffRegistrationPrice")
      ?.textContent?.replace(/\s+/g, "") ?? ""
  );
}

function checkedValue(container: HTMLElement, name: string): string | null {
  const selected = container.querySelector<HTMLInputElement>(
    `input[name="${name}"]:checked`
  );
  return selected?.value ?? null;
}

describe("registration form selection", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    track.mockReset();
    trackSource.mockReset();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    sessionStorage.clear();
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function render(props: {
    initialPlan?: "ESSENTIAL" | "PRACTICE";
    initialInterval?: "MONTHLY" | "YEARLY";
  }) {
    await act(async () => {
      root.render(
        <RegisterForm
          turnstileSiteKey="1x00000000000000000000AA"
          termsHref="https://example.test/terms"
          privacyHref="https://example.test/privacy"
          slugHost="example.test"
          {...props}
        />
      );
    });
  }

  it("starts on Essential monthly and shows the catalogue price", async () => {
    await render({});
    expect(checkedValue(container, "commercialPlan")).toBe("ESSENTIAL");
    expect(checkedValue(container, "billingInterval")).toBe("MONTHLY");
    expect(summaryPrice(container)).toBe("A$49permonth");
    expect(container.textContent).toContain("Create account");
    expect(container.textContent).toContain(
      "Your clinic workspace is created when you open that link."
    );
    expect(container.textContent).not.toContain(
      "Ready-made oral surgery templates are not currently available."
    );
  });

  it("starts on the validated Practice annual selection", async () => {
    await render({ initialPlan: "PRACTICE", initialInterval: "YEARLY" });
    expect(checkedValue(container, "commercialPlan")).toBe("PRACTICE");
    expect(checkedValue(container, "billingInterval")).toBe("YEARLY");
    expect(container.textContent).toContain("A$1,190");
    expect(container.textContent).toContain("per year");
    expect(container.textContent).toContain(
      "Annual billing is 12 months for the price of 10."
    );
  });

  it("updates the summary when the plan or interval changes", async () => {
    await render({});
    const practice = container.querySelector<HTMLInputElement>(
      'input[name="commercialPlan"][value="PRACTICE"]'
    );
    const yearly = container.querySelector<HTMLInputElement>(
      'input[name="billingInterval"][value="YEARLY"]'
    );
    expect(practice).not.toBeNull();
    expect(yearly).not.toBeNull();

    await act(async () => {
      practice!.click();
    });
    expect(summaryPrice(container)).toBe("A$119permonth");

    await act(async () => {
      yearly!.click();
    });
    expect(checkedValue(container, "commercialPlan")).toBe("PRACTICE");
    expect(checkedValue(container, "billingInterval")).toBe("YEARLY");
    expect(summaryPrice(container)).toBe("A$1,190peryear");
  });

  it("records only the catalogue choice when registration is accepted", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ message: "ok" }), { status: 200 })
      );
    vi.stubGlobal("fetch", fetchMock);
    await render({ initialPlan: "PRACTICE", initialInterval: "YEARLY" });

    await act(async () => {
      container
        .querySelector<HTMLInputElement>(
          'input[name="commercialPlan"][value="ESSENTIAL"]'
        )
        ?.click();
    });
    expect(track).not.toHaveBeenCalled();

    setValue(container.querySelector("#practiceName"), "Harbour Practice");
    setValue(container.querySelector("#ownerName"), "Harbour Owner");
    setValue(container.querySelector("#email"), "owner@example.test");
    setValue(container.querySelector("#password"), "registration-secret-1");
    setValue(
      container.querySelector("#confirmPassword"),
      "registration-secret-1"
    );
    const slug = container.querySelector<HTMLInputElement>("#slug");
    if (slug && !slug.value) {
      setValue(slug, "harbour-practice");
    }
    await act(async () => {
      container
        .querySelector<HTMLInputElement>('input[name="serviceCategories"]')
        ?.click();
      container
        .querySelector<HTMLInputElement>('input[name="termsAccepted"]')
        ?.click();
    });

    const form = container.querySelector("form");
    await act(async () => {
      form?.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true })
      );
    });

    expect(fetchMock).toHaveBeenCalled();
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("Registration", "essential", "yearly");
    const payload = JSON.stringify(track.mock.calls);
    expect(payload).not.toContain("owner@example.test");
    expect(payload).not.toContain("Harbour");
    expect(payload).not.toContain("registration-secret-1");
    vi.unstubAllGlobals();
  });

  it("copies a marketed specialty into the registration form and drops an unreleased one", async () => {
    storeOriginatingSpecialty("dental");
    await render({});
    expect(
      container.querySelector<HTMLInputElement>(
        'input[name="originatingSpecialty"]'
      )?.value
    ).toBe("dental");

    storeOriginatingSpecialty("oral-surgery");
    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);
    await render({});
    expect(
      container.querySelector<HTMLInputElement>(
        'input[name="originatingSpecialty"]'
      )?.value
    ).toBe("oral-surgery");

    storeOriginatingSpecialty("podiatry");
    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);
    await render({});
    expect(
      container.querySelector<HTMLInputElement>(
        'input[name="originatingSpecialty"]'
      )?.value
    ).toBe("podiatry");

    storeOriginatingSpecialty("ophthalmology");
    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);
    await render({});
    expect(
      container.querySelector<HTMLInputElement>(
        'input[name="originatingSpecialty"]'
      )?.value
    ).toBe("");
  });

  it("does not record registration or clear the specialty when the server rejects the form", async () => {
    storeOriginatingSpecialty("dental");
    const stored = sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY);
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "Check the form." }), {
        status: 400,
      })
    );
    vi.stubGlobal("fetch", fetchMock);
    await render({});
    setValue(container.querySelector("#practiceName"), "Harbour Practice");
    setValue(container.querySelector("#ownerName"), "Harbour Owner");
    setValue(container.querySelector("#email"), "owner@example.test");
    setValue(container.querySelector("#password"), "registration-secret-1");
    setValue(
      container.querySelector("#confirmPassword"),
      "registration-secret-1"
    );
    const slug = container.querySelector<HTMLInputElement>("#slug");
    if (slug && !slug.value) {
      setValue(slug, "harbour-practice");
    }
    await act(async () => {
      container
        .querySelector<HTMLInputElement>('input[name="serviceCategories"]')
        ?.click();
      container
        .querySelector<HTMLInputElement>('input[name="termsAccepted"]')
        ?.click();
    });
    await act(async () => {
      container
        .querySelector("form")
        ?.dispatchEvent(
          new Event("submit", { bubbles: true, cancelable: true })
        );
    });
    expect(fetchMock).toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
    expect(trackSource).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY)).toBe(
      stored
    );
    vi.unstubAllGlobals();
  });

  it("does not submit stored attribution when analytics are opted out", async () => {
    storeOriginatingSpecialty("dental");
    localStorage.setItem("va-disable", "1");
    await render({});
    expect(
      container.querySelector<HTMLInputElement>(
        'input[name="originatingSpecialty"]'
      )?.value
    ).toBe("");
    expect(
      sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY)
    ).toBeNull();
    localStorage.removeItem("va-disable");
  });
});

function setValue(node: Element | null, value: string) {
  if (!(node instanceof HTMLInputElement)) {
    throw new Error("missing field");
  }
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value"
  )?.set;
  act(() => {
    setter?.call(node, value);
    node.dispatchEvent(new Event("input", { bubbles: true }));
    node.dispatchEvent(new Event("change", { bubbles: true }));
  });
}
