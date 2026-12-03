/**
 * Marketing and patient CSS breakpoints, expressed in rem to match the
 * existing `@media` queries in `marketing.module.css` and `aftercare.css`.
 *
 * Intersection Observer margins are pixel strings, so JS converts with a
 * 16px root — the same default used by those stylesheets.
 */
export const MARKETING_ROOT_FONT_PX = 16;

/** `@media (max-width: 47.99rem)` — stacked mobile layouts */
export const MARKETING_MOBILE_MAX_REM = 47.99;

/** `@media (min-width: 48rem)` — tablet and up */
export const MARKETING_TABLET_MIN_REM = 48;

/** `@media (min-width: 64rem)` — desktop / large layouts */
export const MARKETING_DESKTOP_MIN_REM = 64;

/**
 * Short viewports below the three-column desktop menu. 31.25rem is 500px,
 * enough for the header plus the stacked Clinics dropdown to overflow.
 */
export const MARKETING_COMPACT_NAV_MAX_HEIGHT_REM = 31.25;

/** One rem below the three-column desktop query so the two ranges do not overlap. */
export const MARKETING_BELOW_DESKTOP_MAX_REM = 63.99;

/**
 * Phone widths, and short landscape or tablet heights below 64rem.
 * The three-column desktop dropdown stays on wide, tall viewports.
 */
export const MARKETING_COMPACT_NAV_MEDIA_QUERY = `(max-width: ${MARKETING_MOBILE_MAX_REM}rem), (max-height: ${MARKETING_COMPACT_NAV_MAX_HEIGHT_REM}rem) and (max-width: ${MARKETING_BELOW_DESKTOP_MAX_REM}rem)`;

export const MARKETING_MOBILE_MAX_PX =
  MARKETING_MOBILE_MAX_REM * MARKETING_ROOT_FONT_PX;
export const MARKETING_TABLET_MIN_PX =
  MARKETING_TABLET_MIN_REM * MARKETING_ROOT_FONT_PX;
export const MARKETING_DESKTOP_MIN_PX =
  MARKETING_DESKTOP_MIN_REM * MARKETING_ROOT_FONT_PX;

export const MARKETING_SSR_VIEWPORT_WIDTH_PX = 1280;

export function remToPx(rem: number): number {
  return rem * MARKETING_ROOT_FONT_PX;
}
