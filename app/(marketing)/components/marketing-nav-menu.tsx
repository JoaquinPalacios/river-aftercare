"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { MarketingNavTheme } from "@/app/(marketing)/components/marketing-nav-theme";
import { MARKETING_MOBILE_MAX_REM } from "@/lib/marketing/breakpoints";
import { lockDocumentScroll } from "@/lib/marketing/document-scroll-lock";
import { GET_STARTED_LABEL } from "@/lib/marketing/registration-cta";
import type { SpecialtyDirectory } from "@/lib/marketing/specialty-directory";

import styles from "../marketing.module.css";

const MOBILE_NAV_MEDIA_QUERY = `(max-width: ${MARKETING_MOBILE_MAX_REM}rem)`;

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

function MobileClinicLinks({
  clinicItems,
  clinicDirectory,
}: {
  clinicItems: MarketingMenuItem[];
  clinicDirectory?: SpecialtyDirectory;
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
        {clinicDirectory.groups.map((group) => (
          <li key={group.id}>
            <p className={styles.navMenuGroupLabel}>{group.label}</p>
            <ul className={styles.navMenuSublist}>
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
          </li>
        ))}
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
  const clinicsTriggerRef = useRef<HTMLButtonElement>(null);
  const clinicsPanelRef = useRef<HTMLDivElement>(null);
  const openIntentRef = useRef<"pointer" | "keyboard">("pointer");
  const onOpenChangeRef = useRef(onOpenChange);
  const [open, setOpen] = useState(false);
  const [clinicsOpen, setClinicsOpen] = useState(false);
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
        const first = firstMenuFocusable(menu);
        if (first) {
          first.focus({ preventScroll: true });
        }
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

    trigger.addEventListener("pointerdown", markPointer);
    trigger.addEventListener("keydown", markKeyboard);
    menu.addEventListener("toggle", sync);
    mobileNavMedia?.addEventListener("change", onBreakpoint);
    window.addEventListener("resize", onFrameChange);
    viewport?.addEventListener("resize", onFrameChange);
    viewport?.addEventListener("scroll", onFrameChange);
    return () => {
      releaseScroll();
      trigger.removeEventListener("pointerdown", markPointer);
      trigger.removeEventListener("keydown", markKeyboard);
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
    setClinicsOpen((current) => !current);
  };

  return (
    <div className={styles.navMenu}>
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
        popover="auto"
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
            >
              {GET_STARTED_LABEL}
            </Link>
          ) : null}
          <a className={styles.navMenuRow} href={staffHref}>
            Sign in
          </a>
          <MarketingNavTheme />
        </div>
      </div>
    </div>
  );
}
