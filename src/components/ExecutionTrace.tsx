"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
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

function StepDot({ status, stepNumber }: { status: PlanStepStatus; stepNumber: number }) {
  switch (status) {
    case "running":
      return (
        <Loader2
          className="h-3.5 w-3.5 text-[var(--rs-accent)] animate-spin shrink-0"
          aria-label="Running"
        />
      );
    case "success":
      return (
        <CheckCircle2
          className="h-3.5 w-3.5 text-[var(--rs-accent)] shrink-0"
          aria-label="Completed"
        />
      );
    case "retried":
      return (
        <RefreshCw
          className="h-3.5 w-3.5 text-[var(--rs-warning-ink)] shrink-0"
          aria-label="Retried"
        />
      );
    case "failed":
      return (
        <XCircle
          className="h-3.5 w-3.5 text-[var(--rs-error-ink)] shrink-0"
          aria-label="Failed"
        />
      );
    case "skipped":
      return (
        <MinusCircle
          className="h-3.5 w-3.5 text-[var(--rs-ink-subtle)] shrink-0"
          aria-label="Skipped"
        />
      );
    case "pending":
    default:
      return (
        <span className="h-4 w-4 rounded-full border border-[var(--rs-border-strong)] text-[10px] font-mono text-[var(--rs-ink-subtle)] flex items-center justify-center shrink-0 tabular-nums">
          {stepNumber}
        </span>
      );
  }
}

export function ExecutionTrace({
  plan,
  isRunning,
  labels,
  status = "idle",
  failureReason,
  recoverySuggestion,
  canBroadenRetry = true,
  onRetryBroadened,
  onEditPrompt,
}: ExecutionTraceProps) {
  const [manualToggle, setManualToggle] = useState<boolean | null>(null);
  const completedCount = getCompletedCount(plan);

  // Stay expanded automatically while running or on safe failure; compact otherwise
  const isExpanded =
    manualToggle !== null
      ? manualToggle
      : status === "running" || status === "failed_safely";

  return (
    <section
      aria-labelledby="execution-trace-heading"
      className="bg-[var(--rs-surface)] border border-[var(--rs-border)] rounded-xl overflow-hidden"
    >
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={() => setManualToggle(!isExpanded)}
        className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--rs-surface-warm)]/60 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {status === "running" ? (
            <Loader2 className="h-3.5 w-3.5 text-[var(--rs-accent)] animate-spin shrink-0" aria-hidden="true" />
          ) : status === "awaiting_confirmation" ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--rs-accent)] shrink-0" aria-hidden="true" />
          ) : status === "failed_safely" ? (
            <AlertTriangle className="h-3.5 w-3.5 text-[var(--rs-warning-ink)] shrink-0" aria-hidden="true" />
          ) : null}
          <h2
            id="execution-trace-heading"
            className="text-xs font-semibold text-[var(--rs-ink)] truncate"
          >
            {labels.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono text-[11px] font-medium text-[var(--rs-ink-muted)] tabular-nums">
            {completedCount}/{plan.length}
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 text-[var(--rs-ink-subtle)] transition-transform ${
              isExpanded ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </div>
      </button>

      {isExpanded ? (
        <div className="px-5 pb-4 pt-1 border-t border-[var(--rs-border)] space-y-3">
          <ol className="divide-y divide-[var(--rs-border)]">
            {plan.map((step) => {
              const localizedDefault =
                status === "idle"
                  ? labels.defaultSteps.find((item) => item.stepNumber === step.stepNumber)
                  : undefined;
              const displayTitle = localizedDefault?.title ?? step.title;
              const displayStatusLabel = labels.stepStatus[step.status];

              return (
                <li
                  key={step.id}
                  className="py-2.5 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="mt-0.5">
                      <StepDot status={step.status} stepNumber={step.stepNumber} />
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--rs-ink)] leading-snug">
                        {displayTitle}
                      </p>
                      {step.detail ? (
                        <p className="text-[11px] text-[var(--rs-ink-muted)] mt-0.5 leading-snug">
                          {step.detail}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {status !== "idle" ? (
                    <span className="font-mono text-[10px] text-[var(--rs-ink-subtle)] shrink-0 mt-0.5">
                      {displayStatusLabel}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ol>

          {status === "failed_safely" ? (
            <div className="rounded-lg border border-[var(--rs-warning-border)] bg-[var(--rs-warning-bg)] p-3 space-y-2">
              <p className="text-xs font-semibold text-[var(--rs-warning-ink)]">
                {labels.safeFailureTitle}
              </p>
              {failureReason ? (
                <p className="text-xs text-[var(--rs-ink)] leading-snug">
                  {failureReason}
                </p>
              ) : null}
              {recoverySuggestion ? (
                <p className="text-[11px] text-[var(--rs-ink-muted)] leading-snug">
                  {recoverySuggestion}
                </p>
              ) : null}
              {canBroadenRetry && onRetryBroadened ? (
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={onRetryBroadened}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-3 py-1.5 text-xs font-medium text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] disabled:opacity-60"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{labels.retryButton}</span>
                </button>
              ) : onEditPrompt ? (
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={onEditPrompt}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-3 py-1.5 text-xs font-medium text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] disabled:opacity-60"
                >
                  <Edit3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{labels.editPromptButton}</span>
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
