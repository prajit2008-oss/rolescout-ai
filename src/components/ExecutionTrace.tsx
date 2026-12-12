"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Edit3,
  Loader2,
  MinusCircle,
  RefreshCw,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type { UiLabels } from "@/lib/i18n/labels";
import type { PlanStep, PlanStepStatus } from "@/lib/schemas/agent";

export type TraceExecutionStatus =
  | "idle"
  | "running"
  | "awaiting_confirmation"
  | "failed_safely";

interface ExecutionTraceProps {
  plan: PlanStep[];
  isRunning: boolean;
  labels: UiLabels["executionTrace"];
  providerUsed?: "gemini-key-1" | "gemini-key-2" | "groq";
  modelUsed?: string;
  fallbackTriggered?: boolean;
  status?: TraceExecutionStatus;
  failureReason?: string;
  recoverySuggestion?: string;
  canBroadenRetry?: boolean;
  onRetryBroadened?: () => void;
  onEditPrompt?: () => void;
}

function getCompletedCount(steps: ReadonlyArray<PlanStep>): number {
  return steps.filter(
    (step) => step.status === "success" || step.status === "retried"
  ).length;
}

function formatDurationMs(durationMs: number): string {
  if (durationMs < 1000) {
    return `${Math.round(durationMs)}ms`;
  }
  return `${(durationMs / 1000).toFixed(1)}s`;
}

function formatProviderLabel(
  providerUsed: "gemini-key-1" | "gemini-key-2" | "groq" | undefined
): string {
  switch (providerUsed) {
    case "gemini-key-1":
      return "Gemini Key 1";
    case "gemini-key-2":
      return "Gemini Key 2";
    case "groq":
      return "Groq Failover";
    default:
      return "Model Runtime";
  }
}

function StepStatusCircle({
  status,
  stepNumber,
}: {
  status: PlanStepStatus;
  stepNumber: number;
}) {
  switch (status) {
    case "running":
      return (
        <span
          aria-label="Running"
          className="h-7 w-7 rounded-full border border-indigo-600 bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0"
        >
          <Loader2
            className="h-3.5 w-3.5 shrink-0 animate-spin"
            aria-hidden="true"
          />
        </span>
      );
    case "success":
      return (
        <span
          aria-label="Completed"
          className="h-7 w-7 rounded-full border border-slate-200 bg-white text-emerald-600 flex items-center justify-center shrink-0"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        </span>
      );
    case "retried":
      return (
        <span
          aria-label="Completed after retry"
          className="h-7 w-7 rounded-full border border-slate-200 bg-white text-amber-600 flex items-center justify-center shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </span>
      );
    case "failed":
      return (
        <span
          aria-label="Failed"
          className="h-7 w-7 rounded-full border border-rose-200 bg-white text-rose-600 flex items-center justify-center shrink-0"
        >
          <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        </span>
      );
    case "skipped":
      return (
        <span
          aria-label="Skipped"
          className="h-7 w-7 rounded-full border border-slate-200 bg-slate-50 text-slate-400 flex items-center justify-center shrink-0"
        >
          <MinusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        </span>
      );
    case "pending":
    default:
      return (
        <span className="h-7 w-7 rounded-full border border-slate-300 bg-white text-slate-700 flex items-center justify-center text-xs font-semibold tabular-nums shrink-0">
          {stepNumber}
        </span>
      );
  }
}

export function ExecutionTrace({
  plan,
  isRunning,
  labels,
  providerUsed,
  modelUsed,
  fallbackTriggered,
  status = "idle",
  failureReason,
  recoverySuggestion,
  canBroadenRetry = true,
  onRetryBroadened,
  onEditPrompt,
}: ExecutionTraceProps) {
  const completedCount = getCompletedCount(plan);

  return (
    <section
      aria-labelledby="execution-trace-heading"
      className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="execution-trace-heading"
          className="text-base font-semibold text-slate-900 tracking-tight"
        >
          {labels.title}
        </h2>
        <span className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700 tabular-nums shrink-0">
          {completedCount} / {plan.length}
        </span>
      </div>

      {modelUsed ? (
        <div className="mt-3 mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Cpu
              className="h-3.5 w-3.5 text-slate-600 shrink-0"
              aria-hidden="true"
            />
            <span className="font-medium text-slate-800 whitespace-nowrap">
              {formatProviderLabel(providerUsed)}
            </span>
            <span className="text-slate-400" aria-hidden="true">
              •
            </span>
            <span className="font-mono text-[11px] text-slate-600 truncate">
              {modelUsed}
            </span>
          </div>
          {fallbackTriggered ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700 shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              <span>{labels.failoverBadge}</span>
            </span>
          ) : null}
        </div>
      ) : (
        <div className="mt-4" />
      )}

      <ol className="space-y-0">
        {plan.map((step, index) => {
          const isLast = index === plan.length - 1;
          return (
            <li
              key={step.id}
              className={`relative pl-10 ${isLast ? "pb-0" : "pb-5"}`}
            >
              {!isLast ? (
                <span
                  aria-hidden="true"
                  className="absolute left-3.5 top-7 bottom-0 w-px bg-slate-200"
                />
              ) : null}

              <div className="absolute left-0 top-0">
                <StepStatusCircle
                  status={step.status}
                  stepNumber={step.stepNumber}
                />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-900 leading-snug">
                    {step.title}
                  </p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="inline-flex items-center rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {step.toolName}
                    </span>
                    {step.durationMs !== undefined ? (
                      <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                        {formatDurationMs(step.durationMs)}
                      </span>
                    ) : null}
                  </div>
                </div>

                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {step.reason}
                </p>

                {step.detail ? (
                  <p className="text-xs font-medium text-slate-700 mt-1 leading-relaxed">
                    {step.detail}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      {status === "failed_safely" ? (
        <div className="mt-5 rounded-xl border border-slate-200 border-l-4 border-l-amber-500 bg-slate-50 p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="h-4 w-4 text-amber-600 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-semibold text-slate-900">
                {labels.safeFailureTitle}
              </p>
              {failureReason ? (
                <p className="text-xs text-slate-700 leading-relaxed">
                  {failureReason}
                </p>
              ) : null}
              {recoverySuggestion ? (
                <p className="text-xs text-slate-600 leading-relaxed">
                  {recoverySuggestion}
                </p>
              ) : null}
            </div>
          </div>

          {canBroadenRetry && onRetryBroadened ? (
            <button
              type="button"
              disabled={isRunning}
              onClick={onRetryBroadened}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-xs hover:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{labels.retryButton}</span>
            </button>
          ) : onEditPrompt ? (
            <button
              type="button"
              disabled={isRunning}
              onClick={onEditPrompt}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-xs hover:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <Edit3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{labels.editPromptButton}</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
