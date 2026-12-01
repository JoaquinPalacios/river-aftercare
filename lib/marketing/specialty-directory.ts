import {
  SERVICE_CATEGORY_CATALOGUE,
  SERVICE_CATEGORY_GROUPS,
  serviceCategoryGroupLabel,
  type ServiceCategory,
  type ServiceCategoryDefinition,
  type ServiceCategoryGroup,
} from "@/lib/aftercare/service-category";
import type { VerticalThemeId } from "@/lib/marketing/vertical-landing";

export type SpecialtyReleaseView = "public" | "platform";

export interface SpecialtyMarketingProfile {
  category: ServiceCategory;
  path: ServiceCategoryDefinition["marketingPath"];
  themeId: VerticalThemeId;
  navLabel: string;
  cardTitle: string;
  cardCopy: string;
  hubCta: string;
  visualLabel: string;
  visualDetail: string;
  llmsBlurb: string;
  group: ServiceCategoryGroup;
}

const SPECIALTY_MARKETING_PROFILES = {
  DENTAL: {
    themeId: "dental",
    navLabel: "Dental",
    cardTitle: "Dental practices",
    cardCopy:
      "Clear, branded post-treatment instructions patients can return to after dental care.",
    hubCta: "Explore dental aftercare",
    visualLabel: "Dental",
    visualDetail: "Post-treatment instructions",
    llmsBlurb:
      "Dental practices: branded dental post-treatment instructions patients can revisit by link or QR code.",
  },
  ORAL_SURGERY: {
    themeId: "oral-surgery",
    navLabel: "Oral surgery",
    cardTitle: "Oral surgery practices",
    cardCopy:
      "Clinic-branded postoperative instructions patients can reopen after oral surgery.",
    hubCta: "Explore oral surgery aftercare",
    visualLabel: "Oral surgery",
    visualDetail: "Postoperative instructions",
    llmsBlurb:
      "Oral surgery practices: clinic-branded postoperative instructions patients can reopen after leaving the practice. Distinct from routine dental aftercare.",
  },
  PHYSIOTHERAPY: {
    themeId: "physiotherapy",
    navLabel: "Physiotherapy",
    cardTitle: "Physiotherapy clinics",
    cardCopy:
      "Recovery and home-care guidance patients can revisit between appointments.",
    hubCta: "Explore physiotherapy aftercare",
    visualLabel: "Physiotherapy",
    visualDetail: "Recovery",
    llmsBlurb:
      "Physiotherapy clinics: recovery, home-care and written exercise guidance between appointments. Not an exercise-tracking app.",
  },
  CHIROPRACTIC: {
    themeId: "chiropractic",
    navLabel: "Chiropractic",
    cardTitle: "Chiropractic practices",
    cardCopy:
      "Clinic-approved home-care and post-appointment guidance in one branded place.",
    hubCta: "Explore chiropractic aftercare",
    visualLabel: "Chiropractic",
    visualDetail: "Home-care",
    llmsBlurb:
      "Chiropractic practices: clinic-approved home-care and post-appointment guidance patients can revisit between visits by link or QR code.",
  },
  PODIATRY: {
    themeId: "podiatry",
    navLabel: "Podiatry",
    cardTitle: "Podiatry practices",
    cardCopy:
      "Post-treatment and home-care guidance patients can revisit between podiatry appointments.",
    hubCta: "Explore podiatry aftercare",
    visualLabel: "Podiatry",
    visualDetail: "Foot-care guidance",
    llmsBlurb:
      "Podiatry practices: clinic-branded post-treatment and home-care guidance patients can revisit between appointments, without an app or login.",
  },
  COSMETIC_AESTHETIC: {
    themeId: "cosmetic",
    navLabel: "Cosmetic & aesthetic",
    cardTitle: "Cosmetic & aesthetic clinics",
    cardCopy:
      "Post-treatment aftercare that remains part of the clinic experience.",
    hubCta: "Explore cosmetic & aesthetic aftercare",
    visualLabel: "Cosmetic",
    visualDetail: "Aftercare",
    llmsBlurb:
      "Cosmetic and aesthetic clinics: branded post-treatment aftercare patients or clients can revisit by link or QR code, with no app or login.",
  },
  DERMATOLOGY: {
    themeId: "dermatology",
    navLabel: "Dermatology",
    cardTitle: "Dermatology practices",
    cardCopy:
      "Clinic-approved guidance after skin procedures, distinct from cosmetic treatment aftercare.",
    hubCta: "Explore dermatology aftercare",
    visualLabel: "Dermatology",
    visualDetail: "Procedure guidance",
    llmsBlurb:
      "Dermatology practices: clinic-approved guidance after skin procedures. Medical dermatology, not cosmetic treatment positioning.",
  },
  OPHTHALMOLOGY: {
    themeId: "ophthalmology",
    navLabel: "Ophthalmology",
    cardTitle: "Ophthalmology practices",
    cardCopy:
      "Clinician-approved recovery guidance patients and carers can reopen after they leave.",
    hubCta: "Explore ophthalmology aftercare",
    visualLabel: "Ophthalmology",
    visualDetail: "Recovery guidance",
    llmsBlurb:
      "Ophthalmology practices: clinician-approved recovery guidance patients and carers can reopen by link or QR code, without an app or account.",
  },
} as const satisfies Record<
  ServiceCategory,
  {
    themeId: VerticalThemeId;
    navLabel: string;
    cardTitle: string;
    cardCopy: string;
    hubCta: string;
    visualLabel: string;
    visualDetail: string;
    llmsBlurb: string;
  }
>;

export interface SpecialtyDirectoryItem {
  href: SpecialtyMarketingProfile["path"];
  label: string;
  current: boolean;
  themeId: VerticalThemeId;
  cardTitle: string;
  cardCopy: string;
  hubCta: string;
  visualLabel: string;
  visualDetail: string;
  category: ServiceCategory;
}

export interface SpecialtyDirectoryGroup {
  id: ServiceCategoryGroup;
  label: string;
  items: SpecialtyDirectoryItem[];
}

export interface SpecialtyDirectory {
  overview: {
    href: "/clinics";
    label: "Overview";
    current: boolean;
  };
  groups: SpecialtyDirectoryGroup[];
  items: SpecialtyDirectoryItem[];
  /** Wide columns only when every approved group is visible and the menu is full enough to fill them. */
  layout: "stack" | "columns";
}

type CatalogueSource = readonly {
  id: ServiceCategory;
  publiclyMarketed: boolean;
  group: ServiceCategoryDefinition["group"];
  marketingPath: ServiceCategoryDefinition["marketingPath"];
}[];

export function specialtyMarketingProfile(
  category: ServiceCategory
): SpecialtyMarketingProfile {
  const source = SERVICE_CATEGORY_CATALOGUE.find(
    (item) => item.id === category
  );
  if (!source) {
    throw new Error(`Missing service category ${category}.`);
  }
  const profile = SPECIALTY_MARKETING_PROFILES[category];
  return {
    category,
    path: source.marketingPath,
    group: source.group,
    ...profile,
  };
}

export function specialtyDirectory(
  currentPath: string,
  view: SpecialtyReleaseView = "public",
  catalogue: CatalogueSource = SERVICE_CATEGORY_CATALOGUE
): SpecialtyDirectory {
  const items: SpecialtyDirectoryItem[] = [];
  for (const source of catalogue) {
    const visible = view === "platform" ? true : source.publiclyMarketed;
    if (!visible) {
      continue;
    }
    const profile = specialtyMarketingProfile(source.id);
    items.push({
      href: profile.path,
      label: profile.navLabel,
      current: currentPath === profile.path,
      themeId: profile.themeId,
      cardTitle: profile.cardTitle,
      cardCopy: profile.cardCopy,
      hubCta: profile.hubCta,
      visualLabel: profile.visualLabel,
      visualDetail: profile.visualDetail,
      category: profile.category,
    });
  }

  const groups = SERVICE_CATEGORY_GROUPS.flatMap((group) => {
    const groupItems = items.filter(
      (item) => specialtyMarketingProfile(item.category).group === group
    );
    if (groupItems.length === 0) {
      return [];
    }
    return [
      {
        id: group,
        label: serviceCategoryGroupLabel(group),
        items: groupItems,
      },
    ];
  });

  const layout =
    groups.length === SERVICE_CATEGORY_GROUPS.length && items.length >= 6
      ? "columns"
      : "stack";

  return {
    overview: {
      href: "/clinics",
      label: "Overview",
      current: currentPath === "/clinics",
    },
    groups,
    items,
    layout,
  };
}
