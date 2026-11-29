"use client";

import {
  COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES,
  SERVICE_CATEGORY_LABELS,
  type ServiceCategory,
} from "@/lib/aftercare/service-category";

export function ServiceCategoryFields({
  selected,
  retained = [],
  disabled = false,
  legend = "Services",
  description = "Choose every service this site provides. A site can offer more than one. Leave this blank until the site is classified.",
  error,
  onToggle,
}: {
  selected: readonly ServiceCategory[];
  retained?: readonly ServiceCategory[];
  disabled?: boolean;
  legend?: string;
  description?: string;
  error?: string;
  onToggle?: (category: ServiceCategory, checked: boolean) => void;
}) {
  return (
    <fieldset
      className="grid gap-2"
      disabled={disabled}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? "service-categories-error" : undefined}
    >
      <legend className="text-sm font-medium">{legend}</legend>
      <p className="text-sm text-staff-muted">{description}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {retained.map((category) => (
          <label
            key={category}
            className="flex min-h-11 items-center gap-2 text-sm text-staff-muted"
          >
            <input
              type="checkbox"
              checked
              disabled
              readOnly
              onChange={() => undefined}
              className="size-4"
              aria-label={`${SERVICE_CATEGORY_LABELS[category]} stays on this site`}
            />
            {SERVICE_CATEGORY_LABELS[category]}
            <span>Retained</span>
          </label>
        ))}
        {COMMERCIALLY_SELECTABLE_SERVICE_CATEGORIES.map((category) => (
          <label
            key={category}
            className="flex min-h-11 items-center gap-2 text-sm"
          >
            <input
              type="checkbox"
              name="serviceCategories"
              value={category}
              checked={onToggle ? selected.includes(category) : undefined}
              defaultChecked={
                onToggle ? undefined : selected.includes(category)
              }
              onChange={
                onToggle
                  ? (event) => onToggle(category, event.target.checked)
                  : undefined
              }
              className="size-4"
            />
            {SERVICE_CATEGORY_LABELS[category]}
          </label>
        ))}
      </div>
      {error ? (
        <p
          id="service-categories-error"
          className="staffFieldError"
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
