/** @vitest-environment jsdom */

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@vercel/analytics", () => ({
  track: vi.fn(),
}));

import { track } from "@vercel/analytics";
import {
  ORIGINATING_SPECIALTY_STORAGE_KEY,
  clearStoredOriginatingSpecialty,
  parseOriginatingSpecialty,
  readStoredOriginatingSpecialty,
} from "@/lib/marketing/originating-specialty";
import {
  rememberSpecialtyAcquisition,
  trackRegistrationSource,
  trackSpecialtyInterest,
} from "@/lib/telemetry/commercial-analytics";

const tracked = vi.mocked(track);

describe("originating specialty attribution", () => {
  beforeEach(() => {
    tracked.mockClear();
    sessionStorage.clear();
    localStorage.clear();
  });

  it("accepts the four public specialties and discards the unreleased ones", () => {
    expect(parseOriginatingSpecialty(" dental ")).toBe("dental");
    expect(parseOriginatingSpecialty("PHYSIOTHERAPY")).toBe("physiotherapy");
    expect(parseOriginatingSpecialty("chiropractic")).toBe("chiropractic");
    expect(parseOriginatingSpecialty("cosmetic-clinics")).toBe(
      "cosmetic-clinics"
    );
    for (const slug of [
      "oral-surgery",
      "podiatry",
      "dermatology",
      "ophthalmology",
      "dental/../admin",
      "",
      null,
      4,
    ]) {
      expect(parseOriginatingSpecialty(slug)).toBeNull();
    }
  });

  it("replaces the tab value when a later public specialty CTA is used", () => {
    expect(rememberSpecialtyAcquisition("dental")).toBe("dental");
    expect(sessionStorage.getItem(ORIGINATING_SPECIALTY_STORAGE_KEY)).toBe(
      "dental"
    );
    expect(rememberSpecialtyAcquisition("physiotherapy")).toBe("physiotherapy");
    expect(readStoredOriginatingSpecialty()).toBe("physiotherapy");
    expect(tracked).toHaveBeenCalledTimes(2);
    expect(tracked).toHaveBeenLastCalledWith("Specialty interest", {
      specialty: "physiotherapy",
    });
  });

  it("does not store or emit an unreleased specialty", () => {
    sessionStorage.setItem(ORIGINATING_SPECIALTY_STORAGE_KEY, "dental");
    expect(rememberSpecialtyAcquisition("oral-surgery")).toBeNull();
    expect(readStoredOriginatingSpecialty()).toBe("dental");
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
    trackRegistrationSource("dental", "group", "monthly");
    expect(tracked).toHaveBeenCalledTimes(1);
    expect(tracked).toHaveBeenCalledWith("Registration source", {
      specialty: "dental",
      plan: "practice",
      interval: "yearly",
    });
  });
});
