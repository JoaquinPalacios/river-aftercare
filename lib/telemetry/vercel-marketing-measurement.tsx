"use client";

import { inject, pageview } from "@vercel/analytics";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { analyticsOptedOut } from "@/lib/telemetry/commercial-analytics";
import { normalizePathname } from "@/lib/tenancy/paths";
import {
  isVercelMeasurementLocation,
  isVercelMeasurementPath,
} from "@/lib/telemetry/vercel-measurement";
import { vercelSpeedInsightsBeforeSend } from "@/lib/telemetry/vercel-speed-insights";
import { vercelWebAnalyticsBeforeSend } from "@/lib/telemetry/vercel-web-analytics";

/**
 * Marketing-only Vercel measurement.
 *
 * The script is not inserted until the browser host and path are on the
 * allowlist and `localStorage["va-disable"]` is not `"1"`. `beforeSend`
 * still drops a later event if that opt-out is set after the script loaded.
 * Google Tag Manager's flag does not control this component.
 */
export function VercelMarketingMeasurement() {
  const pathname = usePathname();
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    function sync() {
      const path = normalizePathname(pathname || window.location.pathname);
      setEnabled(
        isVercelMeasurementPath(path) &&
          isVercelMeasurementLocation(window.location) &&
          !analyticsOptedOut()
      );
    }

    sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key === "va-disable") {
        sync();
      }
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", sync);
    };
  }, [pathname]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    inject({
      beforeSend: vercelWebAnalyticsBeforeSend,
      disableAutoTrack: true,
      framework: "react",
    });
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    pageview({
      path: normalizePathname(pathname || window.location.pathname),
    });
  }, [enabled, pathname]);

  if (!enabled) {
    return null;
  }

  return <SpeedInsights beforeSend={vercelSpeedInsightsBeforeSend} />;
}
