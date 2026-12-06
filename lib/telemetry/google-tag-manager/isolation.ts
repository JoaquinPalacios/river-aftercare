import { normalizePathname } from "@/lib/tenancy/paths";
import { isGoogleTagManagerPagePath } from "@/lib/telemetry/google-tag-manager/contract";

/**
 * Leaving an allowlisted marketing page for any other same-origin path needs
 * a new browser document. Client-side App Router navigation would keep a
 * Google script alive after the React tree moved on. Cross-origin links
 * already create a new document and are left to the browser.
 */
export function marketingNavigationRequiresNewDocument(
  currentPathname: string,
  destination: URL,
  currentOrigin: string
): boolean {
  if (destination.origin !== currentOrigin) {
    return false;
  }
  if (destination.protocol !== "http:" && destination.protocol !== "https:") {
    return false;
  }

  const current = normalizePathname(currentPathname);
  const next = normalizePathname(destination.pathname);
  if (current === next) {
    return false;
  }

  return (
    isGoogleTagManagerPagePath(current) && !isGoogleTagManagerPagePath(next)
  );
}

export function installMarketingDocumentIsolation(): () => void {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const originalPushState = window.history.pushState.bind(window.history);
  const originalReplaceState = window.history.replaceState.bind(window.history);

  const guard =
    (original: typeof window.history.pushState, replace: boolean) =>
    (data: unknown, unused: string, url?: string | URL | null): void => {
      const destination = destinationUrl(url);
      if (
        destination &&
        marketingNavigationRequiresNewDocument(
          window.location.pathname,
          destination,
          window.location.origin
        )
      ) {
        if (replace) {
          window.location.replace(destination.href);
        } else {
          window.location.assign(destination.href);
        }
        return;
      }
      original(data, unused, url);
    };

  window.history.pushState = guard(originalPushState, false);
  window.history.replaceState = guard(originalReplaceState, true);

  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) {
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    if (!(event.target instanceof Element)) {
      return;
    }
    const anchor = event.target.closest("a");
    if (!(anchor instanceof HTMLAnchorElement)) {
      return;
    }
    if (anchor.target && anchor.target !== "_self") {
      return;
    }
    if (anchor.hasAttribute("download")) {
      return;
    }
    let destination: URL;
    try {
      destination = new URL(anchor.href);
    } catch {
      return;
    }
    if (
      !marketingNavigationRequiresNewDocument(
        window.location.pathname,
        destination,
        window.location.origin
      )
    ) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    window.location.assign(destination.href);
  };

  document.addEventListener("click", onClick, true);
  document.documentElement.dataset.marketingIsolation = "ready";

  return () => {
    window.history.pushState = originalPushState;
    window.history.replaceState = originalReplaceState;
    document.removeEventListener("click", onClick, true);
    delete document.documentElement.dataset.marketingIsolation;
  };
}

function destinationUrl(url: string | URL | null | undefined): URL | null {
  if (url == null || url === "") {
    return null;
  }
  try {
    return new URL(String(url), window.location.href);
  } catch {
    return null;
  }
}
