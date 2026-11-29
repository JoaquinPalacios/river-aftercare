import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  createSentryBuildOptions,
  shouldUploadSentrySourceMaps,
} from "@/lib/observability/sentry-build-options";

const credentials = {
  SENTRY_AUTH_TOKEN: "sntrys_example",
  SENTRY_ORG: "river-aftercare",
  SENTRY_PROJECT: "river-aftercare",
};

describe("Sentry source-map build options", () => {
  it("does not upload source maps without org, project, and auth token", () => {
    expect(shouldUploadSentrySourceMaps({})).toBe(false);
    expect(
      shouldUploadSentrySourceMaps({
        SENTRY_ORG: "river-aftercare",
        SENTRY_PROJECT: "river-aftercare",
      })
    ).toBe(false);
    expect(
      shouldUploadSentrySourceMaps({
        VERCEL_ENV: "production",
        SENTRY_UPLOAD_SOURCEMAPS: "true",
        SENTRY_ORG: "river-aftercare",
        SENTRY_PROJECT: "river-aftercare",
      })
    ).toBe(false);
    expect(
      shouldUploadSentrySourceMaps({
        VERCEL_ENV: "preview",
        SENTRY_UPLOAD_SOURCEMAPS: "true",
      })
    ).toBe(false);
    expect(
      shouldUploadSentrySourceMaps({
        NODE_ENV: "test",
        SENTRY_AUTH_TOKEN: "sntrys_example",
        SENTRY_ORG: "river-aftercare",
        SENTRY_PROJECT: "river-aftercare",
      })
    ).toBe(false);

    const options = createSentryBuildOptions({
      VERCEL_GIT_COMMIT_SHA: "abc1234def",
    });
    expect(options.sourcemaps.disable).toBe(true);
    expect(options.release.name).toBe("abc1234def");
    expect(options.release.create).toBe(false);
    expect(options.release.finalize).toBe(false);
    expect(options.release.setCommits).toBe(false);
    expect(options.telemetry).toBe(false);
    expect(options.routeManifestInjection).toBe(false);
    expect(options.bundleSizeOptimizations.excludeTracing).toBe(true);
    expect(options).not.toHaveProperty("authToken");
    expect(typeof options.errorHandler).toBe("function");
    expect(() => options.errorHandler()).not.toThrow();
  });

  it("uploads on Production when the source-map credentials are present", () => {
    const options = createSentryBuildOptions({
      ...credentials,
      VERCEL_ENV: "production",
      VERCEL_GIT_COMMIT_SHA: "deadbeefcafebabe",
    });
    expect(
      shouldUploadSentrySourceMaps({
        ...credentials,
        VERCEL_ENV: "production",
      })
    ).toBe(true);
    expect(options.sourcemaps.disable).toBe(false);
    expect(options.release.name).toBe("deadbeefcafebabe");
    expect(options.release.create).toBe(true);
    expect(options.release.finalize).toBe(true);
    expect(options.release).not.toHaveProperty("setCommits");
    expect(options.authToken).toBe("sntrys_example");
    expect(() => options.errorHandler()).not.toThrow();
  });

  it("does not upload a local or Preview build that has credentials and no opt-in", () => {
    expect(shouldUploadSentrySourceMaps(credentials)).toBe(false);
    expect(
      shouldUploadSentrySourceMaps({
        ...credentials,
        VERCEL: "1",
      })
    ).toBe(false);
    expect(
      shouldUploadSentrySourceMaps({
        ...credentials,
        VERCEL_ENV: "preview",
      })
    ).toBe(false);
    expect(
      shouldUploadSentrySourceMaps({
        ...credentials,
        SENTRY_UPLOAD_SOURCEMAPS: "TRUE",
      })
    ).toBe(false);
    expect(
      shouldUploadSentrySourceMaps({
        ...credentials,
        SENTRY_UPLOAD_SOURCEMAPS: "1",
      })
    ).toBe(false);

    const local = createSentryBuildOptions({
      ...credentials,
      VERCEL_GIT_COMMIT_SHA: "abc1234def",
    });
    expect(local.sourcemaps.disable).toBe(true);
    expect(local.release.name).toBe("abc1234def");
    expect(local.release.create).toBe(false);
    expect(local.release.finalize).toBe(false);
    expect(local.release.setCommits).toBe(false);
    expect(local).not.toHaveProperty("authToken");
  });

  it("uploads when an explicit opt-in accompanies the credentials", () => {
    const local = createSentryBuildOptions({
      ...credentials,
      SENTRY_UPLOAD_SOURCEMAPS: "true",
      VERCEL_GIT_COMMIT_SHA: "cafebabef00d1234",
    });
    expect(
      shouldUploadSentrySourceMaps({
        ...credentials,
        SENTRY_UPLOAD_SOURCEMAPS: "true",
      })
    ).toBe(true);
    expect(local.sourcemaps.disable).toBe(false);
    expect(local.release.name).toBe("cafebabef00d1234");
    expect(local.release.create).toBe(true);
    expect(local.release.finalize).toBe(true);
    expect(local.release).not.toHaveProperty("setCommits");
    expect(local.authToken).toBe("sntrys_example");

    expect(
      shouldUploadSentrySourceMaps({
        ...credentials,
        VERCEL_ENV: "preview",
        SENTRY_UPLOAD_SOURCEMAPS: "true",
      })
    ).toBe(true);
  });

  it("keeps test runs from uploading even on Production with an opt-in", () => {
    expect(
      shouldUploadSentrySourceMaps({
        ...credentials,
        NODE_ENV: "test",
        VERCEL_ENV: "production",
        SENTRY_UPLOAD_SOURCEMAPS: "true",
      })
    ).toBe(false);
    expect(
      shouldUploadSentrySourceMaps({
        ...credentials,
        VITEST: "true",
        VERCEL_ENV: "production",
        SENTRY_UPLOAD_SOURCEMAPS: "true",
      })
    ).toBe(false);

    const options = createSentryBuildOptions({
      ...credentials,
      VITEST: "true",
      VERCEL_ENV: "production",
      SENTRY_UPLOAD_SOURCEMAPS: "true",
      VERCEL_GIT_COMMIT_SHA: "abc1234def",
    });
    expect(options.sourcemaps.disable).toBe(true);
    expect(options.release.create).toBe(false);
    expect(options.release.finalize).toBe(false);
    expect(options.release.setCommits).toBe(false);
    expect(options).not.toHaveProperty("authToken");
    expect(() => options.errorHandler()).not.toThrow();
  });

  it("drops a live auth token from the build process when that build is not uploading", () => {
    const previous = process.env.SENTRY_AUTH_TOKEN;
    process.env.SENTRY_AUTH_TOKEN = "sntrys_example";
    try {
      const options = createSentryBuildOptions();
      expect(shouldUploadSentrySourceMaps()).toBe(false);
      expect(options).not.toHaveProperty("authToken");
      expect(process.env.SENTRY_AUTH_TOKEN).toBeUndefined();
    } finally {
      if (previous === undefined) {
        delete process.env.SENTRY_AUTH_TOKEN;
      } else {
        process.env.SENTRY_AUTH_TOKEN = previous;
      }
    }
  });

  it("defines Sentry tree-shake flags for the Turbopack client build", () => {
    const source = readFileSync("next.config.ts", "utf8");
    expect(source).toContain("compiler:");
    expect(source).toContain("define:");
    expect(source).toContain("__SENTRY_DEBUG__: false");
    expect(source).toContain("__SENTRY_TRACING__: false");
    expect(source).toContain("__RRWEB_EXCLUDE_IFRAME__: true");
    expect(source).toContain("__RRWEB_EXCLUDE_SHADOW_DOM__: true");
    expect(source).toContain("__SENTRY_EXCLUDE_REPLAY_WORKER__: true");
    expect(source).toContain('"@sentry/nextjs"');
  });
});
