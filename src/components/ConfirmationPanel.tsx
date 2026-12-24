"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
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
  isAutoTracked?: boolean;
  errorMessage: string | null;
  dispatchResult: ConfirmActionResponse | null;
  labels: UiLabels["confirmationPanel"];
  onConfirm: (editedDrafts: OutreachDraft[]) => Promise<void>;
  onCancel: () => void;
  onMarkAppliedFromReceipt?: (
    previews: ConfirmActionResponse["previews"]
  ) => Promise<void>;
  onOpenTracker?: () => void;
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

function buildLinkedInNote(company: string, roleTitle: string): string {
  const note = `Hi! I noticed the ${roleTitle} opening at ${company}. I'm an engineering student with matching project experience and would love to connect and share a quick proof-of-work demo.`;
  return note.length <= 295 ? note : `${note.slice(0, 292).trimEnd()}...`;
}

function buildGmailComposeUrl(subject: string, body: string): string {
  return `https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}

export function ConfirmationPanel({
  pendingAction,
  isSubmitting,
  isAutoTracked = false,
  errorMessage,
  dispatchResult,
  labels,
  onConfirm,
  onCancel,
  onMarkAppliedFromReceipt,
  onOpenTracker,
}: ConfirmationPanelProps) {
  const [drafts, setDrafts] = useState<OutreachDraft[]>(
    () => pendingAction.drafts
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(pendingAction.drafts.map((draft) => draft.id))
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedReceiptIdx, setCopiedReceiptIdx] = useState<number | null>(null);
  const [markingApplied, setMarkingApplied] = useState<boolean>(false);
  const [markedApplied, setMarkedApplied] = useState<boolean>(false);
  const [expandedPreviewIndices, setExpandedPreviewIndices] = useState<
    Set<number>
  >(() => new Set([0]));
  const [copiedLinkedInKey, setCopiedLinkedInKey] = useState<string | null>(null);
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

  const handleCopyLinkedInNote = async (
    key: string,
    company: string,
    roleTitle: string
  ) => {
    try {
      await navigator.clipboard.writeText(buildLinkedInNote(company, roleTitle));
      setCopiedLinkedInKey(key);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => setCopiedLinkedInKey(null), 2000);
    } catch {
      // Clipboard write unavailable
    }
  };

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

  const togglePreviewExpanded = (index: number) => {
    setExpandedPreviewIndices((previous) => {
      const next = new Set(previous);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const handleCopyFinalReceiptEmail = async (
    index: number,
    subject: string | undefined,
    body: string | undefined
  ) => {
    const formatted = `Subject: ${subject ?? ""}\n\n${body ?? ""}`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedReceiptIdx(index);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedReceiptIdx(null);
      }, 2000);
    } catch {
      // Clipboard write unavailable
    }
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
                {formatDispatchTimestamp(dispatchResult.dispatchedAt)} •{" "}
                {labels.receiptSubtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Clear Post-Sandbox Next Steps Box */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <div>
            <p className="text-xs font-semibold text-slate-900">
              {labels.whatNextTitle}
            </p>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {labels.whatNextBody}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {markedApplied || isAutoTracked ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800">
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{labels.markedAppliedBadge}</span>
              </span>
            ) : onMarkAppliedFromReceipt ? (
              <button
                type="button"
                disabled={markingApplied}
                onClick={() => {
                  setMarkingApplied(true);
                  void onMarkAppliedFromReceipt(dispatchResult.previews)
                    .then(() => setMarkedApplied(true))
                    .finally(() => setMarkingApplied(false));
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1530] px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 transition-colors"
              >
                {markingApplied ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{labels.markAppliedButton}</span>
              </button>
            ) : null}

            {onOpenTracker ? (
              <button
                type="button"
                onClick={onOpenTracker}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <span>{labels.openTrackerButton}</span>
              </button>
            ) : null}
          </div>
        </div>

        <div className="space-y-3">
          {dispatchResult.previews.map((preview, index) => {
            const isExpanded = expandedPreviewIndices.has(index);
            const hasEmailBody =
              Boolean(preview.subject) || Boolean(preview.body);
            const isReceiptCopied = copiedReceiptIdx === index;
            const mailtoHref = `mailto:?subject=${encodeURIComponent(
              preview.subject ?? ""
            )}&body=${encodeURIComponent(preview.body ?? "")}`;

            return (
              <div
                key={`${preview.company}-${preview.recipientEmail}-${index}`}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
              >
                <div className="flex flex-col gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {preview.company}
                      </p>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 whitespace-nowrap shrink-0">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0"
                        />
                        <span>{labels.deliveredSandboxLabel}</span>
                      </span>
                    </div>
                    <p className="text-xs font-mono text-slate-600 truncate mt-1">
                      {preview.recipientEmail}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {hasEmailBody ? (
                      <button
                        type="button"
                        onClick={() => togglePreviewExpanded(index)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                      >
                        {isExpanded ? (
                          <>
                            <EyeOff
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{labels.hideEmailButton}</span>
                          </>
                        ) : (
                          <>
                            <Eye
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{labels.viewEmailButton}</span>
                          </>
                        )}
                      </button>
                    ) : null}

                    {hasEmailBody ? (
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyFinalReceiptEmail(
                            index,
                            preview.subject,
                            preview.body
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                      >
                        {isReceiptCopied ? (
                          <>
                            <Check
                              className="h-3.5 w-3.5 text-emerald-600 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{labels.copiedButton}</span>
                          </>
                        ) : (
                          <>
                            <Copy
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{labels.copyFinalButton}</span>
                          </>
                        )}
                      </button>
                    ) : null}

                    {hasEmailBody ? (
                      <>
                        <a
                          href={mailtoHref}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                        >
                          <Mail
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{labels.openMailAppButton}</span>
                        </a>
                        <a
                          href={buildGmailComposeUrl(
                            preview.subject ?? "",
                            preview.body ?? ""
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition-colors"
                        >
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Open in Gmail</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyLinkedInNote(
                              `receipt-${index}`,
                              preview.company,
                              preview.subject ?? "Internship Role"
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                        >
                          {copiedLinkedInKey === `receipt-${index}` ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {copiedLinkedInKey === `receipt-${index}`
                              ? "LinkedIn Note Copied"
                              : "Copy LinkedIn Note"}
                          </span>
                        </button>
                      </>
                    ) : null}

                    {preview.previewUrl ? (
                      <a
                        href={preview.previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs hover:bg-indigo-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                      >
                        <span>{labels.openExternalPreviewButton}</span>
                        <ExternalLink
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      </a>
                    ) : null}
                  </div>
                </div>

                {isExpanded && hasEmailBody ? (
                  <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                        <Mail className="h-3.5 w-3.5 text-indigo-600 shrink-0" aria-hidden="true" />
                        <span>Rendered Email Preview Card</span>
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {preview.body ? (
                          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            {countWords(preview.body)} words
                          </span>
                        ) : null}
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                            preview.sandboxFallback || !preview.previewUrl
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border-indigo-200 bg-indigo-50 text-indigo-700"
                          }`}
                        >
                          {preview.sandboxFallback || !preview.previewUrl
                            ? "In-App Sandbox Receipt Verified"
                            : "Ethereal Test SMTP"}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 pb-2.5 border-b border-slate-100">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="font-medium text-slate-500">
                          {labels.fromLabel}:
                        </span>
                        <span className="text-slate-800">
                          RoleScout AI Sandbox &lt;sandbox@rolescout.example.com&gt;
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <span className="font-medium text-slate-500">
                          {labels.toLabel}:
                        </span>
                        <span className="font-mono text-slate-800">
                          {preview.recipientEmail}
                        </span>
                      </div>
                      {preview.subject ? (
                        <div className="flex flex-wrap gap-1.5">
                          <span className="font-medium text-slate-500">
                            {labels.subjectLabel}:
                          </span>
                          <span className="font-semibold text-slate-900">
                            {preview.subject}
                          </span>
                        </div>
                      ) : null}
                      {preview.messageId ? (
                        <div className="flex flex-wrap gap-1.5">
                          <span className="font-medium text-slate-500">
                            {labels.messageIdLabel}:
                          </span>
                          <span className="font-mono text-slate-600 break-all">
                            {preview.messageId}
                          </span>
                        </div>
                      ) : null}
                    </div>

                    {preview.body ? (
                      <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                        {preview.body}
                      </p>
                    ) : null}

                    {preview.sandboxFallback || !preview.previewUrl ? (
                      <p className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                        Delivered safely inside the in-app RoleScout sandbox card (zero real emails sent externally).
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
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
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0 flex-1">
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
          {drafts.length > 1 ? (
            <button
              type="button"
              onClick={() => {
                setLocalValidationError(null);
                if (selectedIds.size === drafts.length) {
                  setSelectedIds(new Set());
                } else {
                  setSelectedIds(new Set(drafts.map((d) => d.id)));
                }
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              {labels.selectAllLabel} ({selectedCount}/{drafts.length})
            </button>
          ) : null}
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
              className={`rounded-xl border p-4 sm:p-5 space-y-3.5 transition-colors overflow-hidden ${
                isSelected
                  ? "border-[var(--rs-border)] bg-[var(--rs-surface-warm)]"
                  : "border-[var(--rs-border)] bg-[var(--rs-surface-warm)]/40 opacity-65"
              }`}
            >
              {/* Row 1: Checkbox + Company & Role */}
              <div className="flex items-start gap-3 min-w-0">
                <input
                  id={`select-${draft.id}`}
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleDraftSelection(draft.id)}
                  aria-label={`Include draft for ${draft.company}`}
                  className="mt-1 h-4 w-4 rounded border-[var(--rs-border-strong)] accent-[var(--rs-accent)] shrink-0 cursor-pointer"
                />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor={`select-${draft.id}`}
                    className="block text-sm font-semibold text-[var(--rs-ink)] cursor-pointer truncate"
                  >
                    {draft.company}
                  </label>
                  <p className="text-xs text-[var(--rs-ink-muted)] truncate">
                    {draft.roleTitle}
                  </p>
                </div>
              </div>

              {/* Row 2: Recipient Pill + Quick Actions (strictly contained, wraps cleanly) */}
              <div className="flex flex-wrap items-center gap-2 min-w-0 w-full">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface)] px-2.5 py-1 text-[11px] font-mono text-[var(--rs-ink-muted)] min-w-0 max-w-full">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[var(--rs-accent)] shrink-0"
                  />
                  <span className="truncate">{draft.recipientEmail}</span>
                  <span className="text-[10px] font-sans font-medium text-[var(--rs-ink-subtle)] shrink-0 border-l border-[var(--rs-border)] pl-1.5">
                    {labels.sandboxTag}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                  <button
                    type="button"
                    onClick={() => void handleCopyDraft(draft)}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-2.5 py-1 text-xs font-medium text-[var(--rs-ink)] hover:bg-[var(--rs-surface-muted)] transition-colors whitespace-nowrap"
                  >
                    {isCopied ? (
                      <>
                        <Check
                          className="h-3.5 w-3.5 text-[var(--rs-accent)] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{labels.copiedButton}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{labels.copyButton}</span>
                      </>
                    )}
                  </button>

                  <a
                    href={buildGmailComposeUrl(draft.subject, draft.body)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--rs-accent-border)] bg-[var(--rs-accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--rs-accent)] hover:bg-[var(--rs-accent-soft-hover)] transition-colors whitespace-nowrap"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Gmail</span>
                  </a>

                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyLinkedInNote(
                        `draft-${draft.id}`,
                        draft.company,
                        draft.roleTitle
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-2.5 py-1 text-xs font-medium text-[var(--rs-ink)] hover:bg-[var(--rs-surface-muted)] transition-colors whitespace-nowrap"
                  >
                    {copiedLinkedInKey === `draft-${draft.id}` ? (
                      <Check className="h-3.5 w-3.5 text-[var(--rs-accent)] shrink-0" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {copiedLinkedInKey === `draft-${draft.id}`
                        ? "Copied"
                        : "LinkedIn Note"}
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor={subjectId}
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {labels.subjectLabel}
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
                    {labels.bodyLabel}
                  </label>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {words} {labels.wordsLabel} · {chars} {labels.charsLabel}
                  </span>
                </div>
                <textarea
                  id={bodyId}
                  rows={7}
                  value={draft.body}
                  onChange={(event) =>
                    updateDraftField(draft.id, "body", event.target.value)
                  }
                  aria-invalid={bodyEmpty ? "true" : undefined}
                  className={`w-full min-h-[164px] rounded-lg border bg-[var(--rs-surface)] px-3.5 py-2.5 text-sm text-[var(--rs-ink)] leading-relaxed focus:outline-2 focus:outline-transparent focus:ring-2 resize-y ${
                    bodyEmpty
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-[var(--rs-border-strong)]"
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
