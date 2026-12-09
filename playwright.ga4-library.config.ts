import { defineConfig } from "@playwright/test";

/**
 * Direct exercise of a pinned local copy of Google's public gtag library.
 * It does not start the application, and it does not load that library from
 * the network at test time. The file is read from RIVER_GTAG_LIBRARY_PATH.
 */
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/google-analytics-library-withdrawal.spec.ts",
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: [["list"]],
  timeout: 60_000,
  use: {
    browserName: "chromium",
    viewport: { width: 1280, height: 800 },
    launchOptions: {
      args: [
        "--host-resolver-rules=MAP www.google-analytics.com 0.0.0.0, MAP region1.google-analytics.com 0.0.0.0, MAP region1.analytics.google.com 0.0.0.0, MAP www.googletagmanager.com 0.0.0.0, MAP www.google.com 0.0.0.0, MAP analytics.google.com 0.0.0.0, MAP stats.g.doubleclick.net 0.0.0.0, MAP www.googleadservices.com 0.0.0.0, MAP googleads.g.doubleclick.net 0.0.0.0, MAP ad.doubleclick.net 0.0.0.0",
      ],
    },
  },
});
