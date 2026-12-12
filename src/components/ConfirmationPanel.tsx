"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Lock,
  Send,
} from "lucide-react";
import type { UiLabels } from "@/lib/i18n/labels";
import type {
  ConfirmActionResponse,
  OutreachDraft,
  PendingAction,
} from "@/lib/schemas/agent";

interface ConfirmationPanelProps {
  pendingAction: PendingAction;
  isSubmitting: boolean;
  errorMessage: string | null;
  dispatchResult: ConfirmActionResponse | null;
  labels: UiLabels["confirmationPanel"];
  onConfirm: (editedDrafts: OutreachDraft[]) => Promise<void>;
  onCancel: () => void;
}

function formatDispatchTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString();
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return 0;
  }
  return trimmed.split(/\s+/).length;
}

export function ConfirmationPanel({
  pendingAction,
  isSubmitting,
  errorMessage,
  dispatchResult,
  labels,
  onConfirm,
  onCancel,
}: ConfirmationPanelProps) {
  const [drafts, setDrafts] = useState<OutreachDraft[]>(
    () => pendingAction.drafts
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(pendingAction.drafts.map((draft) => draft.id))
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [localValidationError, setLocalValidationError] = useState<
    string | null
  >(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const toggleDraftSelection = (draftId: string) => {
    setLocalValidationError(null);
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (next.has(draftId)) {
        next.delete(draftId);
      } else {
        next.add(draftId);
      }
      return next;
    });
  };

  const updateDraftField = (
    draftId: string,
    field: "subject" | "body",
    value: string
  ) => {
    if (localValidationError) {
      setLocalValidationError(null);
    }
    setDrafts((previous) =>
      previous.map((draft) =>
        draft.id === draftId ? { ...draft, [field]: value } : draft
      )
    );
  };

  const handleCopyDraft = async (draft: OutreachDraft) => {
    const formatted = `To: ${draft.recipientEmail}\nSubject: ${draft.subject}\n\n${draft.body}`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedId(draft.id);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedId(null);
      }, 2000);
    } catch {
      // Clipboard write unavailable in restricted contexts
    }
  };

  const selectedDrafts = drafts.filter((draft) => selectedIds.has(draft.id));
  const selectedCount = selectedDrafts.length;

  const handleApproveClick = () => {
    const hasEmptySelectedDraft = selectedDrafts.some(
      (draft) =>
        draft.subject.trim().length === 0 || draft.body.trim().length === 0
    );

    if (hasEmptySelectedDraft) {
      setLocalValidationError(labels.emptyDraftError);
      return;
    }

    setLocalValidationError(null);
    void onConfirm(selectedDrafts);
  };

  if (dispatchResult !== null) {
    return (
      <section
        aria-labelledby="dispatch-receipt-heading"
        className="bg-white border border-slate-200 border-l-4 border-l-emerald-600 rounded-xl shadow-sm p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3
                id="dispatch-receipt-heading"
                className="text-base font-semibold text-slate-900"
              >
                {dispatchResult.sentCount} {labels.receiptTitle}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {formatDispatchTimestamp(dispatchResult.dispatchedAt)} • Ethereal
                Sandbox
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {dispatchResult.previews.map((preview, index) => (
            <div
              key={`${preview.company}-${preview.recipientEmail}-${index}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">
                  {preview.company}
                </p>
                <p className="text-xs font-mono text-slate-600 truncate mt-0.5">
                  {preview.recipientEmail}
                </p>
              </div>

              <div className="shrink-0">
                {preview.previewUrl ? (
                  <a
                    href={preview.previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs hover:bg-indigo-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                  >
                    <span>{labels.openPreviewButton}</span>
                    <ExternalLink
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                    />
                    <span>
                      {preview.sandboxFallback
                        ? "Recorded in Local Sandbox Receipt (SMTP Preview Offline)"
                        : "Dispatched to Sandbox"}
                    </span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  const displayedError = localValidationError ?? errorMessage;

  return (
    <section
      aria-labelledby="confirmation-gate-heading"
      className="bg-white border border-slate-200 border-l-4 border-l-indigo-600 rounded-xl shadow-sm overflow-hidden"
    >
      {/* Security Header */}
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
        <div className="flex items-start gap-3">
          <div className="h-9 w-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3
              id="confirmation-gate-heading"
              className="text-sm sm:text-base font-semibold text-slate-900"
            >
              {labels.lockTitle}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
              {labels.lockSubtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Editable Draft Cards */}
      <div className="p-5 sm:p-6 space-y-4">
        {drafts.map((draft) => {
          const isSelected = selectedIds.has(draft.id);
          const isCopied = copiedId === draft.id;
          const subjectId = `draft-subject-${draft.id}`;
          const bodyId = `draft-body-${draft.id}`;
          const subjectEmpty = isSelected && draft.subject.trim().length === 0;
          const bodyEmpty = isSelected && draft.body.trim().length === 0;
          const words = countWords(draft.body);
          const chars = draft.body.length;

          return (
            <div
              key={draft.id}
              className={`rounded-xl border p-4 sm:p-5 space-y-3 transition-colors ${
                isSelected
                  ? "border-slate-200 bg-slate-50/50"
                  : "border-slate-200 bg-slate-50/20 opacity-65"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <input
                    id={`select-${draft.id}`}
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleDraftSelection(draft.id)}
                    aria-label={`Include draft for ${draft.company}`}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {draft.company}
                    </p>
                    <p className="text-xs text-slate-600">{draft.roleTitle}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-mono text-slate-700">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0"
                    />
                    <span className="truncate max-w-[200px]">
                      {draft.recipientEmail}
                    </span>
                    <span className="text-[10px] font-sans font-medium text-slate-500">
                      Sandbox
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopyDraft(draft)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                  >
                    {isCopied ? (
                      <>
                        <Check
                          className="h-3.5 w-3.5 text-emerald-600 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-slate-900">
                          {labels.copiedButton}
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{labels.copyButton}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor={subjectId}
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Subject
                </label>
                <input
                  id={subjectId}
                  type="text"
                  value={draft.subject}
                  onChange={(event) =>
                    updateDraftField(draft.id, "subject", event.target.value)
                  }
                  aria-invalid={subjectEmpty ? "true" : undefined}
                  className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-2 focus:outline-transparent focus:ring-2 ${
                    subjectEmpty
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label
                    htmlFor={bodyId}
                    className="block text-xs font-medium text-slate-700"
                  >
                    Email Body
                  </label>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {words} words · {chars} chars
                  </span>
                </div>
                <textarea
                  id={bodyId}
                  rows={4}
                  value={draft.body}
                  onChange={(event) =>
                    updateDraftField(draft.id, "body", event.target.value)
                  }
                  aria-invalid={bodyEmpty ? "true" : undefined}
                  className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 leading-relaxed focus:outline-2 focus:outline-transparent focus:ring-2 resize-y ${
                    bodyEmpty
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
              </div>
            </div>
          );
        })}

        {displayedError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm text-rose-800"
          >
            <AlertCircle
              className="h-4 w-4 text-rose-600 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <p className="leading-snug">{displayedError}</p>
          </div>
        ) : null}

        <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60 disabled:cursor-not-allowed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            {labels.cancelButton}
          </button>

          <button
            type="button"
            disabled={selectedCount === 0 || isSubmitting}
            onClick={handleApproveClick}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            {isSubmitting ? (
              <>
                <Loader2
                  className="h-4 w-4 shrink-0 animate-spin"
                  aria-hidden="true"
                />
                <span>{labels.sendingButton}</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {labels.approveButton} ({selectedCount})
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
