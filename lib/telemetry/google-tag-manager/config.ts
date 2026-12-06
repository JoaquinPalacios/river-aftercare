import "server-only";

import {
  GTM_PRODUCTION_HOSTNAME,
  isGoogleTagManagerContainerId,
  type GoogleTagManagerPublicConfig,
} from "@/lib/telemetry/google-tag-manager/contract";

type Env = Record<string, string | undefined>;

/**
 * Build-time gate for static marketing pages.
 *
 * `NEXT_PUBLIC_GTM_*` is inlined when the marketing layout is prerendered.
 * Changing it in Vercel does nothing until the next production build.
 * A promoted Preview deployment keeps the Preview build's values, so this
 * stays off unless that build itself saw `VERCEL_ENV=production`.
 * Missing, blank, or any value other than the exact string `true` fails closed.
 */
export function readGoogleTagManagerPublicConfig(
  env: Env = process.env
): GoogleTagManagerPublicConfig | null {
  const production = readProductionConfig(env);
  if (production) {
    return production;
  }
  return readHarnessConfig(env);
}

function readActivation(env: Env): { containerId: string } | null {
  if (env.NEXT_PUBLIC_GTM_ENABLED !== "true") {
    return null;
  }
  const containerId = env.NEXT_PUBLIC_GTM_ID?.trim() ?? "";
  if (!isGoogleTagManagerContainerId(containerId)) {
    return null;
  }
  return { containerId };
}

function readProductionConfig(env: Env): GoogleTagManagerPublicConfig | null {
  const activation = readActivation(env);
  if (!activation || env.VERCEL_ENV !== "production") {
    return null;
  }
  const root = env.CARE_GUIDE_ROOT_DOMAIN?.trim().toLowerCase() ?? "";
  if (root !== GTM_PRODUCTION_HOSTNAME) {
    return null;
  }
  return {
    containerId: activation.containerId,
    mode: "production",
    hostname: GTM_PRODUCTION_HOSTNAME,
  };
}

/**
 * Local and Playwright-only stand-in. It never arms on Vercel, and it only
 * accepts the localhost marketing host. The harness script is same-origin.
 */
function readHarnessConfig(env: Env): GoogleTagManagerPublicConfig | null {
  if (env.RIVER_GTM_E2E !== "1") {
    return null;
  }
  if (env.VERCEL?.trim() || env.VERCEL_ENV?.trim()) {
    return null;
  }
  const local =
    env.NODE_ENV === "development" || env.CARE_GUIDE_E2E_BUILD === "1";
  if (!local) {
    return null;
  }
  const root = env.CARE_GUIDE_ROOT_DOMAIN?.trim().toLowerCase() ?? "";
  if (root !== "localhost") {
    return null;
  }
  const activation = readActivation(env);
  if (!activation) {
    return null;
  }
  return {
    containerId: activation.containerId,
    mode: "harness",
    hostname: "localhost",
  };
}
