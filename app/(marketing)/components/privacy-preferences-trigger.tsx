"use client";

import { useEffect, useState } from "react";

import { isApprovedMeasurementHostname } from "@/lib/telemetry/google-tag-manager/hostname";
import {
  OPEN_PRIVACY_PREFERENCES_EVENT,
  type GoogleTagManagerPublicConfig,
} from "@/lib/telemetry/google-tag-manager/contract";

import consent from "./consent-notice.module.css";

export function PrivacyPreferencesSlot({
  config,
  className,
}: {
  config: GoogleTagManagerPublicConfig | null;
  className?: string;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!config) {
      return;
    }
    setVisible(isApprovedMeasurementHostname(window.location, config.hostname));
  }, [config]);

  if (!visible) {
    return null;
  }

  return (
    <li>
      <PrivacyPreferencesTrigger className={className} />
    </li>
  );
}

export function PrivacyPreferencesTrigger({
  className,
}: {
  className?: string;
}) {
  return (
    <button
      type="button"
      className={[className, consent.trigger].filter(Boolean).join(" ")}
      onClick={() => {
        window.dispatchEvent(new Event(OPEN_PRIVACY_PREFERENCES_EVENT));
      }}
    >
      Privacy preferences
    </button>
  );
}
