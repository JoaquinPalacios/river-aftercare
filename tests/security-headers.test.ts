import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { describe, expect, it } from "vitest";

import {
  ASSET_DOCUMENT_CONTENT_SECURITY_POLICY,
  AUTH_REFERRER_POLICY,
  FRAME_ANCESTORS_NONE,
  FRAMING_DENY_SOURCE,
  LOCAL_THEME_FRAME_ANCESTORS,
  LOCAL_THEME_SYNC_SOURCE,
  PERMISSIONS_POLICY,
  REFERRER_POLICY,
  SENSITIVE_AUTH_HEADER_SOURCES,
  securityHeaderRules,
} from "@/lib/http/security-headers";

const require = createRequire(import.meta.url);
const { pathToRegexp, regexpToFunction } =
  require("next/dist/compiled/path-to-regexp") as {
    pathToRegexp: (
      path: string,
      keys: unknown[],
      options: { strict: boolean; sensitive: boolean; delimiter: string }
    ) => RegExp;
    regexpToFunction: (
      regexp: RegExp,
      keys: unknown[]
    ) => (pathname: string) => unknown;
  };

function sourceMatches(source: string, pathname: string): boolean {
  const keys: unknown[] = [];
  const regexp = pathToRegexp(source, keys, {
    strict: false,
    sensitive: false,
    delimiter: "/",
  });
  return Boolean(regexpToFunction(regexp, keys)(pathname));
}

function headerValue(source: string, key: string): string | undefined {
  const rule = securityHeaderRules().find((item) => item.source === source);
  return rule?.headers.find((header) => header.key === key)?.value;
}

describe("security header rules", () => {
  it("sets isolation headers without HSTS or a script policy", () => {
    const rules = securityHeaderRules();
    const serialized = JSON.stringify(rules);

    expect(headerValue("/:path*", "X-Content-Type-Options")).toBe("nosniff");
    expect(headerValue("/:path*", "Referrer-Policy")).toBe(REFERRER_POLICY);
    expect(headerValue("/:path*", "Permissions-Policy")).toBe(
      PERMISSIONS_POLICY
    );
    expect(serialized).not.toContain("Strict-Transport-Security");
    expect(serialized).not.toContain("script-src");
    expect(serialized).not.toContain("unsafe-inline");
    expect(PERMISSIONS_POLICY).toContain("camera=()");
    expect(PERMISSIONS_POLICY).toContain("microphone=()");
    expect(PERMISSIONS_POLICY).toContain("geolocation=()");
    expect(PERMISSIONS_POLICY).toContain("payment=()");
    expect(PERMISSIONS_POLICY).toContain("clipboard-write=(self)");
    expect(PERMISSIONS_POLICY).toContain("clipboard-read=(self)");
  });

  it("denies framing except for the local theme-sync document", () => {
    expect(headerValue(FRAMING_DENY_SOURCE, "Content-Security-Policy")).toBe(
      FRAME_ANCESTORS_NONE
    );
    expect(headerValue(FRAMING_DENY_SOURCE, "X-Frame-Options")).toBe("DENY");
    expect(
      headerValue(LOCAL_THEME_SYNC_SOURCE, "Content-Security-Policy")
    ).toBe(LOCAL_THEME_FRAME_ANCESTORS);
    expect(headerValue(LOCAL_THEME_SYNC_SOURCE, "X-Frame-Options")).toBe(
      undefined
    );

    for (const pathname of [
      "/",
      "/login",
      "/pricing",
      "/api/auth/login",
      "/clinics/clinic/branding/logo.svg",
      "/clinic-branding/clinic/logo.svg",
    ]) {
      expect(sourceMatches(FRAMING_DENY_SOURCE, pathname), pathname).toBe(true);
      expect(sourceMatches(LOCAL_THEME_SYNC_SOURCE, pathname), pathname).toBe(
        false
      );
    }

    expect(sourceMatches(FRAMING_DENY_SOURCE, "/api/ui-theme")).toBe(false);
    expect(sourceMatches(LOCAL_THEME_SYNC_SOURCE, "/api/ui-theme")).toBe(true);
    expect(LOCAL_THEME_FRAME_ANCESTORS).toContain("http://localhost:*");
    expect(LOCAL_THEME_FRAME_ANCESTORS).toContain("http://*.localhost:*");
    expect(LOCAL_THEME_FRAME_ANCESTORS).not.toContain("https://");
  });

  it("uses a stricter referrer policy on authentication routes", () => {
    for (const source of SENSITIVE_AUTH_HEADER_SOURCES) {
      expect(headerValue(source, "Referrer-Policy")).toBe(AUTH_REFERRER_POLICY);
    }
    expect(SENSITIVE_AUTH_HEADER_SOURCES).toEqual([
      "/login",
      "/forgot-password",
      "/reset-password",
      "/accept-invitation",
      "/confirm-email-change",
      "/verify-registration",
      "/register",
      "/api/auth/:path*",
    ]);
  });

  it("keeps the asset document policy sandboxed and unframed", () => {
    expect(ASSET_DOCUMENT_CONTENT_SECURITY_POLICY).toBe(
      "default-src 'none'; sandbox; frame-ancestors 'none'"
    );
    for (const file of [
      "lib/clinic-assets/read-clinic-logo.ts",
      "lib/platform-assets/read-platform-seo-asset.ts",
    ]) {
      expect(readFileSync(file, "utf8")).toContain(
        "ASSET_DOCUMENT_CONTENT_SECURITY_POLICY"
      );
    }
  });

  it("disables the Next.js powered-by header in the supported config", () => {
    const source = readFileSync("next.config.ts", "utf8");
    expect(source).toContain("poweredByHeader: false");
    expect(source).toContain("securityHeaderRules()");
    expect(source).not.toContain("Strict-Transport-Security");
  });
});
