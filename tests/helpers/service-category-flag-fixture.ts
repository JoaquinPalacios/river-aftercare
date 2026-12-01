import {
  SERVICE_CATEGORY_CATALOGUE,
  type ServiceCategory,
} from "@/lib/aftercare/service-category";

type CatalogueFlags = {
  commerciallySelectable: boolean;
  publiclyMarketed: boolean;
};

/**
 * Temporarily changes one catalogue entry's release flags.
 *
 * The committed catalogue stays the production configuration. Tests that need
 * a commercially or publicly disabled specialty use this instead of leaving a
 * specialty off in the source. Restore happens even when the callback throws.
 */
export function applyServiceCategoryFlags(
  id: ServiceCategory,
  flags: Partial<CatalogueFlags>
): () => void {
  const item = SERVICE_CATEGORY_CATALOGUE.find((entry) => entry.id === id);
  if (!item) {
    throw new Error(`Missing service category ${id}.`);
  }
  const mutable = item as unknown as CatalogueFlags;
  const previous: CatalogueFlags = {
    commerciallySelectable: mutable.commerciallySelectable,
    publiclyMarketed: mutable.publiclyMarketed,
  };
  Object.assign(mutable, flags);
  return () => {
    Object.assign(mutable, previous);
  };
}

export function withServiceCategoryFlags<T>(
  id: ServiceCategory,
  flags: Partial<CatalogueFlags>,
  run: () => T
): T {
  const item = SERVICE_CATEGORY_CATALOGUE.find((entry) => entry.id === id);
  if (!item) {
    throw new Error(`Missing service category ${id}.`);
  }
  const mutable = item as unknown as CatalogueFlags;
  const previous: CatalogueFlags = {
    commerciallySelectable: mutable.commerciallySelectable,
    publiclyMarketed: mutable.publiclyMarketed,
  };
  Object.assign(mutable, flags);
  try {
    return run();
  } finally {
    Object.assign(mutable, previous);
  }
}

export async function withServiceCategoryFlagsAsync<T>(
  id: ServiceCategory,
  flags: Partial<CatalogueFlags>,
  run: () => Promise<T>
): Promise<T> {
  const item = SERVICE_CATEGORY_CATALOGUE.find((entry) => entry.id === id);
  if (!item) {
    throw new Error(`Missing service category ${id}.`);
  }
  const mutable = item as unknown as CatalogueFlags;
  const previous: CatalogueFlags = {
    commerciallySelectable: mutable.commerciallySelectable,
    publiclyMarketed: mutable.publiclyMarketed,
  };
  Object.assign(mutable, flags);
  try {
    return await run();
  } finally {
    Object.assign(mutable, previous);
  }
}
