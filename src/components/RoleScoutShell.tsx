"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { z } from "zod";
import { getUiLabels } from "@/lib/i18n/labels";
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
  type UserProfile,
} from "@/lib/schemas/agent";
import {
  appendPastRun,
  clearPastRuns,
  getServerSessionMemorySnapshot,
  getSessionMemorySnapshot,
  markPastRunDispatched,
  saveSessionMemory,
  subscribeSessionMemory,
  type PastRunSummary,
} from "@/lib/storage/memory";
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
import { ProfileMemoryDrawer } from "@/components/ProfileMemoryDrawer";
import { GuideDrawer } from "@/components/GuideDrawer";

const SafeErrorResponseSchema = z.object({
  message: z.string(),
});

const HealthResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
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
  const memory = useSyncExternalStore(
    subscribeSessionMemory,
    getSessionMemorySnapshot,
    getServerSessionMemorySnapshot
  );

  const language = memory.profile.language;
  const tone = memory.profile.tone;

  const promptTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [prompt, setPrompt] = useState<string>("");
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<
    "roles" | "outreach"
  >("roles");
  const [healthStatus, setHealthStatus] = useState<"ok" | "degraded" | null>(
    null
  );

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [optimisticStep, setOptimisticStep] = useState<number>(1);
  const [agentResponse, setAgentResponse] = useState<AgentRunResponse | null>(
    null
  );
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [dispatchResult, setDispatchResult] =
    useState<ConfirmActionResponse | null>(null);
  const [isCancelled, setIsCancelled] = useState<boolean>(false);
  const [isConfirming, setIsConfirming] = useState<boolean>(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function checkHealth(): Promise<void> {
      try {
        const res = await fetch("/api/health", {
          signal: controller.signal,
        });
        if (!res.ok) {
          return;
        }
        const json = (await res.json()) as unknown;
        const parsed = HealthResponseSchema.safeParse(json);
        if (parsed.success) {
          setHealthStatus(parsed.data.status);
        }
      } catch {
        // Ignore aborted or offline health checks
      }
    }

    void checkHealth();
    return () => {
      controller.abort();
    };
  }, []);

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

  const labels = useMemo(() => getUiLabels(language), [language]);

  const handleLanguageChange = useCallback((nextLanguage: LanguageCode) => {
    const latest = getSessionMemorySnapshot();
    saveSessionMemory({
      ...latest,
      profile: {
        ...latest.profile,
        language: nextLanguage,
      },
    });
  }, []);

  const handleToneChange = useCallback((nextTone: OutreachTone) => {
    const latest = getSessionMemorySnapshot();
    saveSessionMemory({
      ...latest,
      profile: {
        ...latest.profile,
        tone: nextTone,
      },
    });
  }, []);

  const executeAgentRun = useCallback(
    async (
      relaxConstraints: boolean,
      overrides?: {
        prompt?: string;
        language?: LanguageCode;
        tone?: OutreachTone;
      }
    ) => {
      const latestMemory = getSessionMemorySnapshot();
      const effectivePrompt = overrides?.prompt ?? prompt;
      const effectiveLanguage =
        overrides?.language ?? latestMemory.profile.language;
      const effectiveTone = overrides?.tone ?? latestMemory.profile.tone;

      setIsRunning(true);
      setOptimisticStep(1);
      setActiveWorkspaceTab("roles");
      setRunError(null);
      setConfirmError(null);
      setDispatchResult(null);
      setIsCancelled(false);
      setActiveRunId(null);

      try {
        const response = await fetch("/api/agent/run", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            prompt: effectivePrompt,
            language: effectiveLanguage,
            tone: effectiveTone,
            relaxConstraints,
            profile: {
              ...latestMemory.profile,
              language: effectiveLanguage,
              tone: effectiveTone,
            },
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

        const data = parsedResult.data;
        setAgentResponse(data);

        const detectedDraftLanguage = data.pendingAction?.drafts[0]?.language;
        if (
          detectedDraftLanguage &&
          detectedDraftLanguage !== effectiveLanguage
        ) {
          handleLanguageChange(detectedDraftLanguage);
        }

        const runId =
          data.pendingAction?.actionId ??
          (typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `run-${Date.now()}`);
        setActiveRunId(runId);

        const topResult = data.results[0];
        const summary: PastRunSummary = {
          id: runId,
          timestamp: new Date().toISOString(),
          prompt: effectivePrompt.trim(),
          language: effectiveLanguage,
          tone: effectiveTone,
          status: data.status,
          resultCount: data.results.length,
          topCompany: topResult?.company ?? null,
          topFitScore: topResult?.fitScore ?? null,
        };

        appendPastRun(getSessionMemorySnapshot(), summary);
      } catch {
        setAgentResponse(null);
        setRunError(
          "Network error while contacting RoleScout AI. Please retry."
        );
      } finally {
        setIsRunning(false);
      }
    },
    [prompt, handleLanguageChange]
  );

  const handlePromptChange = useCallback(
    (nextPrompt: string) => {
      setPrompt(nextPrompt);
      if (/[\u0B80-\u0BFF]/.test(nextPrompt) && language !== "ta") {
        handleLanguageChange("ta");
      } else if (/[\u0900-\u097F]/.test(nextPrompt) && language !== "hi") {
        handleLanguageChange("hi");
      }
    },
    [language, handleLanguageChange]
  );

  const handleApplyPreset = (
    presetPrompt: string,
    presetLanguage?: LanguageCode
  ) => {
    setPrompt(presetPrompt);
    handleLanguageChange(presetLanguage ?? "en");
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
      if (activeRunId) {
        markPastRunDispatched(getSessionMemorySnapshot(), activeRunId);
      }
    } catch {
      setConfirmError(
        "Network error while dispatching sandbox outreach. Please retry."
      );
    } finally {
      setIsConfirming(false);
    }
  };

  const handleSaveProfile = (updatedProfile: UserProfile) => {
    const latest = getSessionMemorySnapshot();
    saveSessionMemory({
      ...latest,
      profile: updatedProfile,
    });
  };

  const handleRerunFromHistory = (run: PastRunSummary) => {
    setPrompt(run.prompt);
    const latest = getSessionMemorySnapshot();
    saveSessionMemory({
      ...latest,
      profile: {
        ...latest.profile,
        language: run.language,
        tone: run.tone,
      },
    });
    setIsProfileOpen(false);
    void executeAgentRun(false, {
      prompt: run.prompt,
      language: run.language,
      tone: run.tone,
    });
  };

  const handleClearHistory = () => {
    clearPastRuns(getSessionMemorySnapshot());
  };

  const handleEditPrompt = () => {
    promptTextareaRef.current?.focus();
    promptTextareaRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const handleSelectGuideExample = (
    examplePrompt: string,
    exampleLanguage: LanguageCode
  ) => {
    setPrompt(examplePrompt);
    handleLanguageChange(exampleLanguage);
    setIsGuideOpen(false);
    promptTextareaRef.current?.focus();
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

  const canBroadenRetry = useMemo<boolean>(() => {
    if (!agentResponse || agentResponse.status !== "failed_safely") {
      return false;
    }
    const step1Failed = agentResponse.plan.some(
      (step) => step.stepNumber === 1 && step.status === "failed"
    );
    const missingKey = agentResponse.failureReason
      ?.toLowerCase()
      .includes("api_key");
    return !step1Failed && !missingKey;
  }, [agentResponse]);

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
        onLanguageChange={handleLanguageChange}
        skillCount={memory.profile.skills.length}
        healthStatus={healthStatus}
        labels={labels.header}
        onOpenGuide={() => setIsGuideOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
      />

      <main className="max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-6 flex-1 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-6">
            <RequestForm
              prompt={prompt}
              onPromptChange={handlePromptChange}
              tone={tone}
              onToneChange={handleToneChange}
              labels={labels.requestForm}
              textareaRef={promptTextareaRef}
              onApplyPreset={handleApplyPreset}
              onSubmitRequest={() => void executeAgentRun(false)}
              isSubmitting={isRunning}
            />
            <ExecutionTrace
              plan={displayedPlan}
              isRunning={isRunning}
              labels={labels.executionTrace}
              status={traceStatus}
              failureReason={agentResponse?.failureReason}
              recoverySuggestion={agentResponse?.recoverySuggestion}
              canBroadenRetry={canBroadenRetry}
              onRetryBroadened={() => void executeAgentRun(true)}
              onEditPrompt={handleEditPrompt}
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
              userName={memory.profile.name}
              labels={labels}
              activeTab={activeWorkspaceTab}
              onTabChange={setActiveWorkspaceTab}
              canBroadenRetry={canBroadenRetry}
              onConfirmOutreach={handleConfirmOutreach}
              onCancelOutreach={() => setIsCancelled(true)}
              onRetry={() => void executeAgentRun(false)}
              onRetryBroadened={() => void executeAgentRun(true)}
              onEditPrompt={handleEditPrompt}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  healthStatus === "ok"
                    ? "bg-emerald-500"
                    : healthStatus === "degraded"
                      ? "bg-amber-500"
                      : "bg-slate-400"
                }`}
              />
              <span>RoleScout AI</span>
            </span>
            <span>{labels.footer.trustedSources}</span>
            <span className="hidden md:inline text-slate-300" aria-hidden="true">
              •
            </span>
            <span>{labels.footer.freshWindow}</span>
            <span className="hidden md:inline text-slate-300" aria-hidden="true">
              •
            </span>
            <span>{labels.footer.approvalRequired}</span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setIsGuideOpen(true)}
              className="font-medium text-slate-700 hover:text-indigo-600 transition-colors"
            >
              {labels.footer.guideLink}
            </button>
            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              className="font-medium text-slate-700 hover:text-indigo-600 transition-colors"
            >
              {labels.footer.profileLink}
            </button>
          </div>
        </div>
      </footer>

      {isGuideOpen ? (
        <GuideDrawer
          labels={labels.guideDrawer}
          onSelectExample={handleSelectGuideExample}
          onClose={() => setIsGuideOpen(false)}
        />
      ) : null}

      {isProfileOpen ? (
        <ProfileMemoryDrawer
          profile={memory.profile}
          pastRuns={memory.pastRuns}
          currentLanguage={language}
          currentTone={tone}
          labels={labels.profileDrawer}
          toneLabels={labels.requestForm.tones}
          onLanguageChange={handleLanguageChange}
          onToneChange={handleToneChange}
          onSaveProfile={handleSaveProfile}
          onRerun={handleRerunFromHistory}
          onClearHistory={handleClearHistory}
          onClose={() => setIsProfileOpen(false)}
        />
      ) : null}
    </div>
  );
}
