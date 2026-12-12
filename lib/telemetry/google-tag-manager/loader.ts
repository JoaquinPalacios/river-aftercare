import {
  GTM_SCRIPT_ELEMENT_ID,
  GTM_SCRIPT_ORIGIN,
  GTM_HARNESS_SCRIPT_PATH,
  isGa4MeasurementId,
  isGoogleTagManagerContainerId,
  type GoogleTagManagerPublicConfig,
} from "@/lib/telemetry/google-tag-manager/contract";
import { installWithdrawalTransportGuard } from "@/lib/telemetry/google-tag-manager/withdrawal-transport-guard";

type ConsentState = {
  analytics_storage: "granted" | "denied";
  ad_storage: "denied";
  ad_user_data: "denied";
  ad_personalization: "denied";
};

export type DataLayerEvent = {
  event: string;
  [key: string]: string | number | undefined;
};

type DataLayer = unknown[];

type GtmWindow = Window & {
  dataLayer?: DataLayer;
};

let scriptState: "absent" | "inserted" | "failed" = "absent";
let insertedContainerId: string | null = null;
let insertedMeasurementId: string | null = null;

export function resetGoogleTagManagerLoaderForTests(): void {
  scriptState = "absent";
  insertedContainerId = null;
  insertedMeasurementId = null;
}

/**
 * Google's documented opt-out property. It is not stored, and this module
 * never assigns it false.
 *
 * Google documents setting `window['ga-disable-MEASUREMENT_ID'] = true`
 * before the tag initialises. Setting it during a session that has already
 * loaded the tag is a separate, observed suppression of later hits, including
 * the cookieless `user_engagement` ping. That mid-session behaviour is not a
 * guaranteed permanent behaviour of Google's library.
 */
export function ga4DisablePropertyName(measurementId: string): string {
  return `ga-disable-${measurementId}`;
}

export function disableGoogleAnalyticsCollection(
  measurementId: unknown
): boolean {
  if (typeof window === "undefined" || !isGa4MeasurementId(measurementId)) {
    return false;
  }
  installWithdrawalTransportGuard();
  const target = window as unknown as Record<string, unknown>;
  target[ga4DisablePropertyName(measurementId)] = true;
  return true;
}

function collectionAlreadyDisabled(measurementId: string): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  const target = window as unknown as Record<string, unknown>;
  return target[ga4DisablePropertyName(measurementId)] === true;
}

export function googleTagManagerScriptSource(
  config: GoogleTagManagerPublicConfig
): string | null {
  if (!isGoogleTagManagerContainerId(config.containerId)) {
    return null;
  }
  const id = encodeURIComponent(config.containerId);
  if (config.mode === "harness") {
    return `${GTM_HARNESS_SCRIPT_PATH}?id=${id}`;
  }
  if (config.mode !== "production") {
    return null;
  }
  return `${GTM_SCRIPT_ORIGIN}/gtm.js?id=${id}`;
}

export function isGoogleTagManagerInserted(): boolean {
  return scriptState === "inserted";
}

/**
 * Consent commands are queued before `gtm.js` is requested.
 * Advertising storage stays denied. The container is not requested twice.
 * `next/script` is not used: it belongs in the server tree, and this loader
 * must stay absent until every gate has passed in the browser.
 */
function insertedConfigStillValid(
  config: GoogleTagManagerPublicConfig
): boolean {
  return (
    isGoogleTagManagerContainerId(config.containerId) &&
    isGa4MeasurementId(config.measurementId) &&
    insertedContainerId === config.containerId &&
    insertedMeasurementId === config.measurementId
  );
}

export function loadGoogleTagManager(
  config: GoogleTagManagerPublicConfig
): boolean {
  if (typeof document === "undefined") {
    return false;
  }
  if (scriptState === "inserted") {
    return insertedConfigStillValid(config);
  }
  if (scriptState === "failed") {
    return false;
  }
  if (
    !isGoogleTagManagerContainerId(config.containerId) ||
    !isGa4MeasurementId(config.measurementId) ||
    collectionAlreadyDisabled(config.measurementId)
  ) {
    return false;
  }

  const source = googleTagManagerScriptSource(config);
  if (!source) {
    scriptState = "failed";
    return false;
  }

  const dataLayer = ensureDataLayer();
  pushConsentCommand(dataLayer, "default", deniedConsent());
  pushConsentCommand(dataLayer, "update", {
    ...deniedConsent(),
    analytics_storage: "granted",
  });
  pushGtagSet(dataLayer, "ads_data_redaction", true);
  pushGtagSet(dataLayer, "url_passthrough", false);
  dataLayer.push({
    "gtm.start": Date.now(),
    event: "gtm.js",
  });

  const script = document.createElement("script");
  script.id = GTM_SCRIPT_ELEMENT_ID;
  script.async = true;
  script.src = source;
  script.addEventListener("error", () => {
    scriptState = "failed";
  });
  document.head.appendChild(script);
  scriptState = "inserted";
  insertedContainerId = config.containerId;
  insertedMeasurementId = config.measurementId;
  return true;
}

/**
 * Sets the measurement opt-out before the denied consent update. An invalid
 * id does not invent a property name. The denied update still runs.
 */
export function applyDeniedConsent(measurementId: unknown): void {
  if (typeof window === "undefined") {
    return;
  }
  disableGoogleAnalyticsCollection(measurementId);
  const dataLayer = ensureDataLayer();
  pushConsentCommand(dataLayer, "update", deniedConsent());
}

export function pushDataLayerEvent(event: DataLayerEvent): void {
  if (typeof window === "undefined" || scriptState !== "inserted") {
    return;
  }
  ensureDataLayer().push(event);
}

export function readDataLayerForTests(): DataLayer {
  return ensureDataLayer();
}

function deniedConsent(): ConsentState {
  return {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  };
}

function ensureDataLayer(): DataLayer {
  const target = window as GtmWindow;
  if (!Array.isArray(target.dataLayer)) {
    target.dataLayer = [];
  }
  return target.dataLayer;
}

/**
 * Google's consent API inspects the `arguments` object, not a plain array.
 */
function pushConsentCommand(
  dataLayer: DataLayer,
  command: "default" | "update",
  state: ConsentState
): void {
  pushGtagArguments(dataLayer, "consent", command, state);
}

function pushGtagSet(
  dataLayer: DataLayer,
  key: "ads_data_redaction" | "url_passthrough",
  value: boolean
): void {
  pushGtagArguments(dataLayer, "set", key, value);
}

function pushGtagArguments(dataLayer: DataLayer, ...args: unknown[]): void {
  function gtag() {
    dataLayer.push(arguments);
  }
  const invoke = gtag as (...values: unknown[]) => void;
  invoke(...args);
}
