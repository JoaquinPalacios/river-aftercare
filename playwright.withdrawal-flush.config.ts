import { defineConfig } from "@playwright/test";

/**
 * Queued-hit withdrawal regression.
 *
 * Serves the production-mode build at https://riveraftercare.com.au.
 * The hostname gate requires an empty location.port, so TLS is on 443
 * rather than a high port. Google measurement hosts are not mapped to
 * 0.0.0.0: the spec's refusing proxy is what observes and blocks them.
 * Traces and HAR stay off so request URLs are not stored.
 *
 * The Google library file is required. A missing or empty file fails
 * `beforeAll` in the spec; the suite does not skip. The accepted
 * validation fingerprint is recorded in that spec.
 */
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/google-analytics-withdrawal-queued-hit.spec.ts",
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: [["list"]],
  outputDir: "test-results-withdrawal",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  use: {
    browserName: "chromium",
    ignoreHTTPSErrors: true,
    viewport: { width: 1280, height: 800 },
    trace: "off",
    video: "off",
    screenshot: "off",
    launchOptions: {
      args: [
        "--host-resolver-rules=MAP riveraftercare.com.au 127.0.0.1, MAP app.riveraftercare.com.au 127.0.0.1, MAP demo.riveraftercare.com.au 127.0.0.1",
      ],
    },
  },
  webServer: {
    command:
      'PATH="/usr/local/bin:$PATH" /usr/local/bin/node e2e/withdrawal-flush-server.mjs',
    url: "http://127.0.0.1:4199/",
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
