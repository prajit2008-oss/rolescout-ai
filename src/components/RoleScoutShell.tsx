"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { UserCheck, X } from "lucide-react";
import { z } from "zod";
import {
  AgentRunResponseSchema,
  ConfirmActionResponseSchema,
  DEFAULT_BLUEPRINT_PLAN,
  type AgentRunResponse,
  type ConfirmActionResponse,
  type LanguageCode,
  type OutreachDraft,
  type OutreachTone,
  type PlanStep,
} from "@/lib/schemas/agent";
import { Header } from "@/components/Header";
import { RequestForm } from "@/components/RequestForm";
import {
  ExecutionTrace,
  type TraceExecutionStatus,
} from "@/components/ExecutionTrace";
import {
  ResultsWorkspace,
  type WorkspaceViewState,
} from "@/components/ResultsWorkspace";

const SafeErrorResponseSchema = z.object({
  message: z.string(),
});

function buildOptimisticRunningPlan(activeStepNumber: number): PlanStep[] {
  return DEFAULT_BLUEPRINT_PLAN.map((step) => {
    if (step.stepNumber < activeStepNumber) {
      return { ...step, status: "success" };
    }
    if (step.stepNumber === activeStepNumber) {
      return { ...step, status: "running" };
    }
    return { ...step, status: "pending" };
  });
}

export function RoleScoutShell() {
  const [prompt, setPrompt] = useState<string>("");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [tone, setTone] = useState<OutreachTone>("concise");
  const [showProfileNotice, setShowProfileNotice] = useState<boolean>(false);

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [optimisticStep, setOptimisticStep] = useState<number>(1);
  const [agentResponse, setAgentResponse] = useState<AgentRunResponse | null>(
    null
  );
  const [dispatchResult, setDispatchResult] =
    useState<ConfirmActionResponse | null>(null);
  const [isCancelled, setIsCancelled] = useState<boolean>(false);
  const [isConfirming, setIsConfirming] = useState<boolean>(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const intervalId = setInterval(() => {
      setOptimisticStep((previous) => (previous < 4 ? previous + 1 : previous));
    }, 2200);

    return () => {
      clearInterval(intervalId);
    };
  }, [isRunning]);

  const executeAgentRun = useCallback(
    async (relaxConstraints: boolean) => {
      setIsRunning(true);
      setOptimisticStep(1);
      setRunError(null);
      setConfirmError(null);
      setDispatchResult(null);
      setIsCancelled(false);

      try {
        const response = await fetch("/api/agent/run", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            prompt,
            language,
            tone,
            relaxConstraints,
          }),
        });

        const rawJson = (await response.json()) as unknown;

        if (!response.ok) {
          const parsedErr = SafeErrorResponseSchema.safeParse(rawJson);
          setAgentResponse(null);
          setRunError(
            parsedErr.success
              ? parsedErr.data.message
              : `Request failed with status ${response.status}.`
          );
          return;
        }

        const parsedResult = AgentRunResponseSchema.safeParse(rawJson);
        if (!parsedResult.success) {
          setAgentResponse(null);
          setRunError("Received an unexpected response format from server.");
          return;
        }

        setAgentResponse(parsedResult.data);
      } catch {
        setAgentResponse(null);
        setRunError(
          "Network error while contacting RoleScout AI. Please retry."
        );
      } finally {
        setIsRunning(false);
      }
    },
    [prompt, language, tone]
  );

  const handleApplyPreset = (
    presetPrompt: string,
    presetLanguage?: LanguageCode
  ) => {
    setPrompt(presetPrompt);
    if (presetLanguage) {
      setLanguage(presetLanguage);
    }
  };

  const handleConfirmOutreach = async (editedDrafts: OutreachDraft[]) => {
    if (!agentResponse?.pendingAction) {
      return;
    }

    setIsConfirming(true);
    setConfirmError(null);

    try {
      const response = await fetch("/api/agent/confirm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pendingAction: agentResponse.pendingAction,
          editedDrafts,
        }),
      });

      const rawJson = (await response.json()) as unknown;

      if (!response.ok) {
        const parsedErr = SafeErrorResponseSchema.safeParse(rawJson);
        setConfirmError(
          parsedErr.success
            ? parsedErr.data.message
            : `Confirmation failed with status ${response.status}.`
        );
        return;
      }

      const parsedReceipt = ConfirmActionResponseSchema.safeParse(rawJson);
      if (!parsedReceipt.success) {
        setConfirmError(
          "Received an unexpected confirmation receipt from server."
        );
        return;
      }

      setDispatchResult(parsedReceipt.data);
    } catch {
      setConfirmError(
        "Network error while dispatching sandbox outreach. Please retry."
      );
    } finally {
      setIsConfirming(false);
    }
  };

  const displayedPlan = useMemo<PlanStep[]>(() => {
    if (isRunning) {
      return buildOptimisticRunningPlan(optimisticStep);
    }
    if (agentResponse) {
      return agentResponse.plan;
    }
    return DEFAULT_BLUEPRINT_PLAN;
  }, [isRunning, optimisticStep, agentResponse]);

  const traceStatus: TraceExecutionStatus = isRunning
    ? "running"
    : agentResponse?.status === "awaiting_confirmation"
      ? "awaiting_confirmation"
      : agentResponse?.status === "failed_safely"
        ? "failed_safely"
        : "idle";

  const workspaceViewState: WorkspaceViewState = isRunning
    ? "loading"
    : runError
      ? "error"
      : agentResponse?.status === "failed_safely"
        ? "failed_safely"
        : agentResponse?.status === "awaiting_confirmation"
          ? "ready"
          : "idle";

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        language={language}
        onLanguageChange={setLanguage}
        showProfileNotice={showProfileNotice}
        onToggleProfileNotice={() =>
          setShowProfileNotice((previous) => !previous)
        }
      />

      <main className="max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-6 flex-1 space-y-6">
        {showProfileNotice ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-xs"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <UserCheck
                className="h-4 w-4 text-indigo-600 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <p className="leading-snug">
                <span className="font-medium text-slate-900">
                  Profile &amp; Memory Drawer:
                </span>{" "}
                Candidate profile persistence (skills, preferred locations, and
                default outreach preferences) connects in Stage 5.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowProfileNotice(false)}
              aria-label="Close profile notice"
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-6">
            <RequestForm
              prompt={prompt}
              onPromptChange={setPrompt}
              tone={tone}
              onToneChange={setTone}
              onApplyPreset={handleApplyPreset}
              onSubmitRequest={() => void executeAgentRun(false)}
              isSubmitting={isRunning}
            />
            <ExecutionTrace
              plan={displayedPlan}
              isRunning={isRunning}
              providerUsed={isRunning ? undefined : agentResponse?.providerUsed}
              modelUsed={isRunning ? undefined : agentResponse?.modelUsed}
              fallbackTriggered={
                isRunning ? undefined : agentResponse?.fallbackTriggered
              }
              status={traceStatus}
              failureReason={agentResponse?.failureReason}
              recoverySuggestion={agentResponse?.recoverySuggestion}
              onRetryBroadened={() => void executeAgentRun(true)}
            />
          </div>

          <div className="lg:col-span-7">
            <ResultsWorkspace
              viewState={workspaceViewState}
              agentResponse={agentResponse}
              errorMessage={runError}
              dispatchResult={dispatchResult}
              isCancelled={isCancelled}
              isConfirming={isConfirming}
              confirmError={confirmError}
              onConfirmOutreach={handleConfirmOutreach}
              onCancelOutreach={() => setIsCancelled(true)}
              onRetry={() => void executeAgentRun(false)}
              onRetryBroadened={() => void executeAgentRun(true)}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
