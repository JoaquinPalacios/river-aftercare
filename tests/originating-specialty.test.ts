/** @vitest-environment jsdom */

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@vercel/analytics", () => ({
  track: vi.fn(),
}));

import { track } from "@vercel/analytics";
import {
  ORIGINATING_SPECIALTY_STORAGE_KEY,
  ORIGINATING_SPECIALTY_TTL_MS,
  clearStoredOriginatingSpecialty,
  parseOriginatingSpecialty,
  readStoredOriginatingSpecialty,
  storeOriginatingSpecialty,
} from "@/lib/marketing/originating-specialty";
import {
  rememberSpecialtyAcquisition,
  trackRegistrationSource,
  trackSpecialtyInterest,
} from "@/lib/telemetry/commercial-analytics";
import { withServiceCategoryFlags } from "./helpers/service-category-flag-fixture";

const tracked = vi.mocked(track);

describe("originating specialty attribution", () => {
  beforeEach(() => {
    tracked.mockClear();
    sessionStorage.clear();
    localStorage.clear();
  });

  it("accepts the eight public specialties and discards an invalid slug", () => {
    expect(parseOriginatingSpecialty(" dental ")).toBe("dental");
    expect(parseOriginatingSpecialty("PHYSIOTHERAPY")).toBe("physiotherapy");
    expect(parseOriginatingSpecialty("chiropractic")).toBe("chiropractic");
    expect(parseOriginatingSpecialty("cosmetic-clinics")).toBe(
      "cosmetic-clinics"
    );
    expect(parseOriginatingSpecialty("oral-surgery")).toBe("oral-surgery");
    expect(parseOriginatingSpecialty("dermatology")).toBe("dermatology");
    expect(parseOriginatingSpecialty("podiatry")).toBe("podiatry");
    expect(parseOriginatingSpecialty(" ophthalmology ")).toBe("ophthalmology");
    for (const slug of ["dental/../admin", "not-a-specialty", "", null, 4]) {
      expect(parseOriginatingSpecialty(slug)).toBeNull();
    }
  });

  it("discards a specialty while its public flag is off", () => {
    withServiceCategoryFlags(
      "OPHTHALMOLOGY",
      { publiclyMarketed: false, commerciallySelectable: false },
      () => {
        expect(parseOriginatingSpecialty("ophthalmology")).toBeNull();
        expect(rememberSpecialtyAcquisition("ophthalmology")).toBeNull();
        expect(parseOriginatingSpecialty("dental")).toBe("dental");
      }
    );
    expect(parseOriginatingSpecialty("ophthalmology")).toBe("ophthalmology");
    expect(tracked).not.toHaveBeenCalled();
  });

  it("replaces the tab value when a later public specialty CTA is used", () => {
    const clickedAt = 1_700_000_000_000;
    expect(rememberSpecialtyAcquisition("dental", clickedAt)).toBe("dental");
    const first = sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY);
    expect(readStoredOriginatingSpecialty(clickedAt + 1_000)).toBe("dental");
    expect(sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY)).toBe(
      first
    );
    expect(
      rememberSpecialtyAcquisition("physiotherapy", clickedAt + 5_000)
    ).toBe("physiotherapy");
    expect(readStoredOriginatingSpecialty(clickedAt + 5_000)).toBe(
      "physiotherapy"
    );
    expect(tracked).toHaveBeenCalledTimes(2);
    expect(tracked).toHaveBeenLastCalledWith("Specialty interest", {
      specialty: "physiotherapy",
    });
  });

  it("does not store or emit an invalid specialty", () => {
    storeOriginatingSpecialty("dental", 1_700_000_000_000);
    const stored = sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY);
    expect(rememberSpecialtyAcquisition("not-a-specialty")).toBeNull();
    expect(sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY)).toBe(
      stored
    );
    expect(readStoredOriginatingSpecialty(1_700_000_000_000)).toBe("dental");
    expect(tracked).not.toHaveBeenCalled();
  });

  it("drops attribution 60 minutes after the click and does not extend it on read", () => {
    const clickedAt = 1_700_000_000_000;
    storeOriginatingSpecialty("dental", clickedAt);
    const stored = sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY);
    expect(
      readStoredOriginatingSpecialty(
        clickedAt + ORIGINATING_SPECIALTY_TTL_MS - 1
      )
    ).toBe("dental");
    expect(sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY)).toBe(
      stored
    );
    expect(
      readStoredOriginatingSpecialty(clickedAt + ORIGINATING_SPECIALTY_TTL_MS)
    ).toBeNull();
    expect(
      sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY)
    ).toBeNull();
  });

  it("discards a bare slug, malformed JSON, and a future timestamp", () => {
    sessionStorage.setItem(ORIGINATING_SPECIALTY_STORAGE_KEY, "dental");
    expect(readStoredOriginatingSpecialty()).toBeNull();
    sessionStorage.setItem(ORIGINATING_SPECIALTY_STORAGE_KEY, "{");
    expect(readStoredOriginatingSpecialty()).toBeNull();
    sessionStorage.setItem(
      ORIGINATING_SPECIALTY_STORAGE_KEY,
      JSON.stringify({ slug: "dental", setAt: Date.now() + 60_000 })
    );
    expect(readStoredOriginatingSpecialty()).toBeNull();
    expect(
      sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY)
    ).toBeNull();
  });

  it("keeps navigation possible when sessionStorage throws", () => {
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("blocked");
      });
    expect(rememberSpecialtyAcquisition("dental")).toBe("dental");
    expect(tracked).toHaveBeenCalledWith("Specialty interest", {
      specialty: "dental",
    });
    setItem.mockRestore();
  });

  it("does not store or send attribution when analytics are opted out", () => {
    storeOriginatingSpecialty("dental");
    localStorage.setItem("va-disable", "1");
    expect(rememberSpecialtyAcquisition("physiotherapy")).toBeNull();
    expect(
      sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY)
    ).toBeNull();
    expect(tracked).not.toHaveBeenCalled();
  });

  it("clears the tab value without affecting another key", () => {
    sessionStorage.setItem(ORIGINATING_SPECIALTY_STORAGE_KEY, "chiropractic");
    sessionStorage.setItem("unrelated", "keep");
    clearStoredOriginatingSpecialty();
    expect(readStoredOriginatingSpecialty()).toBeNull();
    expect(sessionStorage.getItem("unrelated")).toBe("keep");
  });

  it("does not send specialty events when analytics are opted out", () => {
    localStorage.setItem("va-disable", "1");
    trackSpecialtyInterest("dental");
    trackRegistrationSource("dental", "practice", "yearly");
    expect(tracked).not.toHaveBeenCalled();
  });

  it("sends the registration source only for a public specialty and a catalogue plan", () => {
    trackRegistrationSource("dental", "practice", "yearly");
    trackRegistrationSource("oral-surgery", "practice", "monthly");
    trackRegistrationSource("podiatry", "essential", "monthly");
    trackRegistrationSource("ophthalmology", "essential", "monthly");
    trackRegistrationSource("not-a-specialty", "essential", "monthly");
    trackRegistrationSource("dental", "group", "monthly");
    expect(tracked).toHaveBeenCalledTimes(4);
    expect(tracked).toHaveBeenNthCalledWith(
      1,
      "Registration submission source",
      {
        specialty: "dental",
        plan: "practice",
        interval: "yearly",
      }
    );
    expect(tracked).toHaveBeenNthCalledWith(
      2,
      "Registration submission source",
      {
        specialty: "oral-surgery",
        plan: "practice",
        interval: "monthly",
      }
    );
    expect(tracked).toHaveBeenNthCalledWith(
      3,
      "Registration submission source",
      {
        specialty: "podiatry",
        plan: "essential",
        interval: "monthly",
      }
    );
    expect(tracked).toHaveBeenNthCalledWith(
      4,
      "Registration submission source",
      {
        specialty: "ophthalmology",
        plan: "essential",
        interval: "monthly",
      }
    );
  });
});
