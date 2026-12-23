"use client";

import type React from "react";
import { useRef, useState } from "react";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Eye,
  FileUp,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { WatchlistRule } from "@/lib/storage/memory";
import type { UiLabels } from "@/lib/i18n/labels";
import type {
  LanguageCode,
  OutreachTone,
  WorkArrangement,
} from "@/lib/schemas/agent";
import {
  extractTextFromResumeFile,
  type ParsedResumeProfile,
} from "@/lib/skills/resumeParser";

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
  onLoadSampleProfile?: () => void;
  onOpenSampleResume?: () => void;
  onApplyParsedResume?: (
    parsed: ParsedResumeProfile,
    fileName: string,
    rawText?: string
  ) => number;
  watchlist?: WatchlistRule[];
  onSaveWatchlistRule?: (prompt: string) => void;
  onRunWatchlistRule?: (rule: WatchlistRule) => void;
  onDeleteWatchlistRule?: (ruleId: string) => void;
  profileSkillCount?: number;
  profileName?: string;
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
  onLoadSampleProfile,
  onOpenSampleResume,
  onApplyParsedResume,
  watchlist = [],
  onSaveWatchlistRule,
  onRunWatchlistRule,
  onDeleteWatchlistRule,
  profileSkillCount,
  profileName,
  onSubmitRequest,
  isSubmitting,
}: RequestFormProps) {
  const [validationError, setValidationError] = useState<string | null>(null);
  const [resumeStatus, setResumeStatus] = useState<{
    kind: "success" | "warning";
    text: string;
  } | null>(null);
  const [isParsingResume, setIsParsingResume] = useState<boolean>(false);
  const resumeInputRef = useRef<HTMLInputElement | null>(null);

  const handleResumeFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !onApplyParsedResume) {
      return;
    }
    setIsParsingResume(true);
    setResumeStatus(null);
    try {
      const { text, parsed, warning } = await extractTextFromResumeFile(file);
      const totalSkills = onApplyParsedResume(parsed, file.name, text);
      if (warning && parsed.skills.length === 0) {
        setResumeStatus({ kind: "warning", text: warning });
      } else if (parsed.skills.length === 0) {
        setResumeStatus({
          kind: "warning",
          text: `Read ${file.name}, but no known technical skills matched automatically.`,
        });
      } else {
        setResumeStatus({
          kind: "success",
          text: `Extracted ${parsed.skills.length} skills from ${file.name} (${totalSkills} in profile).`,
        });
      }
    } catch (err) {
      setResumeStatus({
        kind: "warning",
        text:
          err instanceof Error
            ? err.message
            : "Could not read that resume file.",
      });
    } finally {
      setIsParsingResume(false);
    }
  };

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
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="agent-prompt"
              className="block text-xs font-medium text-slate-700"
            >
              {labels.inputLabel}
            </label>
            <span
              className={`text-[11px] font-mono tabular-nums ${
                prompt.length >= 950
                  ? "text-rose-600 font-semibold"
                  : prompt.length >= 800
                    ? "text-amber-700"
                    : "text-slate-400"
              }`}
            >
              {prompt.length}/1000
            </span>
          </div>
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
          <p id="prompt-hint" className="mt-1 text-[11px] text-slate-500">
            Include a target role, preferred city or remote preference, and any stack keywords (5–1,000 chars).
          </p>
          {prompt.length >= 950 ? (
            <p className="mt-1 text-[11px] font-medium text-amber-700">
              Approaching the 1,000-character limit — keep your query focused on role, location, and skills.
            </p>
          ) : null}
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
            {onLoadSampleProfile ? (
              <button
                type="button"
                onClick={() => {
                  setValidationError(null);
                  onLoadSampleProfile();
                  onApplyPreset(
                    "Find 4 Python backend internships in Bengaluru, verify their GitHub tech stack, score my fit, and draft outreach emails.",
                    "en"
                  );
                  setResumeStatus({
                    kind: "success",
                    text: "Sample Profile loaded (Aarav Kumar · B.E. CSE demo data) — ready to scout.",
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition-colors"
              >
                <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Try Sample Profile (Demo)</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Auto-Scout Watchlist (Net-New Diff Tracker) */}
        {(onSaveWatchlistRule || watchlist.length > 0) ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                <Bell className="h-3.5 w-3.5 text-indigo-600 shrink-0" aria-hidden="true" />
                <span>Auto-Scout Watchlist</span>
              </span>
              {onSaveWatchlistRule && prompt.trim().length >= 5 ? (
                <button
                  type="button"
                  onClick={() => onSaveWatchlistRule(prompt.trim())}
                  className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  + Watch this search
                </button>
              ) : null}
            </div>
            {watchlist.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {watchlist.map((rule) => (
                  <div
                    key={rule.id}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white pl-2.5 pr-1 py-0.5 text-[11px]"
                  >
                    <button
                      type="button"
                      onClick={() => onRunWatchlistRule?.(rule)}
                      className="font-medium text-slate-700 hover:text-indigo-700 inline-flex items-center gap-1"
                    >
                      <span className="max-w-[140px] truncate">{rule.label}</span>
                      {rule.lastNewCount > 0 ? (
                        <span className="rounded-full bg-blue-100 text-blue-800 px-1.5 py-0 text-[10px] font-bold">
                          +{rule.lastNewCount} new
                        </span>
                      ) : null}
                    </button>
                    {onDeleteWatchlistRule ? (
                      <button
                        type="button"
                        aria-label={`Remove watchlist ${rule.label}`}
                        onClick={() => onDeleteWatchlistRule(rule.id)}
                        className="rounded-full p-0.5 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-slate-500">
                Save any search query to re-scout later and flag net-new roles automatically.
              </p>
            )}
          </div>
        ) : null}

        {/* Resume Upload & Instant Sample Persona */}
        {(onApplyParsedResume || onLoadSampleProfile || onOpenSampleResume) ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50/75 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700">
                Resume &amp; Skills Context
              </span>
              {typeof profileSkillCount === "number" ? (
                <span className="text-[11px] font-medium text-slate-500 truncate max-w-full">
                  {profileName ? `${profileName} • ` : ""}
                  {profileSkillCount} skills active
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onApplyParsedResume ? (
                <>
                  <input
                    ref={resumeInputRef}
                    type="file"
                    accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                    onChange={(e) => void handleResumeFileChange(e)}
                    className="sr-only"
                    aria-label="Upload Resume PDF or TXT"
                  />
                  <button
                    type="button"
                    disabled={isParsingResume}
                    onClick={() => resumeInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 transition-colors"
                  >
                    {isParsingResume ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
                    ) : (
                      <FileUp className="h-3.5 w-3.5 text-indigo-600 shrink-0" aria-hidden="true" />
                    )}
                    <span>Upload Resume (.pdf / .txt)</span>
                  </button>
                </>
              ) : null}

              {onLoadSampleProfile ? (
                <button
                  type="button"
                  onClick={() => {
                    onLoadSampleProfile();
                    setResumeStatus({
                      kind: "success",
                      text: "Loaded sample B.E. CSE resume (Aarav Kumar • 13 skills).",
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition-colors"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Use Sample Resume</span>
                </button>
              ) : null}

              {onOpenSampleResume ? (
                <button
                  type="button"
                  onClick={onOpenSampleResume}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                >
                  <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Preview Sample</span>
                </button>
              ) : null}
            </div>

            {resumeStatus ? (
              <p
                role="status"
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                  resumeStatus.kind === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                {resumeStatus.kind === "success" ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{resumeStatus.text}</span>
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Work Arrangement & Experience Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="work-arrangement-select"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              {labels.workModeLabel}
            </label>
            <select
              id="work-arrangement-select"
              value={workArrangement}
              onChange={(event) =>
                onWorkArrangementChange(event.target.value as WorkArrangement)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="any">{labels.workModes.any}</option>
              <option value="remote">{labels.workModes.remote}</option>
              <option value="hybrid">{labels.workModes.hybrid}</option>
              <option value="onsite">{labels.workModes.onsite}</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="experience-level-select"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              {labels.experienceLabel}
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
              <option value="any">{labels.experienceOptions.any}</option>
              <option value="internship">
                {labels.experienceOptions.internship}
              </option>
              <option value="entry_level">
                {labels.experienceOptions.entryLevel}
              </option>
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
