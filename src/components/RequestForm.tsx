"use client";

import type React from "react";
import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import type { UiLabels } from "@/lib/i18n/labels";
import type {
  LanguageCode,
  OutreachTone,
  WorkArrangement,
} from "@/lib/schemas/agent";

interface RequestFormProps {
  prompt: string;
  onPromptChange: (prompt: string) => void;
  tone: OutreachTone;
  onToneChange: (tone: OutreachTone) => void;
  workArrangement: WorkArrangement;
  onWorkArrangementChange: (value: WorkArrangement) => void;
  experienceLevel: "any" | "internship" | "entry_level";
  onExperienceLevelChange: (value: "any" | "internship" | "entry_level") => void;
  labels: UiLabels["requestForm"];
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
  onApplyPreset: (presetPrompt: string, presetLanguage?: LanguageCode) => void;
  onSubmitRequest: () => void;
  isSubmitting: boolean;
}

interface PresetChip {
  id: string;
  labelKey: keyof UiLabels["requestForm"]["presets"];
  prompt: string;
  language?: LanguageCode;
}

const PRESET_CHIPS: ReadonlyArray<PresetChip> = [
  {
    id: "python-bengaluru",
    labelKey: "pythonBengaluru",
    prompt:
      "Find 4 Python backend internships in Bengaluru, verify their GitHub tech stack, score my fit, and draft outreach emails.",
  },
  {
    id: "react-chennai-ta",
    labelKey: "reactChennaiTa",
    prompt:
      "சென்னையில் உள்ள Frontend React internship 4 தேடி, GitHub stack சரிபார்த்து, outreach email draft உருவாக்கு.",
    language: "ta",
  },
  {
    id: "aerospace-mars",
    labelKey: "aerospaceMars",
    prompt:
      "Find 3 aerospace propulsion internships on Mars Colony 9 and prepare outreach emails.",
  },
];

export function RequestForm({
  prompt,
  onPromptChange,
  tone,
  onToneChange,
  workArrangement,
  onWorkArrangementChange,
  experienceLevel,
  onExperienceLevelChange,
  labels,
  textareaRef,
  onApplyPreset,
  onSubmitRequest,
  isSubmitting,
}: RequestFormProps) {
  const [validationError, setValidationError] = useState<string | null>(null);

  const toneOptions: ReadonlyArray<{ value: OutreachTone; label: string }> = [
    { value: "concise", label: labels.tones.concise },
    { value: "warm", label: labels.tones.warm },
    { value: "direct", label: labels.tones.direct },
  ];

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = prompt.trim();

    if (trimmed.length < 5) {
      setValidationError(labels.minPromptError);
      return;
    }

    if (trimmed.length > 1000) {
      setValidationError(labels.maxPromptError);
      return;
    }

    setValidationError(null);
    onSubmitRequest();
  };

  return (
    <section
      aria-labelledby="start-task-heading"
      className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 sm:p-6"
    >
      <div>
        <h2
          id="start-task-heading"
          className="text-base font-semibold text-slate-900 tracking-tight"
        >
          {labels.title}
        </h2>
        <p className="text-sm text-slate-600 mt-1">{labels.helper}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        aria-labelledby="start-task-heading"
        className="mt-4 space-y-4"
        noValidate
      >
        <div>
          <label
            htmlFor="agent-prompt"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            {labels.inputLabel}
          </label>
          <textarea
            ref={textareaRef}
            id="agent-prompt"
            name="prompt"
            rows={4}
            required
            minLength={5}
            maxLength={1000}
            value={prompt}
            onChange={(event) => {
              onPromptChange(event.target.value);
              if (validationError) {
                setValidationError(null);
              }
            }}
            aria-invalid={validationError ? "true" : undefined}
            aria-describedby={validationError ? "prompt-error" : "prompt-hint"}
            placeholder={labels.placeholder}
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-2 focus:outline-transparent focus:ring-2 resize-y min-h-[104px] ${
              validationError
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20"
            }`}
          />
          <p id="prompt-hint" className="sr-only">
            Enter between 5 and 1000 characters describing the internships or roles you want to scout.
          </p>
          {validationError ? (
            <p
              id="prompt-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-rose-600"
            >
              {validationError}
            </p>
          ) : null}
        </div>

        {/* Preset chips */}
        <div>
          <p className="text-xs font-medium text-slate-600 mb-2">
            {labels.presetsLabel}
          </p>
          <div className="flex flex-wrap gap-2">
            {PRESET_CHIPS.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => {
                  setValidationError(null);
                  onApplyPreset(chip.prompt, chip.language);
                }}
                className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                {labels.presets[chip.labelKey]}
              </button>
            ))}
          </div>
        </div>

        {/* Work Arrangement & Experience Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="work-arrangement-select"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Work Mode
            </label>
            <select
              id="work-arrangement-select"
              value={workArrangement}
              onChange={(event) =>
                onWorkArrangementChange(event.target.value as WorkArrangement)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="any">Any Arrangement</option>
              <option value="remote">Remote Only</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">Onsite / In-Office</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="experience-level-select"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Experience Level
            </label>
            <select
              id="experience-level-select"
              value={experienceLevel}
              onChange={(event) =>
                onExperienceLevelChange(
                  event.target.value as "any" | "internship" | "entry_level"
                )
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="any">Any Level</option>
              <option value="internship">Internship / Student</option>
              <option value="entry_level">Entry-Level / Fresher</option>
            </select>
          </div>
        </div>

        {/* Outreach tone segmented pills */}
        <div>
          <span
            id="outreach-tone-label"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            {labels.toneLabel}
          </span>
          <div
            role="group"
            aria-labelledby="outreach-tone-label"
            className="grid grid-cols-3 rounded-lg bg-slate-100 p-1 border border-slate-200"
          >
            {toneOptions.map((option) => {
              const isSelected = tone === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onToneChange(option.value)}
                  className={`py-1.5 px-3 text-xs font-medium rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                    isSelected
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
              <span>{labels.runningButton}</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{labels.submitButton}</span>
            </>
          )}
        </button>
      </form>
    </section>
  );
}
