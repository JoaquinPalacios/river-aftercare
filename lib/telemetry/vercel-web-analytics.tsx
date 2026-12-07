import type { BeforeSendEvent } from "@vercel/analytics";

import { analyticsOptedOut } from "@/lib/telemetry/commercial-analytics";
import {
  crossOriginReferrerBlocksMeasurement,
  sanitizedMeasurementUrl,
  sanitizeCommercialEventPayload,
} from "@/lib/telemetry/vercel-measurement";

type RuntimeAnalyticsEvent = BeforeSendEvent & {
  payload?: unknown;
};

/**
 * Official Web Analytics `beforeSend`.
 *
 * The installed script (package 2.0.1, script 0.1.3) sends `location.href`
 * when the page path matches, including the query and fragment. It also
 * sends a separate route field only when `pageview({ route })` was called.
 * This app does not pass a route. Query, fragment, and unknown URLs are
 * removed here. Custom event fields are limited to the catalogue allowlist.
 * A cross-origin referrer that is not an origin-only HTTPS URL drops the
 * event, because the script appends that referrer after `beforeSend`.
 */
export function vercelWebAnalyticsBeforeSend(
  event: BeforeSendEvent
): BeforeSendEvent | null {
  if (analyticsOptedOut()) {
    return null;
  }

  const url = sanitizedMeasurementUrl(event.url);
  if (!url) {
    return null;
  }

  if (typeof document !== "undefined" && typeof window !== "undefined") {
    if (
      crossOriginReferrerBlocksMeasurement(
        document.referrer,
        window.location.hostname
      )
    ) {
      return null;
    }
  }

  if (event.type === "event") {
    const payload = sanitizeCommercialEventPayload(
      (event as RuntimeAnalyticsEvent).payload
    );
    if (!payload) {
      return null;
    }
    return { type: "event", url, payload } as BeforeSendEvent;
  }

  if (event.type === "pageview" && url === event.url) {
    return event;
  }

  return { type: "pageview", url };
}
