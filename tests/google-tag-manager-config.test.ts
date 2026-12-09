import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { readGoogleTagManagerPublicConfig } from "@/lib/telemetry/google-tag-manager/config";
import {
  GTM_SCRIPT_ORIGIN,
  isGa4MeasurementId,
  isGoogleTagManagerContainerId,
} from "@/lib/telemetry/google-tag-manager/contract";
import { googleTagManagerScriptSource } from "@/lib/telemetry/google-tag-manager/loader";

const MEASUREMENT_ID = "G-TEST123456";

const PRODUCTION_ENV = {
  NEXT_PUBLIC_GTM_ENABLED: "true",
  NEXT_PUBLIC_GTM_ID: "GTM-MDXNQVGB",
  NEXT_PUBLIC_GA4_MEASUREMENT_ID: MEASUREMENT_ID,
  VERCEL_ENV: "production",
  CARE_GUIDE_ROOT_DOMAIN: "riveraftercare.com.au",
};

describe("Google Tag Manager configuration", () => {
  it("fails closed when the flag, id, deployment, or root domain is not exact", () => {
    expect(readGoogleTagManagerPublicConfig({})).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GTM_ENABLED: undefined,
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GTM_ENABLED: "false",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GTM_ENABLED: "TRUE",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GTM_ID: undefined,
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GTM_ID: "GTM-mdxnqvgb",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GTM_ID: "GTM-BAD ID",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GTM_ID: "G-MDXNQVGB",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GA4_MEASUREMENT_ID: undefined,
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GA4_MEASUREMENT_ID: "",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GA4_MEASUREMENT_ID: "   ",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GA4_MEASUREMENT_ID: "g-test123456",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GA4_MEASUREMENT_ID: "G-TEST",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GA4_MEASUREMENT_ID: "GTM-TEST1234",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GA4_MEASUREMENT_ID: "G-BAD ID123",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GA4_MEASUREMENT_ID: 1234567890 as unknown as string,
      })
    ).toBeNull();
    expect(isGa4MeasurementId(MEASUREMENT_ID)).toBe(true);
    expect(isGa4MeasurementId(`  ${MEASUREMENT_ID}`)).toBe(false);
    expect(isGa4MeasurementId({ toString: () => MEASUREMENT_ID })).toBe(false);
    expect(isGa4MeasurementId(["G-TEST123456"])).toBe(false);
    expect(isGoogleTagManagerContainerId("GTM-TEST1234")).toBe(true);
    expect(isGoogleTagManagerContainerId(123456)).toBe(false);
    expect(
      isGoogleTagManagerContainerId({ toString: () => "GTM-TEST1234" })
    ).toBe(false);
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        VERCEL_ENV: "preview",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        VERCEL_ENV: "development",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        VERCEL_ENV: undefined,
        NODE_ENV: "production",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        CARE_GUIDE_ROOT_DOMAIN: "localhost",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        CARE_GUIDE_ROOT_DOMAIN: "www.riveraftercare.com.au",
      })
    ).toBeNull();
  });

  it("accepts an exact production configuration and keeps the harness off Vercel", () => {
    expect(readGoogleTagManagerPublicConfig(PRODUCTION_ENV)).toEqual({
      containerId: "GTM-MDXNQVGB",
      measurementId: MEASUREMENT_ID,
      mode: "production",
      hostname: "riveraftercare.com.au",
    });
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_GA4_MEASUREMENT_ID: `  ${MEASUREMENT_ID}  `,
      })
    ).toEqual({
      containerId: "GTM-MDXNQVGB",
      measurementId: MEASUREMENT_ID,
      mode: "production",
      hostname: "riveraftercare.com.au",
    });
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        RIVER_GTM_E2E: "1",
      })
    ).toEqual({
      containerId: "GTM-MDXNQVGB",
      measurementId: MEASUREMENT_ID,
      mode: "production",
      hostname: "riveraftercare.com.au",
    });
    expect(
      readGoogleTagManagerPublicConfig({
        NEXT_PUBLIC_GTM_ENABLED: "true",
        NEXT_PUBLIC_GTM_ID: "GTM-TEST1234",
        RIVER_GTM_E2E: "1",
        NODE_ENV: "development",
        CARE_GUIDE_ROOT_DOMAIN: "riveraftercare.com.au",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        NEXT_PUBLIC_GTM_ENABLED: "true",
        NEXT_PUBLIC_GTM_ID: "GTM-TEST1234",
        RIVER_GTM_E2E: "1",
        VERCEL_ENV: "production",
        NODE_ENV: "development",
        CARE_GUIDE_ROOT_DOMAIN: "localhost",
        CARE_GUIDE_E2E_BUILD: "1",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        ...PRODUCTION_ENV,
        RIVER_GTM_E2E: "1",
        VERCEL_ENV: "preview",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        NEXT_PUBLIC_GTM_ENABLED: "true",
        NEXT_PUBLIC_GTM_ID: "GTM-TEST1234",
        NEXT_PUBLIC_GA4_MEASUREMENT_ID: MEASUREMENT_ID,
        RIVER_GTM_E2E: "1",
        NODE_ENV: "development",
        CARE_GUIDE_ROOT_DOMAIN: "localhost",
      })
    ).toEqual({
      containerId: "GTM-TEST1234",
      measurementId: MEASUREMENT_ID,
      mode: "harness",
      hostname: "localhost",
    });
    expect(
      googleTagManagerScriptSource({
        containerId: "GTM-MDXNQVGB",
        measurementId: MEASUREMENT_ID,
        mode: "production",
        hostname: "riveraftercare.com.au",
      })
    ).toBe("https://www.googletagmanager.com/gtm.js?id=GTM-MDXNQVGB");
    expect(
      googleTagManagerScriptSource({
        containerId: "GTM-TEST1234",
        measurementId: MEASUREMENT_ID,
        mode: "harness",
        hostname: "localhost",
      })
    ).toBe("/__river/gtm-test.js?id=GTM-TEST1234");
    expect(GTM_SCRIPT_ORIGIN).toBe("https://www.googletagmanager.com");
  });

  it("does not inline the container id outside the server config reader", () => {
    const clientFiles = [
      "app/(marketing)/components/marketing-analytics.tsx",
      "lib/telemetry/google-tag-manager/loader.ts",
      "lib/telemetry/google-tag-manager/events.ts",
      "app/(staff)/layout.tsx",
      "app/(aftercare)/layout.tsx",
      "app/(marketing)/layout.tsx",
    ];
    for (const file of clientFiles) {
      const source = readFileSync(file, "utf8");
      expect(source, file).not.toContain("GTM-MDXNQVGB");
      expect(source, file).not.toContain("NEXT_PUBLIC_GTM_ID");
      expect(source, file).not.toContain("NEXT_PUBLIC_GA4_MEASUREMENT_ID");
      expect(source, file).not.toContain(MEASUREMENT_ID);
      expect(source, file).not.toContain("googletagmanager.com");
      expect(source, file).not.toContain("ns.html?id=");
    }
  });

  it("keeps the harness from a production or preview process", () => {
    expect(
      readGoogleTagManagerPublicConfig({
        NEXT_PUBLIC_GTM_ENABLED: "true",
        NEXT_PUBLIC_GTM_ID: "GTM-TEST1234",
        RIVER_GTM_E2E: "1",
        VERCEL: "1",
        NODE_ENV: "development",
        CARE_GUIDE_ROOT_DOMAIN: "localhost",
      })
    ).toBeNull();
    expect(
      readGoogleTagManagerPublicConfig({
        NEXT_PUBLIC_GTM_ENABLED: "true",
        NEXT_PUBLIC_GTM_ID: "GTM-TEST1234",
        RIVER_GTM_E2E: "1",
        NODE_ENV: "production",
        CARE_GUIDE_ROOT_DOMAIN: "localhost",
      })
    ).toBeNull();
  });
});
