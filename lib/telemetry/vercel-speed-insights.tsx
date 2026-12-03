"use client";

import { SpeedInsights } from "@vercel/speed-insights/next";

type SpeedInsightsVital = {
  type: "vital";
  url: string;
  route?: string;
};

function withoutFragment(value: string): string {
  try {
    const url = new URL(value);
    if (!url.hash) {
      return value;
    }
    url.hash = "";
    return url.toString();
  } catch {
    const hash = value.indexOf("#");
    return hash === -1 ? value : value.slice(0, hash);
  }
}

/**
 * Speed Insights records `location.href`, which includes the fragment.
 * Account tokens live in that fragment. Vitals keep the path and query.
 */
export function vercelSpeedInsightsBeforeSend(
  event: SpeedInsightsVital
): SpeedInsightsVital {
  const url = withoutFragment(event.url);
  return url === event.url ? event : { ...event, url };
}

export function VercelSpeedInsights() {
  return <SpeedInsights beforeSend={vercelSpeedInsightsBeforeSend} />;
}
