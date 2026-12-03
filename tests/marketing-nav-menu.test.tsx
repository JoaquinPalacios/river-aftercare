import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";

import { MarketingNavMenu } from "@/app/(marketing)/components/marketing-nav-menu";
import { MARKETING_COMPACT_NAV_MEDIA_QUERY } from "@/lib/marketing/breakpoints";
import { specialtyDirectory } from "@/lib/marketing/specialty-directory";

describe("marketing mobile navigation", () => {
  it("puts About, Pricing, Contact, and Sign in inside the site menu", () => {
    const html = renderToStaticMarkup(
      <MarketingNavMenu
        staffHref="http://app.localhost:3000/login"
        items={[
          { href: "/about", label: "About" },
          { href: "/pricing", label: "Pricing" },
          { href: "/contact", label: "Contact", current: true },
        ]}
        clinicItems={[
          { href: "/clinics", label: "Overview" },
          { href: "/dental", label: "Dental", themeId: "dental" },
          {
            href: "/physiotherapy",
            label: "Physiotherapy",
            themeId: "physiotherapy",
          },
          {
            href: "/chiropractic",
            label: "Chiropractic",
            themeId: "chiropractic",
          },
          {
            href: "/cosmetic-clinics",
            label: "Cosmetic & aesthetic",
            themeId: "cosmetic",
          },
        ]}
      />
    );

    expect(html).toContain("Site menu");
    expect(html).toContain("For clinics");
    expect(html).toContain("Overview");
    expect(html).toContain("Dental");
    expect(html).toContain("Physiotherapy");
    expect(html).toContain("Chiropractic");
    expect(html).toContain("Cosmetic &amp; aesthetic");
    expect(html).toContain("About");
    expect(html).toContain("Pricing");
    expect(html).toContain("Contact");
    expect(html).toContain(">Sign in<");
    expect(html).not.toContain("Start free trial");
    expect(html).not.toContain(">Get started<");
    expect(html).not.toContain("/register");
    expect(html).not.toContain("Staff sign in");
    expect(html).toContain("http://app.localhost:3000/login");
    expect(html).toContain("Switch to light mode");
    expect(html).toContain("Switch to dark mode");
    expect(html).not.toContain(">Theme<");
    expect(html).not.toContain("navMenuThemeOption");
    expect(html).toContain("navMenuRow");
    expect(html).toContain("navMenuMeta");
    expect(html).toContain("navMenuOverview");
    expect(html).toContain("navMenuDisclosure");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("aria-controls=");
    expect(html).toContain("inert");
    expect(html).toContain('data-vertical="dental"');
    expect(html).not.toContain("How it works");
    expect(html).not.toContain("Clinic preview");
  });

  it("nests specialties in collapsed catalogue categories", () => {
    const directory = specialtyDirectory("/dental");
    const html = renderToStaticMarkup(
      <MarketingNavMenu
        staffHref="http://app.localhost:3000/login"
        items={[{ href: "/about", label: "About" }]}
        clinicItems={directory.items.map((item) => ({
          href: item.href,
          label: item.label,
          current: item.current,
          themeId: item.themeId,
        }))}
        clinicDirectory={directory}
      />
    );

    expect(html).toContain("Dental &amp; oral health");
    expect(html).toContain("Allied health");
    expect(html).toContain("Medical &amp; aesthetic");
    expect(html).toContain('data-section-current="true"');
    expect(html).toContain('data-group-current="true"');
    expect(html.match(/aria-expanded="false"/g)?.length).toBeGreaterThanOrEqual(
      4
    );
    expect(html).not.toContain('aria-expanded="true"');
  });

  it("adds Get started to the site menu only when a commercial href is provided", () => {
    const html = renderToStaticMarkup(
      <MarketingNavMenu
        staffHref="http://app.localhost:3000/login"
        commercialHref="/pricing"
        items={[{ href: "/pricing", label: "Pricing" }]}
        clinicItems={[{ href: "/clinics", label: "Overview" }]}
      />
    );

    const started = html.indexOf(">Get started<");
    const signIn = html.indexOf(">Sign in<");
    expect(started).toBeGreaterThan(-1);
    expect(signIn).toBeGreaterThan(started);
    expect(html).toContain('href="/pricing"');
    expect(html).not.toContain("/register");
    expect(html).not.toContain("Start free trial");
  });

  it("uses full-row menu interaction styles with a 44px minimum height", () => {
    const styles = readFileSync("app/(marketing)/marketing.module.css", "utf8");

    expect(styles).toContain(".navMenuRow");
    expect(styles).toContain("min-height: 2.75rem");
    expect(styles).toContain("width: 100%");
    expect(styles).toContain("@media (hover: hover) and (pointer: fine)");
    expect(styles).toContain(".navMenuRow:focus-visible");
    expect(styles).not.toMatch(/\.navMenuRow:focus,/);
    expect(styles).not.toMatch(/\.navMenuRow:focus\s*\{/);
    expect(styles).toContain(".navMenuRow:active");
    expect(styles).toContain(".navStaff");
    expect(styles).toContain(".navTheme");
    expect(styles).toContain("display: none");
    expect(styles).toContain(".navMenuMeta");
    expect(styles).toContain("100dvh");
    expect(styles).toContain("100svh");
    expect(styles).toContain("env(safe-area-inset-bottom");
    expect(styles).toContain("overflow-y: auto");
    expect(styles).toContain("grid-template-rows: 0fr");
    expect(styles).toContain("grid-template-rows: 1fr");
    expect(styles).toContain("200ms");
    expect(styles).toContain(".navMenuPanel:popover-open");
    expect(styles).toContain(MARKETING_COMPACT_NAV_MEDIA_QUERY);
    expect(styles).toContain(".navThemeToggle");
    expect(styles).toContain(".navMenuCategory");
    expect(styles).toMatch(
      /\.navMenuPanel:popover-open\s*\{[^}]*display:\s*flex/
    );
    expect(styles).not.toContain(".navMenuLink");
  });

  it("parks pointer focus on the panel and moves keyboard open to the first available control", () => {
    const source = readFileSync(
      "app/(marketing)/components/marketing-nav-menu.tsx",
      "utf8"
    );

    expect(source).toContain("tabIndex={-1}");
    expect(source).toContain("openIntentRef");
    expect(source).toContain("pointerdown");
    expect(source).toContain("menu.focus({ preventScroll: true })");
    expect(source).toContain("first.focus({ preventScroll: true })");
  });
});
