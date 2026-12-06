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
 * Host-only, exact-host, and parent-domain variants are all cleared so a
 * misconfigured GA4 `cookie_domain: auto` does not leave `_ga` on
 * `.riveraftercare.com.au`. Theme, consent, and auth cookies are untouched.
 * HttpOnly cookies are not visible here and are not clinic session cookies
 * on the marketing host.
 */
export function googleAnalyticsCookieClearLines(
  cookieHeader: string,
  hostname: string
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
  const lines: string[] = [];
  for (const name of names) {
    for (const domain of domains) {
      const domainAttribute = domain ? `; Domain=${domain}` : "";
      lines.push(`${name}=; Path=/; Max-Age=0; SameSite=Lax${domainAttribute}`);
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
    window.location.hostname
  );
  for (const line of lines) {
    document.cookie = line;
  }
}
