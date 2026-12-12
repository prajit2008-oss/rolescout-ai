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

export function ConfirmationPanel({
  pendingAction,
  isSubmitting,
  errorMessage,
  dispatchResult,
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
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const toggleDraftSelection = (draftId: string) => {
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

  if (dispatchResult !== null) {
    return (
      <section
        aria-labelledby="dispatch-receipt-heading"
        className="bg-white border border-emerald-200 rounded-xl shadow-sm p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3
                id="dispatch-receipt-heading"
                className="text-base font-semibold text-slate-900"
              >
                {dispatchResult.sentCount} Sandbox Outreach{" "}
                {dispatchResult.sentCount === 1 ? "Email" : "Emails"} Dispatched
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Dispatched at{" "}
                {formatDispatchTimestamp(dispatchResult.dispatchedAt)} • Safe
                Ethereal Sandbox Mode
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {dispatchResult.previews.map((preview, index) => (
            <div
              key={`${preview.company}-${preview.recipientEmail}-${index}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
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
                    <span>Open Live Email Preview</span>
                    <ExternalLink
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                    {preview.sandboxFallback
                      ? "Recorded in Local Sandbox Receipt (SMTP Preview Offline)"
                      : "Dispatched to Sandbox"}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="confirmation-gate-heading"
      className="bg-white border border-amber-200 rounded-xl shadow-sm overflow-hidden"
    >
      {/* Security Header */}
      <div className="border-b border-amber-200 bg-amber-50/80 px-5 py-4 sm:px-6">
        <div className="flex items-start gap-3">
          <div className="h-9 w-9 rounded-lg border border-amber-300 bg-white text-amber-700 flex items-center justify-center shrink-0">
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3
              id="confirmation-gate-heading"
              className="text-sm sm:text-base font-semibold text-slate-900"
            >
              Human Confirmation Required — Irreversible Action Gated
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">
              No emails leave the system until you explicitly approve below.
              Review or edit any draft — all dispatches route strictly to
              non-delivering Ethereal Sandbox test addresses.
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
                    <span className="truncate max-w-[200px]">
                      {draft.recipientEmail}
                    </span>
                    <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 text-[10px] font-sans font-semibold text-emerald-700">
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
                        <span className="text-emerald-700">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Copy</span>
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
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-2 focus:outline-transparent focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor={bodyId}
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Email Body
                </label>
                <textarea
                  id={bodyId}
                  rows={4}
                  value={draft.body}
                  onChange={(event) =>
                    updateDraftField(draft.id, "body", event.target.value)
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 leading-relaxed focus:outline-2 focus:outline-transparent focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 resize-y"
                />
              </div>
            </div>
          );
        })}

        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm text-rose-800"
          >
            <AlertCircle
              className="h-4 w-4 text-rose-600 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <p className="leading-snug">{errorMessage}</p>
          </div>
        ) : null}

        <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60 disabled:cursor-not-allowed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Cancel &amp; Discard
          </button>

          <button
            type="button"
            disabled={selectedCount === 0 || isSubmitting}
            onClick={() => void onConfirm(selectedDrafts)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            {isSubmitting ? (
              <>
                <Loader2
                  className="h-4 w-4 shrink-0 animate-spin"
                  aria-hidden="true"
                />
                <span>Dispatching to Sandbox...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Approve &amp; Send to Sandbox ({selectedCount})
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
