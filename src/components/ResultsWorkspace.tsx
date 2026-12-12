"use client";

import {
  AlertOctagon,
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Download,
  GitBranch,
  Info,
  MailCheck,
  RotateCcw,
  SearchCheck,
  Sparkles,
} from "lucide-react";
import {
  buildFollowUpIcs,
  buildTrackerCsv,
  downloadTextFile,
} from "@/lib/export/artifacts";
import type { UiLabels } from "@/lib/i18n/labels";
import type {
  AgentRunResponse,
  ConfirmActionResponse,
  OutreachDraft,
} from "@/lib/schemas/agent";
import { ConfirmationPanel } from "@/components/ConfirmationPanel";
import { ResultsTable } from "@/components/ResultsTable";

export type WorkspaceViewState =
  | "idle"
  | "loading"
  | "failed_safely"
  | "error"
  | "ready";

interface ResultsWorkspaceProps {
  viewState: WorkspaceViewState;
  agentResponse: AgentRunResponse | null;
  errorMessage: string | null;
  dispatchResult: ConfirmActionResponse | null;
  isCancelled: boolean;
  isConfirming: boolean;
  confirmError: string | null;
  userName: string;
  labels: UiLabels;
  onConfirmOutreach: (editedDrafts: OutreachDraft[]) => Promise<void>;
  onCancelOutreach: () => void;
  onRetry: () => void;
  onRetryBroadened: () => void;
}

interface CapabilityCard {
  id: string;
  title: string;
  description: string;
  icon: typeof GitBranch;
  accentClasses: string;
}

const CAPABILITIES: ReadonlyArray<CapabilityCard> = [
  {
    id: "discovery-github",
    title: "Live Discovery & GitHub Stack Verification",
    description:
      "Queries active internship and job listings in real time and inspects public company GitHub repositories to verify real engineering languages.",
    icon: GitBranch,
    accentClasses: "bg-indigo-50 text-indigo-600 border-indigo-200",
  },
  {
    id: "fit-critic",
    title: "Deterministic Fit Scoring & Self-Check Audit",
    description:
      "Computes transparent 0–100 skill match scores with matched and missing skills, then runs a self-check critic to flag weak or unverified leads.",
    icon: SearchCheck,
    accentClasses: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    id: "sandbox-outreach",
    title: "Human-Approved Sandbox Outreach & Exports",
    description:
      "Drafts tailored outreach in English, Tamil, or Hindi and gates every dispatch behind explicit human review in safe Sandbox Mode.",
    icon: MailCheck,
    accentClasses: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
];

const SKELETON_CARD_IDS = ["sk-1", "sk-2", "sk-3"] as const;

export function ResultsWorkspace({
  viewState,
  agentResponse,
  errorMessage,
  dispatchResult,
  isCancelled,
  isConfirming,
  confirmError,
  userName,
  labels,
  onConfirmOutreach,
  onCancelOutreach,
  onRetry,
  onRetryBroadened,
}: ResultsWorkspaceProps) {
  if (viewState === "loading") {
    return (
      <div className="space-y-4" aria-busy="true" aria-live="polite">
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3.5 flex items-center gap-3">
          <Sparkles
            className="h-4 w-4 text-indigo-600 shrink-0 animate-pulse"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-indigo-950">
            Scouting live roles, checking GitHub stacks, and auditing fit...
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

  if (viewState === "failed_safely" && agentResponse) {
    return (
      <section
        aria-labelledby="safe-failure-heading"
        className="bg-white border border-amber-200 rounded-xl shadow-sm p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-start gap-3.5">
          <div className="h-10 w-10 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-1.5">
            <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
              {labels.executionTrace.safeFailureTitle} • Zero Hallucinations
            </span>
            <h2
              id="safe-failure-heading"
              className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight"
            >
              Agent stopped safely without fabricating roles
            </h2>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-sm">
          {agentResponse.failureReason ? (
            <p className="font-medium text-rose-800">
              {agentResponse.failureReason}
            </p>
          ) : null}
          <p className="text-slate-700 leading-relaxed">
            {agentResponse.criticSummary}
          </p>
          {agentResponse.recoverySuggestion ? (
            <p className="text-slate-600 text-xs sm:text-sm pt-1 border-t border-slate-200">
              <span className="font-medium text-slate-800">Suggestion:</span>{" "}
              {agentResponse.recoverySuggestion}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRetryBroadened}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{labels.executionTrace.retryButton}</span>
          </button>
        </div>
      </section>
    );
  }

  if (viewState === "error") {
    return (
      <section
        aria-labelledby="workspace-error-heading"
        role="alert"
        className="bg-white border border-rose-200 rounded-xl shadow-sm p-6 sm:p-8 space-y-4"
      >
        <div className="flex items-start gap-3.5">
          <div className="h-10 w-10 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
            <AlertOctagon className="h-5 w-5 shrink-0" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-1">
            <h2
              id="workspace-error-heading"
              className="text-lg font-semibold text-slate-900"
            >
              Unable to complete agent run
            </h2>
            <p className="text-sm text-rose-800 leading-relaxed">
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
            <span>Retry Request</span>
          </button>
        </div>
      </section>
    );
  }

  if (viewState === "ready" && agentResponse) {
    const handleExportCsv = () => {
      const csvContent = buildTrackerCsv(agentResponse.results);
      downloadTextFile(
        csvContent,
        "rolescout-tracker.csv",
        "text/csv;charset=utf-8"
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

    const exportActions = (
      <>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-medium text-emerald-800 shadow-xs hover:bg-emerald-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{labels.resultsTable.exportCsvButton}</span>
        </button>

        <button
          type="button"
          onClick={handleExportIcs}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-medium text-emerald-800 shadow-xs hover:bg-emerald-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <CalendarPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{labels.resultsTable.exportIcsButton}</span>
        </button>
      </>
    );

    return (
      <div className="space-y-6">
        <ResultsTable
          results={agentResponse.results}
          criticSummary={agentResponse.criticSummary}
          labels={labels.resultsTable}
          headerActions={exportActions}
        />

        {agentResponse.pendingAction ? (
          isCancelled && dispatchResult === null ? (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-700 shadow-xs"
            >
              <Info
                className="h-4 w-4 text-slate-500 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <p className="leading-snug">
                Outreach confirmation discarded — no sandbox emails were sent.
                Your verified role matches above remain available.
              </p>
            </div>
          ) : (
            <ConfirmationPanel
              key={agentResponse.pendingAction.actionId}
              pendingAction={agentResponse.pendingAction}
              isSubmitting={isConfirming}
              errorMessage={confirmError}
              dispatchResult={dispatchResult}
              labels={labels.confirmationPanel}
              onConfirm={onConfirmOutreach}
              onCancel={onCancelOutreach}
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
      <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-medium text-indigo-700">
        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Execution Workspace</span>
      </div>

      <h2
        id="workspace-empty-heading"
        className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 mt-4"
      >
        Ready to scout verified roles
      </h2>
      <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
        Enter your target role, location, and preferences on the left — or pick
        a quick preset — to trace live discovery, GitHub tech verification,
        deterministic fit scoring, and gated outreach drafts.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4">
        {CAPABILITIES.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5"
            >
              <div
                className={`h-9 w-9 rounded-lg border flex items-center justify-center shrink-0 ${item.accentClasses}`}
              >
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
          <span>
            Zero unverified listings • Every outreach action requires approval
          </span>
        </div>
        <span className="font-medium text-slate-600">
          Ready • Sandbox Mode
        </span>
      </div>
    </section>
  );
}
