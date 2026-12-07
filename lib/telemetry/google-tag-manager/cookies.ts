const GOOGLE_ANALYTICS_COOKIE_PREFIXES = [
  "_ga",
  "_gid",
  "_gat",
  "_gcl_",
] as const;

export function isGoogleAnalyticsCookieName(name: string): boolean {
  return GOOGLE_ANALYTICS_COOKIE_PREFIXES.some(
    (prefix) => name === prefix || name.startsWith(prefix)
  );
}

/**
 * Expires Google analytics cookies the page can see.
 *
 * The required GA4 setting is `cookie_domain: none`, which omits the Domain
 * attribute and creates a host-only cookie. The empty-domain line below is
 * the one that removes that cookie. Lines for `Domain=<host>` and
 * `Domain=.<host>` also run so a misconfigured container that used `auto`
 * does not leave `_ga` on `.riveraftercare.com.au`.
 *
 * Theme, consent, and auth cookies are untouched. HttpOnly cookies are not
 * visible here.
 */
export function googleAnalyticsCookieClearLines(
  cookieHeader: string,
  hostname: string,
  options?: { secure?: boolean }
): string[] {
  const names = new Set<string>();
  for (const part of cookieHeader.split(";")) {
    const name = part.trim().split("=")[0]?.trim() ?? "";
    if (name && isGoogleAnalyticsCookieName(name)) {
      names.add(name);
    }
  }

  const domains = ["", hostname, hostname ? `.${hostname}` : ""].filter(
    (domain, index, all) => domain === "" || all.indexOf(domain) === index
  );
  const secure = options?.secure ? "; Secure" : "";
  const lines: string[] = [];
  for (const name of names) {
    for (const domain of domains) {
      const domainAttribute = domain ? `; Domain=${domain}` : "";
      lines.push(
        `${name}=; Path=/; Max-Age=0; SameSite=Lax${secure}${domainAttribute}`
      );
    }
  }
  return lines;
}

export function clearFirstPartyGoogleAnalyticsCookies(): void {
  if (typeof document === "undefined") {
    return;
  }
  const lines = googleAnalyticsCookieClearLines(
    document.cookie,
    window.location.hostname,
    { secure: window.location.protocol === "https:" }
  );
  for (const line of lines) {
    document.cookie = line;
  }
}
