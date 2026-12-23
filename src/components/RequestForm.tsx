"use client";

import type React from "react";
import { useRef, useState } from "react";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  ChevronDown,
  Eye,
  FileUp,
  Loader2,
  SlidersHorizontal,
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
  const [showOptions, setShowOptions] = useState<boolean>(false);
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
          text: `Read ${file.name}, but no known technical skills matched.`,
        });
      } else {
        setResumeStatus({
          kind: "success",
          text: `Extracted ${parsed.skills.length} skills from ${file.name} (${totalSkills} active).`,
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

  const activeFilterSummary = [
    workArrangement !== "any" ? workArrangement : null,
    experienceLevel !== "any"
      ? experienceLevel === "entry_level"
        ? "entry level"
        : experienceLevel
      : null,
    tone !== "concise" ? `${tone} tone` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section
      aria-labelledby="start-task-heading"
      className="bg-[var(--rs-surface)] border border-[var(--rs-border)] rounded-xl p-5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="start-task-heading"
          className="text-sm font-semibold text-[var(--rs-ink)] tracking-tight"
        >
          {labels.title}
        </h2>
        <span
          className={`text-[11px] font-mono tabular-nums ${
            prompt.length >= 950
              ? "text-rose-600 font-semibold"
              : "text-[var(--rs-ink-subtle)]"
          }`}
        >
          {prompt.length}/1000
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-3 space-y-3.5"
        noValidate
      >
        <div>
          <label htmlFor="agent-prompt" className="sr-only">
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
            aria-describedby={validationError ? "prompt-error" : undefined}
            placeholder={labels.placeholder}
            className={`w-full rounded-lg border bg-[var(--rs-surface)] px-3 py-2.5 text-sm text-[var(--rs-ink)] placeholder:text-[var(--rs-ink-subtle)] transition-colors resize-y min-h-[96px] ${
              validationError
                ? "border-rose-400"
                : "border-[var(--rs-border-strong)]"
            }`}
          />
          {validationError ? (
            <p
              id="prompt-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-[var(--rs-error-ink)]"
            >
              {validationError}
            </p>
          ) : null}
        </div>

        {/* Clean 2-button quick start row */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setValidationError(null);
              onApplyPreset(
                "Find 4 Python backend internships in Bengaluru, verify their GitHub tech stack, score my fit, and draft outreach emails.",
                "en"
              );
            }}
            className="rounded-md border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] px-2.5 py-1 text-xs font-medium text-[var(--rs-ink-muted)] hover:text-[var(--rs-ink)] hover:border-[var(--rs-border-strong)] transition-colors"
          >
            {labels.presets.pythonBengaluru}
          </button>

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
                  text: "Sample profile loaded (Aarav Kumar · demo data).",
                });
              }}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--rs-accent-border)] bg-[var(--rs-accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--rs-accent)] hover:bg-[var(--rs-accent-soft-hover)] transition-colors"
            >
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Try Sample</span>
            </button>
          ) : null}
        </div>

        {/* Primary CTA */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--rs-accent)] hover:bg-[var(--rs-accent-hover)] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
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

        {resumeStatus ? (
          <p
            role="status"
            className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-medium ${
              resumeStatus.kind === "success"
                ? "border-[var(--rs-accent-border)] bg-[var(--rs-accent-soft)] text-[var(--rs-accent)]"
                : "border-[var(--rs-warning-border)] bg-[var(--rs-warning-bg)] text-[var(--rs-warning-ink)]"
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

        {/* Progressive Disclosure: Options, Resume & Watchlist */}
        <div className="pt-2 border-t border-[var(--rs-border)]">
          <button
            type="button"
            aria-expanded={showOptions}
            onClick={() => setShowOptions((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 text-xs font-medium text-[var(--rs-ink-muted)] hover:text-[var(--rs-ink)] py-1 transition-colors"
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Options &amp; Resume</span>
              {activeFilterSummary ? (
                <span className="text-[10px] font-mono text-[var(--rs-accent)] truncate">
                  · {activeFilterSummary}
                </span>
              ) : typeof profileSkillCount === "number" ? (
                <span className="text-[10px] font-mono text-[var(--rs-ink-subtle)] truncate">
                  · {profileSkillCount} skills
                </span>
              ) : null}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                showOptions ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          {showOptions ? (
            <div className="mt-3 space-y-4">
              {/* Filters */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="work-arrangement-select"
                    className="block text-[11px] font-medium text-[var(--rs-ink-muted)] mb-1"
                  >
                    {labels.workModeLabel}
                  </label>
                  <select
                    id="work-arrangement-select"
                    value={workArrangement}
                    onChange={(event) =>
                      onWorkArrangementChange(event.target.value as WorkArrangement)
                    }
                    className="w-full rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-2.5 py-1.5 text-xs text-[var(--rs-ink)]"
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
                    className="block text-[11px] font-medium text-[var(--rs-ink-muted)] mb-1"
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
                    className="w-full rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-2.5 py-1.5 text-xs text-[var(--rs-ink)]"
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

              {/* Tone */}
              <div>
                <span
                  id="outreach-tone-label"
                  className="block text-[11px] font-medium text-[var(--rs-ink-muted)] mb-1"
                >
                  {labels.toneLabel}
                </span>
                <div
                  role="group"
                  aria-labelledby="outreach-tone-label"
                  className="grid grid-cols-3 rounded-md bg-[var(--rs-surface-warm)] p-0.5 border border-[var(--rs-border)]"
                >
                  {toneOptions.map((option) => {
                    const isSelected = tone === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onToneChange(option.value)}
                        className={`py-1 px-2 text-xs font-medium rounded transition-colors ${
                          isSelected
                            ? "bg-[var(--rs-surface)] text-[var(--rs-ink)] shadow-2xs"
                            : "text-[var(--rs-ink-muted)] hover:text-[var(--rs-ink)]"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Resume Upload & Preview */}
              {(onApplyParsedResume || onOpenSampleResume) ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-[var(--rs-ink-muted)]">
                      Resume Context
                    </span>
                    {profileName ? (
                      <span className="text-[var(--rs-ink-subtle)] truncate">
                        {profileName}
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
                          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] disabled:opacity-60 transition-colors"
                        >
                          {isParsingResume ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
                          ) : (
                            <FileUp className="h-3.5 w-3.5 text-[var(--rs-accent)] shrink-0" aria-hidden="true" />
                          )}
                          <span>Upload (.pdf / .txt)</span>
                        </button>
                      </>
                    ) : null}

                    {onOpenSampleResume ? (
                      <button
                        type="button"
                        onClick={onOpenSampleResume}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] px-2.5 py-1.5 text-xs font-medium text-[var(--rs-ink-muted)] hover:text-[var(--rs-ink)] transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Preview Sample</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {/* Watchlist */}
              {(onSaveWatchlistRule || watchlist.length > 0) ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--rs-ink-muted)]">
                      <Bell className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Saved Searches</span>
                    </span>
                    {onSaveWatchlistRule && prompt.trim().length >= 5 ? (
                      <button
                        type="button"
                        onClick={() => onSaveWatchlistRule(prompt.trim())}
                        className="font-medium text-[var(--rs-accent)] hover:underline"
                      >
                        + Save current
                      </button>
                    ) : null}
                  </div>
                  {watchlist.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {watchlist.map((rule) => (
                        <div
                          key={rule.id}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] pl-2.5 pr-1 py-0.5 text-[11px]"
                        >
                          <button
                            type="button"
                            onClick={() => onRunWatchlistRule?.(rule)}
                            className="font-medium text-[var(--rs-ink)] hover:text-[var(--rs-accent)] inline-flex items-center gap-1"
                          >
                            <span className="max-w-[140px] truncate">{rule.label}</span>
                            {rule.lastNewCount > 0 ? (
                              <span className="rounded-full bg-[var(--rs-accent-soft)] text-[var(--rs-accent)] px-1.5 text-[10px] font-semibold">
                                +{rule.lastNewCount}
                              </span>
                            ) : null}
                          </button>
                          {onDeleteWatchlistRule ? (
                            <button
                              type="button"
                              aria-label={`Remove saved search ${rule.label}`}
                              onClick={() => onDeleteWatchlistRule(rule.id)}
                              className="rounded-full p-0.5 text-[var(--rs-ink-subtle)] hover:text-[var(--rs-error-ink)]"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[var(--rs-ink-subtle)]">
                      Save searches to spot newly posted roles next time.
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </form>
    </section>
  );
}
