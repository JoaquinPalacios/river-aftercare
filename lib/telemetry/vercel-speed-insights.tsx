import { analyticsOptedOut } from "@/lib/telemetry/commercial-analytics";
import { normalizePathname } from "@/lib/tenancy/paths";
import { sanitizedMeasurementUrl } from "@/lib/telemetry/vercel-measurement";

export type SpeedInsightsVital = {
  type: "vital";
  url: string;
  route?: string;
};

/**
 * Official Speed Insights `beforeSend`.
 *
 * Package 2.1.0 records `location.href` as `href`, including the query and
 * fragment, unless a dataset path differs from the pathname. This app does
 * not set that path. The Next.js helper is not used: with no dynamic params
 * it treats search parameters as route params. `beforeSend` can replace
 * `href` and can drop the vital. It cannot remove the attribution selector
 * the script attaches afterwards, so vitals stay on the marketing allowlist
 * only. `va-disable` drops the vital.
 */
export function vercelSpeedInsightsBeforeSend(
  event: SpeedInsightsVital
): SpeedInsightsVital | null {
  if (analyticsOptedOut()) {
    return null;
  }

  const url = sanitizedMeasurementUrl(event.url);
  if (!url) {
    return null;
  }

  if (event.route != null) {
    let route: string;
    try {
      route = normalizePathname(event.route);
    } catch {
      return null;
    }
    if (route !== new URL(url).pathname) {
      return null;
    }
  }

  if (url === event.url) {
    return event;
  }

  return { ...event, url };
}
