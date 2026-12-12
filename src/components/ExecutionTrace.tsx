"use client";

import { Check, Loader2, Minus, RotateCw, X } from "lucide-react";
import type { PlanStep, PlanStepStatus } from "@/lib/schemas/agent";

interface ExecutionTraceProps {
  steps: ReadonlyArray<PlanStep>;
}

function getCompletedCount(steps: ReadonlyArray<PlanStep>): number {
  return steps.filter(
    (step) => step.status === "success" || step.status === "retried"
  ).length;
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
          className="h-7 w-7 rounded-full border border-indigo-400 bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0"
        >
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
        </span>
      );
    case "success":
      return (
        <span
          aria-label="Completed"
          className="h-7 w-7 rounded-full border border-emerald-300 bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0"
        >
          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </span>
      );
    case "retried":
      return (
        <span
          aria-label="Completed after retry"
          className="h-7 w-7 rounded-full border border-amber-300 bg-amber-50 text-amber-700 flex items-center justify-center shrink-0"
        >
          <RotateCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </span>
      );
    case "failed":
      return (
        <span
          aria-label="Failed"
          className="h-7 w-7 rounded-full border border-rose-300 bg-rose-50 text-rose-700 flex items-center justify-center shrink-0"
        >
          <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </span>
      );
    case "skipped":
      return (
        <span
          aria-label="Skipped"
          className="h-7 w-7 rounded-full border border-slate-200 bg-slate-100 text-slate-400 flex items-center justify-center shrink-0"
        >
          <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </span>
      );
    case "pending":
    default:
      return (
        <span className="h-7 w-7 rounded-full border border-slate-300 bg-white text-slate-600 flex items-center justify-center text-xs font-semibold tabular-nums shrink-0">
          {stepNumber}
        </span>
      );
  }
}

export function ExecutionTrace({ steps }: ExecutionTraceProps) {
  const completedCount = getCompletedCount(steps);

  return (
    <section
      aria-labelledby="execution-trace-heading"
      className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3 mb-5">
        <h2
          id="execution-trace-heading"
          className="text-base font-semibold text-slate-900 tracking-tight"
        >
          Execution Plan &amp; Live Trace
        </h2>
        <span className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700 tabular-nums shrink-0">
          {completedCount} / {steps.length}
        </span>
      </div>

      <ol className="space-y-0">
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;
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
                        {step.durationMs} ms
                      </span>
                    ) : null}
                  </div>
                </div>

                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {step.reason}
                </p>

                {step.detail ? (
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {step.detail}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
