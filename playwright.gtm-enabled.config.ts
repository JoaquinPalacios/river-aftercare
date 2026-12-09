import "dotenv/config";

import path from "node:path";

import { defineConfig } from "@playwright/test";

import { e2eDatabaseUrl } from "./e2e/helpers/database";

/**
 * Isolated harness for the enabled loader.
 * The default Playwright server does not set these variables, so the
 * marketing suite stays dark. This build still refuses a Vercel environment:
 * the server command unsets VERCEL and VERCEL_ENV, and the harness only
 * arms for localhost. The container script is same-origin and mocked.
 * Nothing here is a Google Tag Manager or GA4 validation.
 */
const port = 4174;
const e2eClinicAssetRoot = path.join(
  process.cwd(),
  ".data",
  "clinic-assets-e2e"
);

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/google-tag-manager-enabled.spec.ts",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 1,
  reporter: [["list"]],
  outputDir: "test-results-gtm",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "env -u VERCEL -u VERCEL_ENV bash scripts/e2e-next-server.sh",
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 300_000,
    stdout: "pipe",
    stderr: "pipe",
    env: {
      ...process.env,
      E2E_PORT: String(port),
      CARE_GUIDE_E2E_BUILD: "1",
      CARE_GUIDE_METADATA_BASE: `http://localhost:${port}`,
      CARE_GUIDE_ROOT_DOMAIN: "localhost",
      DATABASE_URL: e2eDatabaseUrl(),
      CLINIC_ASSET_STORAGE_DRIVER: "filesystem",
      CLINIC_ASSET_FILESYSTEM_ROOT: e2eClinicAssetRoot,
      CONTACT_EMAIL_TO: process.env.CONTACT_EMAIL_TO ?? "hello@example.test",
      CONTACT_EMAIL_FROM:
        process.env.CONTACT_EMAIL_FROM ??
        "River Aftercare <website@example.test>",
      CONTACT_MAILER: process.env.CONTACT_MAILER ?? "memory",
      RIVER_AFTERCARE_SUPPORT_EMAIL:
        process.env.RIVER_AFTERCARE_SUPPORT_EMAIL ?? "support@example.test",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY:
        process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ??
        "1x00000000000000000000AA",
      TURNSTILE_SECRET_KEY:
        process.env.TURNSTILE_SECRET_KEY ??
        "1x0000000000000000000000000000000AA",
      REGISTRATION_ENABLED: "true",
      RIVER_GTM_E2E: "1",
      NEXT_PUBLIC_GTM_ENABLED: "true",
      NEXT_PUBLIC_GTM_ID: "GTM-TEST1234",
      NEXT_PUBLIC_GA4_MEASUREMENT_ID: "G-TEST123456",
      VERCEL: "",
      VERCEL_ENV: "",
    },
  },
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
});
