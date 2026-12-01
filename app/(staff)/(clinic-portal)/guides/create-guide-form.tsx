"use client";

import Link from "next/link";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  createCustomGuideAction,
  createGuideFromTemplateAction,
  type GuideActionState,
} from "@/app/(staff)/(clinic-portal)/guides/actions";
import { PRODUCT_NAME } from "@/lib/branding/product-name";
import type { CanonicalGuideTemplateOption } from "@/lib/clinic-portal/list-canonical-templates";
import type { GuideAllowanceSummary } from "@/lib/entitlements/guide-usage";
import { suggestGuideSlug } from "@/lib/clinics/slug-suggestion";
import {
  SERVICE_CATEGORY_LABELS,
  serviceCategoryLabel,
  type ServiceCategory,
} from "@/lib/aftercare/service-category";
import {
  emptyLibraryNotice,
  practitionerAuthoredLibraryDetail,
} from "@/lib/marketing/specialty-template-availability";

const initialState: GuideActionState = {};

export function CreateGuideForm({
  templates,
  isDemoTenant,
  templatesNeedServiceCategories,
  serviceCategories,
  allowance,
  contactHref,
}: {
  templates: CanonicalGuideTemplateOption[];
  isDemoTenant: boolean;
  templatesNeedServiceCategories: boolean;
  serviceCategories: ServiceCategory[];
  allowance: GuideAllowanceSummary;
  contactHref: string;
}) {
  const [templateState, templateAction, templatePending] = useActionState(
    createGuideFromTemplateAction,
    initialState
  );
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(
    null
  );
  const pendingTemplateIdRef = useRef<string | null>(null);
  const submittedStateRef = useRef<GuideActionState | null>(null);
  const [customState, customAction, customPending] = useActionState(
    createCustomGuideAction,
    initialState
  );
  const [title, setTitle] = useState("");
  const [publicSlug, setPublicSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<ServiceCategory | "ALL">(
    "ALL"
  );
  const showCategoryFilter = serviceCategories.length > 1;
  const visibleTemplates =
    categoryFilter === "ALL"
      ? templates
      : templates.filter(
          (template) => template.serviceCategory === categoryFilter
        );
  const categoriesAvailable = serviceCategories.length > 0;
  const customLocked =
    customPending ||
    allowance.customGuides.atLimit ||
    allowance.combinedGuides.atLimit ||
    !categoriesAvailable;

  useEffect(() => {
    if (pendingTemplateId === null || templatePending) {
      return;
    }
    // A redirect leaves the previous result in place and keeps this row
    // pending until navigation. Any returned result, including a failure,
    // restores the idle labels.
    if (templateState === submittedStateRef.current) {
      return;
    }
    pendingTemplateIdRef.current = null;
    submittedStateRef.current = null;
    setPendingTemplateId(null);
  }, [pendingTemplateId, templatePending, templateState]);

  function startTemplateCreate(event: FormEvent<HTMLFormElement>) {
    if (pendingTemplateIdRef.current) {
      event.preventDefault();
      return;
    }
    const templateId = new FormData(event.currentTarget).get("templateId");
    if (typeof templateId !== "string" || templateId.length === 0) {
      event.preventDefault();
      return;
    }
    pendingTemplateIdRef.current = templateId;
    submittedStateRef.current = templateState;
    setPendingTemplateId(templateId);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-xl border border-staff-line bg-staff-panel p-5 shadow-sm">
        <h2 className="text-base font-semibold tracking-tight">
          Start from a template
        </h2>
        <p className="mt-2 text-sm leading-6 text-staff-muted">
          {isDemoTenant
            ? `Use a ${PRODUCT_NAME} sample template, then adapt it for this demo. Editing it creates your clinic’s own copy and uses one editable-template allowance.`
            : allowance.governed
              ? `Enable a ${PRODUCT_NAME} template as supplied. Using it unchanged does not use a custom-guide or editable-template place. Editing it later creates your clinic’s own copy and uses one editable-template allowance.`
              : `Enable a published ${PRODUCT_NAME} template for this practice.`}
        </p>
        {templatesNeedServiceCategories ? (
          <p className="mt-4 text-sm leading-6 text-staff-muted">
            Assign a service to at least one site before River templates can be
            matched. Custom guides can still be created.
          </p>
        ) : templates.length === 0 ? (
          <p className="mt-4 text-sm text-staff-muted">
            {isDemoTenant
              ? "No sample template is available for this demo. Create a custom guide. This demo writes that content."
              : (practitionerAuthoredLibraryDetail(serviceCategories) ??
                "No published template is available for this practice. Create a custom guide. Your practice writes that content.")}
          </p>
        ) : (
          <>
            {showCategoryFilter ? (
              <div className="mt-4 flex flex-col gap-2">
                <label
                  className="text-sm font-medium"
                  htmlFor="templateCategory"
                >
                  Service
                </label>
                <select
                  id="templateCategory"
                  value={categoryFilter}
                  onChange={(event) =>
                    setCategoryFilter(
                      event.target.value as ServiceCategory | "ALL"
                    )
                  }
                  className="staffSelect"
                >
                  <option value="ALL">All services</option>
                  {serviceCategories.map((category) => (
                    <option key={category} value={category}>
                      {SERVICE_CATEGORY_LABELS[category]}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            {categoryFilter === "ALL" && showCategoryFilter ? (
              serviceCategories.map((category) => {
                const group = visibleTemplates.filter(
                  (template) => template.serviceCategory === category
                );
                if (group.length === 0) {
                  const notice = emptyLibraryNotice(category);
                  if (!notice) {
                    return null;
                  }
                  return (
                    <div key={category} className="mt-4">
                      <h3 className="text-sm font-semibold">
                        {SERVICE_CATEGORY_LABELS[category]}
                      </h3>
                      <p
                        className="mt-1 text-sm text-staff-muted"
                        data-empty-category={category}
                      >
                        {notice}
                      </p>
                    </div>
                  );
                }
                return (
                  <div key={category} className="mt-4">
                    <h3 className="text-sm font-semibold">
                      {SERVICE_CATEGORY_LABELS[category]}
                    </h3>
                    <TemplateList
                      templates={group}
                      action={templateAction}
                      pendingTemplateId={pendingTemplateId}
                      onSubmit={startTemplateCreate}
                      error={templateState.error}
                    />
                  </div>
                );
              })
            ) : (
              <TemplateList
                templates={visibleTemplates}
                action={templateAction}
                pendingTemplateId={pendingTemplateId}
                onSubmit={startTemplateCreate}
                error={templateState.error}
                emptyMessage={
                  categoryFilter === "ALL"
                    ? undefined
                    : (emptyLibraryNotice(categoryFilter) ?? undefined)
                }
              />
            )}
          </>
        )}
      </section>

      <section
        id="custom-guide"
        className="rounded-xl border border-staff-line bg-staff-panel p-5 shadow-sm"
      >
        <h2 className="text-base font-semibold tracking-tight">
          Create a custom guide
        </h2>
        <p className="mt-2 text-sm leading-6 text-staff-muted">
          Start from a blank guide for a treatment unique to this clinic.
        </p>
        {allowance.customGuides.usageLabel ? (
          <p className="mt-3 text-sm font-medium text-staff-ink">
            {allowance.customGuides.usageLabel}
          </p>
        ) : null}
        {allowance.adaptedTemplates.usageLabel ? (
          <p className="mt-1 text-sm font-medium text-staff-ink">
            {allowance.adaptedTemplates.usageLabel}
          </p>
        ) : null}
        {allowance.combinedGuides.usageLabel ? (
          <p className="mt-1 text-sm font-medium text-staff-ink">
            {allowance.combinedGuides.usageLabel}
          </p>
        ) : null}
        {allowance.customGuides.atLimit || allowance.combinedGuides.atLimit ? (
          <div className="mt-3 text-sm leading-6 text-staff-muted">
            <p>
              {allowance.customGuides.atLimit
                ? allowance.customGuides.limitMessage
                : allowance.combinedGuides.limitMessage}{" "}
              Existing custom guides can still be edited.
            </p>
            <a
              href={contactHref}
              className="staffBtn staffBtnSecondary mt-3 inline-flex h-11 items-center"
            >
              Contact River Aftercare
            </a>
          </div>
        ) : null}
        <form action={customAction} className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium" htmlFor="title">
              Guide title
            </label>
            <input
              id="title"
              name="title"
              required
              value={title}
              onChange={(event) => {
                const next = event.target.value;
                setTitle(next);
                if (!slugEdited) {
                  setPublicSlug(suggestGuideSlug(next));
                }
              }}
              disabled={customLocked}
              className="h-11 rounded-md border border-staff-line bg-staff-panel px-3 text-sm"
            />
            {customState.fieldErrors?.title ? (
              <p className="text-sm text-red-600">
                {customState.fieldErrors.title}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium" htmlFor="publicSlug">
              Public slug
            </label>
            <input
              id="publicSlug"
              name="publicSlug"
              required
              value={publicSlug}
              onChange={(event) => {
                setSlugEdited(true);
                setPublicSlug(event.target.value);
              }}
              disabled={customLocked}
              placeholder="aftercare"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              aria-describedby="publicSlug-hint"
              className="h-11 rounded-md border border-staff-line bg-staff-panel px-3 text-sm"
            />
            <p id="publicSlug-hint" className="text-sm text-staff-muted">
              This becomes part of the patient guide URL.
            </p>
            {customState.fieldErrors?.publicSlug ? (
              <p className="text-sm text-red-600">
                {customState.fieldErrors.publicSlug}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium" htmlFor="serviceCategory">
              Service
            </label>
            {categoriesAvailable ? (
              <select
                id="serviceCategory"
                name="serviceCategory"
                required
                defaultValue=""
                disabled={customLocked}
                className="staffSelect"
              >
                <option value="" disabled>
                  Choose a service
                </option>
                {serviceCategories.map((category) => (
                  <option key={category} value={category}>
                    {SERVICE_CATEGORY_LABELS[category]}
                  </option>
                ))}
              </select>
            ) : (
              <p
                id="serviceCategory"
                className="text-sm leading-6 text-staff-muted"
              >
                Configure a site service before creating a custom guide. Site
                services are set on each clinic site.
              </p>
            )}
            {customState.fieldErrors?.serviceCategory ? (
              <p className="text-sm text-red-600">
                {customState.fieldErrors.serviceCategory}
              </p>
            ) : null}
          </div>
          {customState.error ? (
            <p className="text-sm text-red-600" role="alert">
              {customState.error}
            </p>
          ) : null}
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Link
              href="/guides"
              className="staffBtn staffBtnSecondary h-11 w-full sm:w-auto"
            >
              Cancel
            </Link>
            {allowance.customGuides.atLimit ||
            allowance.combinedGuides.atLimit ? null : (
              <button
                type="submit"
                disabled={customPending || !categoriesAvailable}
                className="staffBtn staffBtnPrimary h-11 w-full sm:w-auto"
              >
                {customPending ? "Creating…" : "Create custom guide"}
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}

function TemplateList({
  templates,
  action,
  pendingTemplateId,
  onSubmit,
  error,
  emptyMessage,
}: {
  templates: CanonicalGuideTemplateOption[];
  action: (payload: FormData) => void;
  pendingTemplateId: string | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  error?: string;
  emptyMessage?: string;
}) {
  if (templates.length === 0) {
    return (
      <p className="mt-4 text-sm text-staff-muted">
        {emptyMessage ?? "No templates in this service."}
      </p>
    );
  }

  return (
    <ul className="mt-4 flex flex-col gap-3">
      {templates.map((template) => (
        <li
          key={template.id}
          className="rounded-lg border border-staff-line px-4 py-3"
        >
          <p className="font-medium text-staff-ink">{template.title}</p>
          <p className="mt-1 text-sm text-staff-muted">
            {serviceCategoryLabel(template.serviceCategory)}
            {" · "}
            {template.alreadyEnabled
              ? "Already in your guides"
              : template.availability === "sample"
                ? "Sample template"
                : "Published template"}
          </p>
          {template.alreadyEnabled ? null : (
            <form action={action} className="mt-3" onSubmit={onSubmit}>
              <input type="hidden" name="templateId" value={template.id} />
              {error ? (
                <p className="mb-2 text-sm text-red-600" role="alert">
                  {error}
                </p>
              ) : null}
              <TemplateCreateButton
                templateId={template.id}
                pendingTemplateId={pendingTemplateId}
              />
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}

function TemplateCreateButton({
  templateId,
  pendingTemplateId,
}: {
  templateId: string;
  pendingTemplateId: string | null;
}) {
  const isPending = pendingTemplateId === templateId;
  return (
    <button
      type="submit"
      disabled={pendingTemplateId !== null}
      aria-busy={isPending || undefined}
      className="staffBtn staffBtnPrimary staffPendingSubmit"
    >
      {isPending ? (
        <span className="staffBtnSpinner" aria-hidden="true" />
      ) : null}
      {isPending ? "Creating…" : "Create from template"}
    </button>
  );
}
