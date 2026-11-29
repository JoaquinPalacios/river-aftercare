import { readErrorTrackingRelease } from "./error-tracking-runtime";

type Env = Record<string, string | undefined>;

function readOptional(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function shouldUploadSentrySourceMaps(env: Env = process.env): boolean {
  if (env.VITEST || env.NODE_ENV === "test") {
    return false;
  }

  const hasCredentials = Boolean(
    readOptional(env.SENTRY_AUTH_TOKEN) &&
    readOptional(env.SENTRY_ORG) &&
    readOptional(env.SENTRY_PROJECT)
  );
  if (!hasCredentials) {
    return false;
  }

  return (
    env.VERCEL_ENV === "production" || env.SENTRY_UPLOAD_SOURCEMAPS === "true"
  );
}

export function createSentryBuildOptions(env: Env = process.env) {
  const upload = shouldUploadSentrySourceMaps(env);
  // The bundler plugin reads SENTRY_AUTH_TOKEN from the environment even when
  // these options omit it, then associates the git revision with a release.
  if (!upload && env === process.env) {
    delete process.env.SENTRY_AUTH_TOKEN;
  }
  const org = readOptional(env.SENTRY_ORG);
  const project = readOptional(env.SENTRY_PROJECT);
  const authToken = upload ? readOptional(env.SENTRY_AUTH_TOKEN) : undefined;
  const release = readErrorTrackingRelease(env);

  return {
    ...(org ? { org } : {}),
    ...(project ? { project } : {}),
    ...(authToken ? { authToken } : {}),
    silent: true,
    telemetry: false,
    sourcemaps: {
      disable: !upload,
    },
    release: {
      ...(release ? { name: release } : {}),
      create: upload,
      finalize: upload,
      // The plugin otherwise calls set-commits whenever the auth token is present.
      ...(upload ? {} : { setCommits: false as const }),
    },
    bundleSizeOptimizations: {
      excludeDebugStatements: true,
      excludeTracing: true,
      excludeReplayShadowDom: true,
      excludeReplayIframe: true,
      excludeReplayWorker: true,
    },
    routeManifestInjection: false as const,
    errorHandler() {
      // Source-map upload or Sentry CLI failure must never fail the app build.
    },
  };
}
