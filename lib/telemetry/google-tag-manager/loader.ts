import {
  GTM_SCRIPT_ELEMENT_ID,
  GTM_SCRIPT_ORIGIN,
  GTM_HARNESS_SCRIPT_PATH,
  isGoogleTagManagerContainerId,
  type GoogleTagManagerPublicConfig,
} from "@/lib/telemetry/google-tag-manager/contract";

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

export function resetGoogleTagManagerLoaderForTests(): void {
  scriptState = "absent";
  insertedContainerId = null;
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
export function loadGoogleTagManager(
  config: GoogleTagManagerPublicConfig
): boolean {
  if (typeof document === "undefined") {
    return false;
  }
  if (
    scriptState === "inserted" &&
    insertedContainerId === config.containerId
  ) {
    return true;
  }
  if (scriptState === "inserted" || scriptState === "failed") {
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
  return true;
}

export function applyDeniedConsent(): void {
  if (typeof window === "undefined") {
    return;
  }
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
