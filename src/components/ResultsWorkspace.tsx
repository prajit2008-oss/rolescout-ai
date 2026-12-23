"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Bookmark,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCopy,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  GitBranch,
  History,
  Info,
  MailCheck,
  MessageSquareText,
  RotateCcw,
  SearchCheck,
  Send,
  Sparkles,
} from "lucide-react";
import {
  buildFollowUpIcs,
  buildMarkdownSummary,
  buildTrackerCsv,
  downloadTextFile,
  exportRolesPdfReport,
} from "@/lib/export/artifacts";
import type { UiLabels } from "@/lib/i18n/labels";
import type {
  AgentRunResponse,
  ConfirmActionResponse,
  OutreachDraft,
  RoleResult,
} from "@/lib/schemas/agent";
import { ConfirmationPanel } from "@/components/ConfirmationPanel";
import { ResultsTable } from "@/components/ResultsTable";

export type WorkspaceViewState =
  | "idle"
  | "loading"
  | "needs_clarification"
  | "failed_safely"
  | "error"
  | "ready";

interface ResultsWorkspaceProps {
  viewState: WorkspaceViewState;
  agentResponse: AgentRunResponse | null;
  recentOpportunities?: RoleResult[];
  errorMessage: string | null;
  dispatchResult: ConfirmActionResponse | null;
  isCancelled: boolean;
  isConfirming: boolean;
  isAutoTracked?: boolean;
  isStaleResults?: boolean;
  confirmError: string | null;
  userName: string;
  labels: UiLabels;
  activeTab: "roles" | "outreach";
  onTabChange: (tab: "roles" | "outreach") => void;
  canBroadenRetry: boolean;
  trackedUrls?: Set<string>;
  newRoleUrls?: Set<string>;
  onTrackRole?: (role: RoleResult) => Promise<void>;
  onOpenTracker?: () => void;
  onMarkAppliedFromReceipt?: (
    previews: ConfirmActionResponse["previews"]
  ) => Promise<void>;
  onAskAssistant?: (role: RoleResult) => void;
  onOpenProofOfWork?: (role: RoleResult) => void;
  onOpenResumeTailor?: (role: RoleResult) => void;
  onSelectRefinement?: (prompt: string) => void;
  onConfirmOutreach: (editedDrafts: OutreachDraft[]) => Promise<void>;
  onCancelOutreach: () => void;
  onRetry: () => void;
  onRetryBroadened: () => void;
  onEditPrompt: () => void;
}

const CAPABILITY_ICON_MAP = {
  "discovery-github": GitBranch,
  "fit-critic": SearchCheck,
  "sandbox-outreach": MailCheck,
} as const;

const SKELETON_CARD_IDS = ["sk-1", "sk-2", "sk-3"] as const;

function formatMarkdownBrief(results: RoleResult[]): string {
  const lines = [
    "# RoleScout AI — Verified Shortlist",
    "",
    ...results.map((role, index) => {
      const gh = role.githubVerified
        ? `GitHub Verified (${role.githubTopLanguages.slice(0, 3).join(", ") || "org"})`
        : "GitHub unverified";
      return `${index + 1}. **${role.company}** — ${role.roleTitle} (${role.location}) | Fit: **${role.fitScore}/100** | ${gh}\n   - Source: ${role.sourceUrl}`;
    }),
  ];
  return lines.join("\n");
}

export function ResultsWorkspace({
  viewState,
  agentResponse,
  recentOpportunities = [],
  errorMessage,
  dispatchResult,
  isCancelled,
  isConfirming,
  isAutoTracked = false,
  isStaleResults = false,
  confirmError,
  userName,
  labels,
  activeTab,
  onTabChange,
  canBroadenRetry,
  trackedUrls,
  newRoleUrls,
  onTrackRole,
  onOpenTracker,
  onMarkAppliedFromReceipt,
  onAskAssistant,
  onOpenProofOfWork,
  onOpenResumeTailor,
  onSelectRefinement,
  onConfirmOutreach,
  onCancelOutreach,
  onRetry,
  onRetryBroadened,
  onEditPrompt,
}: ResultsWorkspaceProps) {
  const [copiedBrief, setCopiedBrief] = useState<boolean>(false);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const copyBriefTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyBriefTimerRef.current !== null) {
        clearTimeout(copyBriefTimerRef.current);
      }
    };
  }, []);

  if (viewState === "loading") {
    return (
      <div className="space-y-4" aria-busy="true" aria-live="polite">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 flex items-center gap-3 shadow-xs">
          <Sparkles
            className="h-4 w-4 text-indigo-600 shrink-0 animate-pulse"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-slate-900">
            {labels.workspace.loadingMessage}
          </p>
        </div>

        {SKELETON_CARD_IDS.map((id) => (
          <div
            key={id}
            className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 sm:p-6 space-y-4 animate-pulse"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="h-5 w-44 rounded bg-slate-200" />
                <div className="h-4 w-64 rounded bg-slate-100" />
              </div>
              <div className="h-11 w-28 rounded-lg bg-slate-100 shrink-0" />
            </div>
            <div className="space-y-2">
              <div className="h-3.5 w-full rounded bg-slate-100" />
              <div className="h-3.5 w-4/5 rounded bg-slate-100" />
            </div>
            <div className="flex gap-2">
              <div className="h-6 w-20 rounded-md bg-slate-100" />
              <div className="h-6 w-24 rounded-md bg-slate-100" />
              <div className="h-6 w-16 rounded-md bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (viewState === "needs_clarification" && agentResponse) {
    return (
      <section
        aria-labelledby="clarification-heading"
        className="bg-white border border-slate-200 border-l-4 border-l-blue-600 rounded-xl shadow-sm p-6 sm:p-8 space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-lg bg-[#0B1530] text-white flex items-center justify-center shrink-0">
            <Sparkles className="h-5 w-5 shrink-0" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2
              id="clarification-heading"
              className="text-lg font-semibold text-[#172033]"
            >
              {labels.workspace.clarificationTitle}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {agentResponse.clarificationQuestion ?? agentResponse.criticSummary}
            </p>
          </div>
        </div>

        {agentResponse.suggestedRefinements &&
        agentResponse.suggestedRefinements.length > 0 ? (
          <div className="space-y-2 pt-2">
            <p className="text-xs font-medium text-slate-500">
              {labels.workspace.clarificationSuggestionsLabel}
            </p>
            <div className="flex flex-wrap gap-2">
              {agentResponse.suggestedRefinements.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => onSelectRefinement?.(suggestion)}
                  className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>
    );
  }

  if (viewState === "failed_safely" && agentResponse) {
    return (
      <section
        aria-labelledby="safe-failure-heading"
        className="bg-white border border-slate-200 border-l-4 border-l-amber-500 rounded-xl shadow-sm p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-start gap-3.5">
          <div className="h-10 w-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-amber-500"
              />
              <span>{labels.workspace.safeFailureBadge}</span>
            </span>
            <h2
              id="safe-failure-heading"
              className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight"
            >
              {labels.workspace.safeFailureHeading}
            </h2>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
          {agentResponse.failureReason ? (
            <p className="font-medium text-slate-900">
              {agentResponse.failureReason}
            </p>
          ) : null}
          <p className="text-slate-600 leading-relaxed">
            {agentResponse.criticSummary}
          </p>
          {agentResponse.recoverySuggestion ? (
            <p className="text-slate-600 text-xs sm:text-sm pt-2 border-t border-slate-200">
              <span className="font-medium text-slate-800">
                {labels.workspace.suggestionLabel}
              </span>{" "}
              {agentResponse.recoverySuggestion}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canBroadenRetry ? (
            <button
              type="button"
              onClick={onRetryBroadened}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{labels.executionTrace.retryButton}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onEditPrompt}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <Edit3 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{labels.executionTrace.editPromptButton}</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  if (viewState === "error") {
    return (
      <section
        aria-labelledby="workspace-error-heading"
        role="alert"
        className="bg-white border border-slate-200 border-l-4 border-l-rose-600 rounded-xl shadow-sm p-6 sm:p-8 space-y-4"
      >
        <div className="flex items-start gap-3.5">
          <div className="h-10 w-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <AlertOctagon className="h-5 w-5 shrink-0" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-1">
            <h2
              id="workspace-error-heading"
              className="text-lg font-semibold text-slate-900"
            >
              {labels.workspace.errorHeading}
            </h2>
            <p className="text-sm text-rose-700 leading-relaxed">
              {errorMessage ??
                "An unexpected error occurred while contacting the server."}
            </p>
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{labels.workspace.retryButton}</span>
          </button>
        </div>
      </section>
    );
  }

  if (viewState === "ready" && agentResponse) {
    const handleCopyBrief = async () => {
      const markdown = formatMarkdownBrief(agentResponse.results);
      try {
        await navigator.clipboard.writeText(markdown);
        setCopiedBrief(true);
        if (copyBriefTimerRef.current !== null) {
          clearTimeout(copyBriefTimerRef.current);
        }
        copyBriefTimerRef.current = setTimeout(() => {
          setCopiedBrief(false);
        }, 2000);
      } catch {
        // Clipboard unavailable
      }
    };

    const handleExportCsv = () => {
      const csvContent = buildTrackerCsv(agentResponse.results);
      downloadTextFile(
        csvContent,
        "rolescout-tracker.csv",
        "text/csv;charset=utf-8"
      );
    };

    const handleExportPdf = () => {
      exportRolesPdfReport(agentResponse.results, userName);
    };

    const handleExportMarkdown = () => {
      const mdContent = buildMarkdownSummary(agentResponse.results, userName);
      downloadTextFile(
        mdContent,
        "rolescout-shortlist.md",
        "text/markdown;charset=utf-8"
      );
    };

    const handleExportIcs = () => {
      const icsContent = buildFollowUpIcs(agentResponse.results, userName);
      downloadTextFile(
        icsContent,
        "rolescout-followup.ics",
        "text/calendar;charset=utf-8"
      );
    };

    const draftCount = agentResponse.pendingAction?.drafts.length ?? 0;

    const exportActions = (
      <div className="flex items-center gap-2">
        {agentResponse.pendingAction && !isCancelled && dispatchResult === null ? (
          <button
            type="button"
            onClick={() => onTabChange("outreach")}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--rs-accent)] hover:bg-[var(--rs-accent-hover)] px-3 py-1.5 text-xs font-medium text-white transition-colors whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Review Drafts</span>
          </button>
        ) : null}

        <div className="relative">
          <button
            type="button"
            aria-expanded={exportOpen}
            aria-haspopup="menu"
            onClick={() => setExportOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Export</span>
            <ChevronDown className="h-3 w-3 shrink-0" aria-hidden="true" />
          </button>

          {exportOpen ? (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-44 rounded-lg border border-[var(--rs-border)] bg-[var(--rs-surface)] shadow-lg py-1 z-20"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  void handleCopyBrief();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] text-left"
              >
                {copiedBrief ? (
                  <Check className="h-3.5 w-3.5 text-[var(--rs-accent)] shrink-0" aria-hidden="true" />
                ) : (
                  <ClipboardCopy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{copiedBrief ? labels.resultsTable.copiedBriefButton : labels.resultsTable.copyBriefButton}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  handleExportCsv();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] text-left"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{labels.resultsTable.exportCsvButton}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  handleExportPdf();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] text-left"
              >
                <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{labels.resultsTable.exportPdfButton}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  handleExportMarkdown();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] text-left"
              >
                <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Markdown (.md)</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  handleExportIcs();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] text-left"
              >
                <CalendarPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{labels.resultsTable.exportIcsButton}</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
    );

    return (
      <div className="space-y-4">
        {isStaleResults ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
              <span>
                Your search prompt or filters changed since these results loaded. Re-run to refresh fit scores and drafts.
              </span>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 shrink-0"
            >
              <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Re-run Search</span>
            </button>
          </div>
        ) : null}

        {/* Clean 2-tab Workspace Switcher */}
        <div
          role="tablist"
          aria-label="Workspace view"
          className="grid grid-cols-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "roles"}
            onClick={() => onTabChange("roles")}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs sm:text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
              activeTab === "roles"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <span>{labels.workspace.tabRoles}</span>
            <span
              className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                activeTab === "roles"
                  ? "bg-white/15 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {agentResponse.results.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "outreach"}
            onClick={() => onTabChange("outreach")}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs sm:text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
              activeTab === "outreach"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <span>{labels.workspace.tabOutreach}</span>
            <span
              className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                activeTab === "outreach"
                  ? "bg-white/15 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {draftCount}
            </span>
            {dispatchResult !== null ? (
              <span
                className={`hidden sm:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  activeTab === "outreach"
                    ? "bg-white/20 text-white"
                    : "bg-[#ECF4F0] text-[#1B4D3E]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    activeTab === "outreach" ? "bg-white" : "bg-[#1B4D3E]"
                  }`}
                />
                <span>{labels.workspace.sentBadge}</span>
              </span>
            ) : agentResponse.pendingAction && !isCancelled ? (
              <span
                className={`hidden sm:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  activeTab === "outreach"
                    ? "bg-white/20 text-white"
                    : "bg-[#F9F3E6] text-[#7C4F0D]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    activeTab === "outreach" ? "bg-amber-200" : "bg-amber-600"
                  }`}
                />
                <span>{labels.workspace.approvalNeededBadge}</span>
              </span>
            ) : null}
          </button>
        </div>

        {activeTab === "roles" ? (
          <ResultsTable
            key={
              agentResponse.pendingAction?.actionId ??
              agentResponse.results[0]?.id ??
              "roles"
            }
            results={agentResponse.results}
            criticSummary={agentResponse.criticSummary}
            labels={labels.resultsTable}
            headerActions={exportActions}
            trackedUrls={trackedUrls}
            newRoleUrls={newRoleUrls}
            onTrackRole={onTrackRole}
            onOpenTracker={onOpenTracker}
            onAskAssistant={onAskAssistant}
            onOpenProofOfWork={onOpenProofOfWork}
            onOpenResumeTailor={onOpenResumeTailor}
          />
        ) : agentResponse.pendingAction ? (
          isCancelled && dispatchResult === null ? (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-700 shadow-xs"
            >
              <Info
                className="h-4 w-4 text-slate-500 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <p className="leading-snug">{labels.workspace.discardedNotice}</p>
            </div>
          ) : (
            <ConfirmationPanel
              key={agentResponse.pendingAction.actionId}
              pendingAction={agentResponse.pendingAction}
              isSubmitting={isConfirming}
              isAutoTracked={isAutoTracked}
              errorMessage={confirmError}
              dispatchResult={dispatchResult}
              labels={labels.confirmationPanel}
              onConfirm={onConfirmOutreach}
              onCancel={onCancelOutreach}
              onMarkAppliedFromReceipt={onMarkAppliedFromReceipt}
              onOpenTracker={onOpenTracker}
            />
          )
        ) : null}
      </div>
    );
  }

  return (
    <section
      aria-labelledby="workspace-empty-heading"
      className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 sm:p-8"
    >
      <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700">
        <Sparkles
          className="h-3.5 w-3.5 text-indigo-600 shrink-0"
          aria-hidden="true"
        />
        <span>{labels.workspace.emptyBadge}</span>
      </div>

      <h2
        id="workspace-empty-heading"
        className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 mt-4"
      >
        {labels.workspace.emptyHeading}
      </h2>
      <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
        {labels.workspace.emptySubtitle}
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4">
        {labels.workspace.capabilities.map((item) => {
          const Icon =
            CAPABILITY_ICON_MAP[
              item.id as keyof typeof CAPABILITY_ICON_MAP
            ] ?? GitBranch;
          return (
            <div
              key={item.id}
              className="flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
            >
              <div className="h-9 w-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <div className="flex items-center gap-1.5">
          <CheckCircle2
            className="h-4 w-4 text-emerald-600 shrink-0"
            aria-hidden="true"
          />
          <span>{labels.workspace.emptyFooter}</span>
        </div>
        <span className="font-medium text-slate-600">
          {labels.header.sandboxCompact}
        </span>
      </div>

      {recentOpportunities.length > 0 ? (
        <div className="mt-6 pt-5 border-t border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-indigo-600 shrink-0" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900">
                Restored Workspace Discoveries ({recentOpportunities.length})
              </h3>
            </div>
            <span className="text-[11px] font-medium text-slate-500">
              Saved from previous session runs
            </span>
          </div>
          <div className="space-y-2.5">
            {recentOpportunities.slice(0, 4).map((role) => {
              const isTracked = Boolean(trackedUrls?.has(role.sourceUrl));
              return (
                <div
                  key={`restored-${role.id}`}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {role.company}
                      </span>
                      <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                        Fit {role.fitScore}/100
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {role.location}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-700 truncate">
                      {role.roleTitle}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <a
                      href={role.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <span>Posting</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                    {onTrackRole ? (
                      isTracked && onOpenTracker ? (
                        <button
                          type="button"
                          onClick={onOpenTracker}
                          className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-teal-800 hover:bg-teal-100"
                        >
                          <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Tracked</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void onTrackRole(role)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Bookmark className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Save</span>
                        </button>
                      )
                    ) : null}
                    {onAskAssistant ? (
                      <button
                        type="button"
                        onClick={() => onAskAssistant(role)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <MessageSquareText className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>Coach</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
