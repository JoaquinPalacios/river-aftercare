/**
 * Drops Google measurement calls that were queued before withdrawal.
 *
 * The tag builds a hit while consent is granted and can flush it on
 * pagehide without reading `ga-disable`. A failed flush is retried once
 * against www.google.com, so the guarded call has to look successful.
 * The withdrawal reload discards these patches with the document.
 */

const MEASUREMENT_HOSTS =
  /(^|\.)(google-analytics\.com|analytics\.google\.com|googletagmanager\.com|doubleclick\.net|googleadservices\.com|googlesyndication\.com)$/i;
const GOOGLE_COM_HOSTS = /^(www\.)?google\.com(\.au)?$/i;
const GOOGLE_COM_PATHS = /^\/(g|ccm|pagead|ads)\//;

let installed = false;

export function resetWithdrawalTransportGuardForTests(): void {
  installed = false;
}

export function isGoogleMeasurementUrl(input: unknown): boolean {
  try {
    const raw =
      typeof input === "string"
        ? input
        : typeof URL !== "undefined" && input instanceof URL
          ? input.href
          : typeof Request !== "undefined" && input instanceof Request
            ? input.url
            : undefined;
    if (!raw || typeof window === "undefined") {
      return false;
    }
    const url = new URL(raw, window.location.href);
    return (
      MEASUREMENT_HOSTS.test(url.hostname) ||
      (GOOGLE_COM_HOSTS.test(url.hostname) &&
        GOOGLE_COM_PATHS.test(url.pathname))
    );
  } catch {
    return false;
  }
}

/**
 * Installs the guard for the rest of this document. A second call does
 * nothing. Never call this on grant or on page load.
 */
export function installWithdrawalTransportGuard(): void {
  if (installed || typeof window === "undefined") {
    return;
  }
  installed = true;
  const originalFetch = window.fetch;
  if (typeof originalFetch === "function") {
    window.fetch = function guardedFetch(
      this: unknown,
      ...args: Parameters<typeof fetch>
    ): ReturnType<typeof fetch> {
      if (isGoogleMeasurementUrl(args[0])) {
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      return Reflect.apply(originalFetch, this, args);
    };
  }
  const nav = window.navigator;
  const originalBeacon = nav?.sendBeacon;
  if (typeof originalBeacon === "function") {
    nav.sendBeacon = function guardedBeacon(
      this: unknown,
      ...args: Parameters<Navigator["sendBeacon"]>
    ): boolean {
      if (isGoogleMeasurementUrl(args[0])) {
        return true;
      }
      return Reflect.apply(originalBeacon, this, args);
    };
  }
}
