"use client";

import { Analytics } from "@vercel/analytics/next";
import type { BeforeSendEvent } from "@vercel/analytics/next";

import {
  isRegistrationIntervalQuery,
  isRegistrationPlanQuery,
} from "@/lib/marketing/registration-selection";

const HASH_REDACTED_PATHS = new Set([
  "/reset-password",
  "/accept-invitation",
  "/confirm-email-change",
  "/verify-registration",
]);

function registrationAnalyticsUrl(url: URL): string {
  const plan = url.searchParams.get("plan");
  const interval = url.searchParams.get("interval");
  url.search = "";
  url.hash = "";
  if (typeof plan === "string" && isRegistrationPlanQuery(plan)) {
    url.searchParams.set("plan", plan);
  }
  if (typeof interval === "string" && isRegistrationIntervalQuery(interval)) {
    url.searchParams.set("interval", interval);
  }
  return url.toString();
}

export function vercelWebAnalyticsBeforeSend(
  event: BeforeSendEvent
): BeforeSendEvent | null {
  if (localStorage.getItem("va-disable") === "1") {
    return null;
  }

  try {
    const url = new URL(event.url);
    if (url.pathname === "/register") {
      return { ...event, url: registrationAnalyticsUrl(url) };
    }
    if (HASH_REDACTED_PATHS.has(url.pathname) && url.hash) {
      url.hash = "";
      return { ...event, url: url.toString() };
    }
  } catch {
    return event;
  }

  return event;
}

export function VercelWebAnalytics() {
  return <Analytics beforeSend={vercelWebAnalyticsBeforeSend} />;
}
