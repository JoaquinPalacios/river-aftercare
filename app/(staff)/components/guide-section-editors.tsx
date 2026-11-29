"use client";

import type { ReactNode } from "react";

import { AutosizeTextarea } from "@/app/(staff)/components/autosize-textarea";
import { HomeCareInstructionAccordions } from "@/app/(staff)/components/home-care-instruction-accordions";
import type {
  EditorHomeCareInstruction,
  EditorSection,
} from "@/app/(staff)/(clinic-portal)/guides/timeline-accordion";

export function newGuideContentKey(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function blankHomeCareInstruction(
  title = ""
): EditorHomeCareInstruction {
  return {
    key: newGuideContentKey("item"),
    title,
    body: "",
    frequencyCount: "",
    frequencyPeriod: "",
    timingLabel: "",
    durationValue: "",
    durationUnit: "",
  };
}

export function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
    </div>
  );
}

export function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) {
    return null;
  }
  return (
    <p id={id} className="text-sm text-red-600">
      {message}
    </p>
  );
}

export function EditorSectionHeading({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-staff-line bg-staff-panel p-5">
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export function HomeCarePlanEditor({
  sections,
  disabled,
  blankPlanTitle = "Home care plan",
  blankInstructionTitle = "",
  onChange,
}: {
  sections: EditorSection[];
  disabled: boolean;
  blankPlanTitle?: string;
  blankInstructionTitle?: string;
  onChange: (sections: EditorSection[]) => void;
}) {
  function updateSection(index: number, patch: Partial<EditorSection>) {
    onChange(
      sections.map((section, current) =>
        current === index ? { ...section, ...patch } : section
      )
    );
  }

  function updateInstructions(
    index: number,
    instructions: EditorHomeCareInstruction[]
  ) {
    updateSection(index, { homeCareInstructions: instructions });
  }

  return (
    <div className="flex flex-col gap-4">
      {sections.map((section, index) => (
        <article
          key={section.key}
          className="flex flex-col gap-3 rounded-lg border border-staff-line p-4"
          data-section-key={section.key}
        >
          <Field label="Plan title" htmlFor={`${section.key}-title`}>
            <input
              id={`${section.key}-title`}
              value={section.title}
              onChange={(event) =>
                updateSection(index, { title: event.target.value })
              }
              disabled={disabled}
              className="staffField"
            />
          </Field>
          <Field label="Optional introduction" htmlFor={`${section.key}-body`}>
            <AutosizeTextarea
              id={`${section.key}-body`}
              value={section.body}
              onChange={(event) =>
                updateSection(index, { body: event.target.value })
              }
              disabled={disabled}
            />
          </Field>
          <HomeCareInstructionAccordions
            instructions={section.homeCareInstructions}
            disabled={disabled}
            blankTitle={blankInstructionTitle}
            onChange={(instructions) => updateInstructions(index, instructions)}
          />
          {disabled ? null : (
            <button
              type="button"
              className="staffBtn staffBtnSecondary self-start"
              onClick={() =>
                onChange(sections.filter((_, current) => current !== index))
              }
            >
              Remove plan
            </button>
          )}
        </article>
      ))}
      {disabled ? null : (
        <button
          type="button"
          className="staffBtn staffBtnSecondary self-start"
          onClick={() =>
            onChange([
              ...sections,
              {
                key: newGuideContentKey("plan"),
                kind: "HOME_CARE_PLAN",
                title: blankPlanTitle,
                body: "",
                periodLabel: "",
                startDay: "",
                endDay: "",
                homeCareInstructions: [
                  blankHomeCareInstruction(blankInstructionTitle),
                ],
              },
            ])
          }
        >
          Add home-care plan
        </button>
      )}
    </div>
  );
}
