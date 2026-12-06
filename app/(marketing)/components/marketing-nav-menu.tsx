"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { MARKETING_COMPACT_NAV_MEDIA_QUERY } from "@/lib/marketing/breakpoints";
import {
  applyThemePreference,
  MARKETING_THEME_STORAGE_KEY,
  parseThemePreference,
  type ThemePreference,
} from "@/lib/branding/theme-preference";
import { lockDocumentScroll } from "@/lib/marketing/document-scroll-lock";
import { GET_STARTED_LABEL } from "@/lib/marketing/registration-cta";
import { knownCommercialLinkAnalytics } from "@/lib/telemetry/google-tag-manager/attributes";
import type { SpecialtyDirectory } from "@/lib/marketing/specialty-directory";
import type { ServiceCategoryGroup } from "@/lib/aftercare/service-category";

import styles from "../marketing.module.css";

const MOBILE_NAV_MEDIA_QUERY = MARKETING_COMPACT_NAV_MEDIA_QUERY;

export type MarketingMenuItem = {
  href: string;
  label: string;
  current?: boolean;
  themeId?: string;
};

function sectionIsCurrent(
  clinicItems: MarketingMenuItem[],
  clinicDirectory?: SpecialtyDirectory
): boolean {
  if (clinicDirectory) {
    return (
      clinicDirectory.overview.current ||
      clinicDirectory.groups.some((group) =>
        group.items.some((item) => item.current)
      )
    );
  }
  return clinicItems.some((item) => item.current);
}

function firstMenuFocusable(menu: HTMLElement): HTMLElement | null {
  const nodes = menu.querySelectorAll<HTMLElement>("a, button, [role='radio']");
  for (const node of nodes) {
    if (node.closest("[inert]")) {
      continue;
    }
    return node;
  }
  return null;
}

function syncMobileMenuFrame(trigger: HTMLElement, menu: HTMLElement) {
  const bottom = Math.max(0, trigger.getBoundingClientRect().bottom);
  const viewport = window.visualViewport;
  const height = Math.max(0, viewport?.height ?? window.innerHeight);
  menu.style.setProperty("--mk-nav-anchor-bottom", `${bottom}px`);
  menu.style.setProperty("--mk-nav-viewport-height", `${height}px`);
}

function clearMobileMenuFrame(menu: HTMLElement) {
  menu.style.removeProperty("--mk-nav-anchor-bottom");
  menu.style.removeProperty("--mk-nav-viewport-height");
}

function effectiveTheme(preference: ThemePreference): "light" | "dark" {
  if (preference === "light" || preference === "dark") {
    return preference;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function toggleEffectiveTheme() {
  const stored = parseThemePreference(
    localStorage.getItem(MARKETING_THEME_STORAGE_KEY)
  );
  const fromDom = parseThemePreference(
    document.documentElement.getAttribute("data-theme-mode")
  );
  const next =
    effectiveTheme(stored ?? fromDom ?? "system") === "dark" ? "light" : "dark";
  localStorage.setItem(MARKETING_THEME_STORAGE_KEY, next);
  void applyThemePreference(next, { productCookie: true });
}

function keepControlInView(menu: HTMLElement, control: HTMLElement) {
  const align = () => {
    const maxScroll = Math.max(0, menu.scrollHeight - menu.clientHeight);
    if (menu.scrollTop > maxScroll) {
      menu.scrollTop = maxScroll;
    }
    const frame = menu.getBoundingClientRect();
    const box = control.getBoundingClientRect();
    if (box.top < frame.top + 4) {
      menu.scrollTop -= frame.top + 4 - box.top;
    } else if (box.bottom > frame.bottom - 4) {
      menu.scrollTop += box.bottom - (frame.bottom - 4);
    }
  };
  requestAnimationFrame(align);
  window.setTimeout(align, 220);
}

function ThemeActionIcon({ name }: { name: "sun" | "moon" }) {
  if (name === "sun") {
    return (
      <svg
        className={`${styles.navThemeToggleIcon} ${styles.navThemeToggleIconSun}`}
        viewBox="0 0 16 16"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="8" cy="8" r="3" fill="currentColor" />
        <path
          d="M8 1.25v1.5M8 13.25v1.5M1.25 8h1.5M13.25 8h1.5M3.05 3.05l1.06 1.06M11.89 11.89l1.06 1.06M3.05 12.95l1.06-1.06M11.89 4.11l1.06-1.06"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      className={`${styles.navThemeToggleIcon} ${styles.navThemeToggleIconMoon}`}
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M13.2 10.1A5.6 5.6 0 1 1 5.9 2.8 4.6 4.6 0 1 0 13.2 10.1Z"
        fill="currentColor"
      />
    </svg>
  );
}

function MobileThemeToggle({
  buttonRef,
}: {
  buttonRef: { current: HTMLButtonElement | null };
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className={styles.navThemeToggle}
      onClick={toggleEffectiveTheme}
    >
      <ThemeActionIcon name="sun" />
      <ThemeActionIcon name="moon" />
      <span
        className={`${styles.navThemeToggleText} ${styles.navThemeToggleToLight}`}
      >
        Switch to light mode
      </span>
      <span
        className={`${styles.navThemeToggleText} ${styles.navThemeToggleToDark}`}
      >
        Switch to dark mode
      </span>
    </button>
  );
}

function MobileClinicLinks({
  clinicItems,
  clinicDirectory,
  openGroup,
  onToggleGroup,
  panelId,
}: {
  clinicItems: MarketingMenuItem[];
  clinicDirectory?: SpecialtyDirectory;
  openGroup: ServiceCategoryGroup | null;
  onToggleGroup: (id: ServiceCategoryGroup, control: HTMLButtonElement) => void;
  panelId: string;
}) {
  if (clinicDirectory) {
    return (
      <ul className={styles.navMenuSublist} aria-label="For clinics">
        <li className={styles.navMenuOverview}>
          <Link
            className={styles.navMenuRow}
            href={clinicDirectory.overview.href}
            aria-current={clinicDirectory.overview.current ? "page" : undefined}
          >
            {clinicDirectory.overview.label}
          </Link>
        </li>
        {clinicDirectory.groups.map((group) => {
          const expanded = openGroup === group.id;
          const groupPanelId = `${panelId}-${group.id}`;
          const current = group.items.some((item) => item.current);
          return (
            <li key={group.id}>
              <button
                type="button"
                id={`${groupPanelId}-trigger`}
                className={`${styles.navMenuRow} ${styles.navMenuDisclosureTrigger} ${styles.navMenuCategory}`}
                aria-expanded={expanded}
                aria-controls={groupPanelId}
                data-group-current={current ? "true" : undefined}
                onClick={(event) =>
                  onToggleGroup(group.id, event.currentTarget)
                }
              >
                {group.label}
                <span className={styles.navMenuChevron} aria-hidden="true" />
              </button>
              <div
                id={groupPanelId}
                className={styles.navMenuDisclosure}
                data-open={expanded ? "true" : "false"}
                inert={expanded ? undefined : true}
              >
                <div
                  className={`${styles.navMenuDisclosureBody} ${styles.navMenuCategoryBody}`}
                >
                  <ul
                    className={styles.navMenuSublist}
                    aria-label={group.label}
                  >
                    {group.items.map((item) => (
                      <li key={item.href} className={styles.navMenuItem}>
                        <Link
                          className={styles.navMenuRow}
                          href={item.href}
                          aria-current={item.current ? "page" : undefined}
                          data-vertical={item.themeId}
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className={styles.navMenuSublist} aria-label="For clinics">
      {clinicItems.map((item, index) => (
        <li
          key={item.href}
          className={index === 0 ? styles.navMenuOverview : styles.navMenuItem}
        >
          <Link
            className={styles.navMenuRow}
            href={item.href}
            aria-current={item.current ? "page" : undefined}
            data-vertical={item.themeId}
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function MarketingNavMenu({
  items,
  clinicItems,
  clinicDirectory,
  staffHref,
  commercialHref = null,
  onOpenChange,
}: {
  items: MarketingMenuItem[];
  clinicItems: MarketingMenuItem[];
  clinicDirectory?: SpecialtyDirectory;
  staffHref: string;
  commercialHref?: string | null;
  onOpenChange?: (open: boolean) => void;
}) {
  const reactId = useId().replace(/:/g, "");
  const menuId = `mk-nav-${reactId}`;
  const clinicsPanelId = `${menuId}-clinics`;
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const themeRef = useRef<HTMLButtonElement>(null);
  const clinicsTriggerRef = useRef<HTMLButtonElement>(null);
  const clinicsPanelRef = useRef<HTMLDivElement>(null);
  const openIntentRef = useRef<"pointer" | "keyboard">("pointer");
  const onOpenChangeRef = useRef(onOpenChange);
  const [open, setOpen] = useState(false);
  const [clinicsOpen, setClinicsOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<ServiceCategoryGroup | null>(null);
  onOpenChangeRef.current = onOpenChange;
  const clinicsCurrent = sectionIsCurrent(clinicItems, clinicDirectory);

  useEffect(() => {
    const menu = menuRef.current;
    const trigger = triggerRef.current;
    if (!menu || !trigger) {
      return;
    }

    const markPointer = () => {
      openIntentRef.current = "pointer";
    };
    const markKeyboard = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        openIntentRef.current = "keyboard";
      }
    };

    const mobileNavMedia =
      typeof window.matchMedia === "function"
        ? window.matchMedia(MOBILE_NAV_MEDIA_QUERY)
        : null;
    const mobileNavOpen = () =>
      menu.matches(":popover-open") && (mobileNavMedia?.matches ?? true);

    let unlockScroll: (() => void) | undefined;
    const releaseScroll = () => {
      unlockScroll?.();
      unlockScroll = undefined;
    };
    const engageScroll = () => {
      releaseScroll();
      if (!mobileNavOpen()) {
        return;
      }
      const header = menu.closest("header");
      unlockScroll = lockDocumentScroll({
        allowScrollWithin: menu,
        pinHeader: header instanceof HTMLElement ? header : null,
      });
    };

    const resetMenu = () => {
      menu.scrollTop = 0;
      setClinicsOpen(false);
      setOpenGroup(null);
      clearMobileMenuFrame(menu);
    };

    const sync = () => {
      const nextOpen = menu.matches(":popover-open");
      setOpen(nextOpen);
      if (!nextOpen) {
        // Release while the header still treats the menu as open, so the
        // scroll-position restore is not read as a user scroll.
        resetMenu();
        releaseScroll();
        onOpenChangeRef.current?.(false);
        return;
      }

      resetMenu();
      onOpenChangeRef.current?.(true);
      engageScroll();
      syncMobileMenuFrame(trigger, menu);

      // Keyboard open: move to the first available control so Tab/Enter
      // continue in-menu. Pointer/touch open: park focus on the panel so
      // For clinics is not pre-selected. Visible rings stay on :focus-visible.
      if (openIntentRef.current === "keyboard") {
        const focusFirst = () => {
          if (!menu.matches(":popover-open")) {
            return;
          }
          const first = firstMenuFocusable(menu);
          if (first) {
            first.focus({ preventScroll: true });
          }
        };
        focusFirst();
        requestAnimationFrame(focusFirst);
        return;
      }

      menu.focus({ preventScroll: true });
    };

    const onBreakpoint = () => {
      if (!menu.matches(":popover-open")) {
        return;
      }
      if (mobileNavMedia?.matches ?? true) {
        engageScroll();
        syncMobileMenuFrame(trigger, menu);
        return;
      }
      releaseScroll();
      if (typeof menu.hidePopover === "function") {
        menu.hidePopover();
      }
    };

    const onFrameChange = () => {
      if (!menu.matches(":popover-open")) {
        return;
      }
      syncMobileMenuFrame(trigger, menu);
    };

    const viewport = window.visualViewport;
    const theme = themeRef.current;
    const onOutsidePointerDown = (event: PointerEvent) => {
      if (!menu.matches(":popover-open")) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Node)) {
        return;
      }
      if (
        menu.contains(target) ||
        trigger.contains(target) ||
        theme?.contains(target)
      ) {
        return;
      }
      menu.hidePopover();
    };

    trigger.addEventListener("pointerdown", markPointer);
    trigger.addEventListener("keydown", markKeyboard);
    document.addEventListener("pointerdown", onOutsidePointerDown);
    menu.addEventListener("toggle", sync);
    mobileNavMedia?.addEventListener("change", onBreakpoint);
    window.addEventListener("resize", onFrameChange);
    viewport?.addEventListener("resize", onFrameChange);
    viewport?.addEventListener("scroll", onFrameChange);
    return () => {
      releaseScroll();
      trigger.removeEventListener("pointerdown", markPointer);
      trigger.removeEventListener("keydown", markKeyboard);
      document.removeEventListener("pointerdown", onOutsidePointerDown);
      menu.removeEventListener("toggle", sync);
      mobileNavMedia?.removeEventListener("change", onBreakpoint);
      window.removeEventListener("resize", onFrameChange);
      viewport?.removeEventListener("resize", onFrameChange);
      viewport?.removeEventListener("scroll", onFrameChange);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        menuRef.current?.hidePopover();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const toggleClinics = () => {
    if (
      clinicsOpen &&
      clinicsPanelRef.current?.contains(document.activeElement)
    ) {
      clinicsTriggerRef.current?.focus();
    }
    if (clinicsOpen) {
      setOpenGroup(null);
    }
    setClinicsOpen((current) => !current);
  };

  const toggleGroup = (
    id: ServiceCategoryGroup,
    control: HTMLButtonElement
  ) => {
    setOpenGroup((current) => (current === id ? null : id));
    const menu = menuRef.current;
    if (menu) {
      keepControlInView(menu, control);
    }
  };

  return (
    <div className={styles.navMenu}>
      <MobileThemeToggle buttonRef={themeRef} />
      <button
        ref={triggerRef}
        type="button"
        className={styles.navMenuTrigger}
        popoverTarget={menuId}
        popoverTargetAction="toggle"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Site menu"
      >
        <span className={styles.navMenuGlyph} aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      </button>
      <div
        ref={menuRef}
        id={menuId}
        popover="manual"
        tabIndex={-1}
        className={styles.navMenuPanel}
      >
        <ul className={styles.navMenuList}>
          <li className={styles.navMenuGroup}>
            <button
              ref={clinicsTriggerRef}
              type="button"
              className={`${styles.navMenuRow} ${styles.navMenuDisclosureTrigger}`}
              aria-expanded={clinicsOpen}
              aria-controls={clinicsPanelId}
              data-section-current={clinicsCurrent ? "true" : undefined}
              onClick={toggleClinics}
            >
              For clinics
              <span className={styles.navMenuChevron} aria-hidden="true" />
            </button>
            <div
              ref={clinicsPanelRef}
              id={clinicsPanelId}
              className={styles.navMenuDisclosure}
              data-open={clinicsOpen ? "true" : "false"}
              inert={clinicsOpen ? undefined : true}
            >
              <div className={styles.navMenuDisclosureBody}>
                <MobileClinicLinks
                  clinicItems={clinicItems}
                  clinicDirectory={clinicDirectory}
                  openGroup={openGroup}
                  onToggleGroup={toggleGroup}
                  panelId={clinicsPanelId}
                />
              </div>
            </div>
          </li>
          {items.map((item) => (
            <li key={item.label}>
              <Link
                className={styles.navMenuRow}
                href={item.href}
                aria-current={item.current ? "page" : undefined}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className={styles.navMenuMeta}>
          {commercialHref ? (
            <Link
              className={`${styles.navMenuRow} ${styles.navMenuPrimary}`}
              href={commercialHref}
              {...knownCommercialLinkAnalytics(
                commercialHref,
                GET_STARTED_LABEL,
                "mobile_nav"
              )}
            >
              {GET_STARTED_LABEL}
            </Link>
          ) : null}
          <a className={styles.navMenuRow} href={staffHref}>
            Sign in
          </a>
        </div>
      </div>
    </div>
  );
}
