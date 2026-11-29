import { SERVICE_CATEGORY_CATALOGUE } from "@/lib/aftercare/service-category";
import {
  specialtyDirectory,
  specialtyMarketingProfile,
  type SpecialtyDirectory,
  type SpecialtyDirectoryItem,
  type SpecialtyReleaseView,
} from "@/lib/marketing/specialty-directory";
import type { VerticalThemeId } from "@/lib/marketing/vertical-landing";

export const CLINIC_HUB_PATH = "/clinics";
export const CLINIC_HUB_NAV_LABEL = "Overview";

export const ALL_CLINIC_VERTICAL_PATHS = SERVICE_CATEGORY_CATALOGUE.map(
  (item) => item.marketingPath
);

export type ClinicVerticalPath = (typeof ALL_CLINIC_VERTICAL_PATHS)[number];

export const CLINIC_VERTICAL_PATHS = ALL_CLINIC_VERTICAL_PATHS.filter((path) =>
  SERVICE_CATEGORY_CATALOGUE.some(
    (item) => item.marketingPath === path && item.publiclyMarketed
  )
);

export interface ClinicVerticalNavItem {
  path: ClinicVerticalPath;
  themeId: VerticalThemeId;
  navLabel: string;
  cardTitle: string;
  cardCopy: string;
}

function toNavItem(item: SpecialtyDirectoryItem): ClinicVerticalNavItem {
  return {
    path: item.href,
    themeId: item.themeId,
    navLabel: item.label,
    cardTitle: item.cardTitle,
    cardCopy: item.cardCopy,
  };
}

/** Public specialty links, in catalogue order. Unpublished specialties are omitted. */
export const CLINIC_VERTICAL_NAV: readonly ClinicVerticalNavItem[] =
  specialtyDirectory("").items.map(toNavItem);

export function isClinicVerticalPath(path: string): path is ClinicVerticalPath {
  return (ALL_CLINIC_VERTICAL_PATHS as readonly string[]).includes(path);
}

export function isPublicClinicVerticalPath(
  path: string
): path is ClinicVerticalPath {
  return (CLINIC_VERTICAL_PATHS as readonly string[]).includes(path);
}

export function isClinicHubPath(path: string): path is typeof CLINIC_HUB_PATH {
  return path === CLINIC_HUB_PATH;
}

export function isClinicAcquisitionPath(path: string): boolean {
  return isClinicHubPath(path) || isPublicClinicVerticalPath(path);
}

export function isClinicVerticalSeoPath(
  path: string
): path is ClinicVerticalPath {
  return isClinicVerticalPath(path);
}

export function clinicDirectory(
  currentPath: string,
  view: SpecialtyReleaseView = "public"
): SpecialtyDirectory {
  return specialtyDirectory(currentPath, view);
}

export function clinicDirectoryNavItems(currentPath: string): {
  href: string;
  label: string;
  current: boolean;
  themeId?: VerticalThemeId;
}[] {
  const directory = clinicDirectory(currentPath, "public");
  return [
    {
      href: directory.overview.href,
      label: directory.overview.label,
      current: directory.overview.current,
    },
    ...directory.items.map((item) => ({
      href: item.href,
      label: item.label,
      current: item.current,
      themeId: item.themeId,
    })),
  ];
}

export function specialtyLlmsBlurb(path: ClinicVerticalPath): string {
  const category = SERVICE_CATEGORY_CATALOGUE.find(
    (item) => item.marketingPath === path
  );
  if (!category) {
    return "";
  }
  return specialtyMarketingProfile(category.id).llmsBlurb;
}
