/**
 * Authoritative practice-type catalogue.
 *
 * PostgreSQL stores `ServiceCategory` in append-only enum order. This module
 * is the display order, the labels, the marketing route names, and the
 * release gates. Marketing groups are not persisted.
 *
 * `commerciallySelectable` controls whether a specialty can be newly selected
 * in public registration, operator clinic creation, and staff site
 * classification. It does not remove a specialty already stored on a site,
 * and it does not change published guides. `publiclyMarketed` controls a
 * public route, navigation entry, and sitemap path. It is independent of
 * stored clinic configuration. Neither flag is implied by platform support,
 * and neither one publishes clinical templates.
 */

export const SERVICE_CATEGORY_GROUPS = [
  "DENTAL_AND_ORAL_HEALTH",
  "ALLIED_HEALTH",
  "MEDICAL_AND_AESTHETIC",
] as const;

export type ServiceCategoryGroup = (typeof SERVICE_CATEGORY_GROUPS)[number];

export const SERVICE_CATEGORY_GROUP_LABELS: Record<
  ServiceCategoryGroup,
  string
> = {
  DENTAL_AND_ORAL_HEALTH: "Dental & oral health",
  ALLIED_HEALTH: "Allied health",
  MEDICAL_AND_AESTHETIC: "Medical & aesthetic",
};

export const SERVICE_CATEGORY_CATALOGUE = [
  {
    id: "DENTAL",
    label: "Dental",
    marketingPath: "/dental",
    group: "DENTAL_AND_ORAL_HEALTH",
    commerciallySelectable: true,
    publiclyMarketed: true,
  },
  {
    id: "ORAL_SURGERY",
    label: "Oral surgery",
    marketingPath: "/oral-surgery",
    group: "DENTAL_AND_ORAL_HEALTH",
    commerciallySelectable: true,
    publiclyMarketed: true,
  },
  {
    id: "PHYSIOTHERAPY",
    label: "Physiotherapy",
    marketingPath: "/physiotherapy",
    group: "ALLIED_HEALTH",
    commerciallySelectable: true,
    publiclyMarketed: true,
  },
  {
    id: "CHIROPRACTIC",
    label: "Chiropractic",
    marketingPath: "/chiropractic",
    group: "ALLIED_HEALTH",
    commerciallySelectable: true,
    publiclyMarketed: true,
  },
  {
    id: "PODIATRY",
    label: "Podiatry",
    marketingPath: "/podiatry",
    group: "ALLIED_HEALTH",
    commerciallySelectable: true,
    publiclyMarketed: true,
  },
  {
    id: "COSMETIC_AESTHETIC",
    label: "Cosmetic & Aesthetic",
    marketingPath: "/cosmetic-clinics",
    group: "MEDICAL_AND_AESTHETIC",
    commerciallySelectable: true,
    publiclyMarketed: true,
  },
  {
    id: "DERMATOLOGY",
    label: "Dermatology",
    marketingPath: "/dermatology",
    group: "MEDICAL_AND_AESTHETIC",
    commerciallySelectable: true,
    publiclyMarketed: true,
  },
  {
    id: "OPHTHALMOLOGY",
    label: "Ophthalmology",
    marketingPath: "/ophthalmology",
    group: "MEDICAL_AND_AESTHETIC",
    commerciallySelectable: true,
    publiclyMarketed: true,
  },
] as const;

export type ServiceCategoryDefinition =
  (typeof SERVICE_CATEGORY_CATALOGUE)[number];

export const SERVICE_CATEGORIES = [
  "DENTAL",
  "ORAL_SURGERY",
  "PHYSIOTHERAPY",
  "CHIROPRACTIC",
  "PODIATRY",
  "COSMETIC_AESTHETIC",
  "DERMATOLOGY",
  "OPHTHALMOLOGY",
] as const;

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

/**
 * Values appended by migration `20261129120000_add_practice_specialty_categories`.
 * A Prisma client generated before that migration cannot read a row that stores one.
 */
export const APPENDED_SERVICE_CATEGORIES = [
  "ORAL_SURGERY",
  "PODIATRY",
  "DERMATOLOGY",
  "OPHTHALMOLOGY",
] as const satisfies readonly ServiceCategory[];

type CatalogueId = ServiceCategoryDefinition["id"];
type MissingCatalogueId = Exclude<ServiceCategory, CatalogueId>;
type ExtraCatalogueId = Exclude<CatalogueId, ServiceCategory>;
type CatalogueIsExhaustive = [MissingCatalogueId] extends [never]
  ? [ExtraCatalogueId] extends [never]
    ? true
    : never
  : never;

const catalogueIsExhaustive: CatalogueIsExhaustive = true;
void catalogueIsExhaustive;

type SelectableId = Extract<
  ServiceCategoryDefinition,
  { commerciallySelectable: true }
>["id"];

type MarketedId = Extract<
  ServiceCategoryDefinition,
  { publiclyMarketed: true }
>["id"];

function gatedIds<Id extends ServiceCategory>(
  ids: readonly Id[]
): readonly [Id, ...Id[]] {
  const [first, ...rest] = ids;
  if (!first) {
    throw new Error("Service category catalogue has an empty release gate.");
  }
  return [first, ...rest];
}

/** Practice types a clinic can choose during onboarding and site setup. */
export const COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES = gatedIds(
  SERVICE_CATEGORY_CATALOGUE.flatMap((item) =>
    item.commerciallySelectable ? [item.id] : []
  )
);

/** Practice types with a public, indexable marketing route. */
export const PUBLICLY_MARKETED_SERVICE_CATEGORIES = gatedIds(
  SERVICE_CATEGORY_CATALOGUE.flatMap((item) =>
    item.publiclyMarketed ? [item.id] : []
  )
);

type _SelectableMatches = [SelectableId] extends [
  (typeof COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES)[number],
]
  ? [(typeof COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES)[number]] extends [
      SelectableId,
    ]
    ? true
    : never
  : never;

type _MarketedMatches = [MarketedId] extends [
  (typeof PUBLICLY_MARKETED_SERVICE_CATEGORIES)[number],
]
  ? [(typeof PUBLICLY_MARKETED_SERVICE_CATEGORIES)[number]] extends [MarketedId]
    ? true
    : never
  : never;

const selectableMatches: _SelectableMatches = true;
const marketedMatches: _MarketedMatches = true;
void selectableMatches;
void marketedMatches;

export const SERVICE_CATEGORY_LABELS: Record<ServiceCategory, string> =
  Object.fromEntries(
    SERVICE_CATEGORY_CATALOGUE.map((item) => [item.id, item.label])
  ) as Record<ServiceCategory, string>;

const catalogueById = new Map<ServiceCategory, ServiceCategoryDefinition>(
  SERVICE_CATEGORY_CATALOGUE.map((item) => [item.id, item])
);

if (
  SERVICE_CATEGORY_CATALOGUE.length !== SERVICE_CATEGORIES.length ||
  SERVICE_CATEGORY_CATALOGUE.some(
    (item, index) => item.id !== SERVICE_CATEGORIES[index]
  )
) {
  throw new Error(
    "SERVICE_CATEGORY_CATALOGUE must follow SERVICE_CATEGORIES in order."
  );
}

export function isServiceCategory(value: string): value is ServiceCategory {
  return (SERVICE_CATEGORIES as readonly string[]).includes(value);
}

export function isCommerciallySelectableServiceCategory(
  value: string
): value is (typeof COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES)[number] {
  return SERVICE_CATEGORY_CATALOGUE.some(
    (item) => item.id === value && item.commerciallySelectable
  );
}

export function isPubliclyMarketedServiceCategory(
  value: string
): value is (typeof PUBLICLY_MARKETED_SERVICE_CATEGORIES)[number] {
  return SERVICE_CATEGORY_CATALOGUE.some(
    (item) => item.id === value && item.publiclyMarketed
  );
}

export function serviceCategoryDefinition(
  category: ServiceCategory
): ServiceCategoryDefinition {
  const definition = catalogueById.get(category);
  if (!definition) {
    throw new Error(`Missing service category definition for ${category}.`);
  }
  return definition;
}

export function serviceCategoryLabel(
  category: ServiceCategory | null | undefined
): string | null {
  if (!category) {
    return null;
  }
  return SERVICE_CATEGORY_LABELS[category];
}

export function serviceCategoryGroupLabel(group: ServiceCategoryGroup): string {
  return SERVICE_CATEGORY_GROUP_LABELS[group];
}

export function uniqueServiceCategories(
  categories: readonly ServiceCategory[]
): ServiceCategory[] {
  return SERVICE_CATEGORIES.filter((category) => categories.includes(category));
}

/**
 * Site-category edit. `requested` may only name commercially selectable
 * specialties. Specialties already stored and no longer selectable stay.
 * Their retention comes from `persisted`, not from `requested`.
 */
export function mergeSiteServiceCategoryEdit(
  requested: readonly ServiceCategory[],
  persisted: readonly ServiceCategory[]
): { ok: true; categories: ServiceCategory[] } | { ok: false } {
  const requestedCategories = uniqueServiceCategories(requested);
  if (
    requestedCategories.some(
      (category) => !isCommerciallySelectableServiceCategory(category)
    )
  ) {
    return { ok: false };
  }
  const retained = uniqueServiceCategories(persisted).filter(
    (category) => !isCommerciallySelectableServiceCategory(category)
  );
  return {
    ok: true,
    categories: uniqueServiceCategories([...requestedCategories, ...retained]),
  };
}
