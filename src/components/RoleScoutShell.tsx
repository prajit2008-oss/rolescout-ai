"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AlertCircle,
  BookOpen,
  Briefcase,
  Compass,
  LayoutDashboard,
  Sparkles,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { z } from "zod";
import type { StoredSearchRun, StorageDriverMode } from "@/lib/db/repository";
import { getUiLabels } from "@/lib/i18n/labels";
import {
  AgentRunResponseSchema,
  AuditTrailEntrySchema,
  ConfirmActionResponseSchema,
  DEFAULT_BLUEPRINT_PLAN,
  PlanStepSchema,
  RoleResultSchema,
  TrackedApplicationSchema,
  UserProfileSchema,
  type AgentRunResponse,
  type AuditTrailEntry,
  type ConfirmActionResponse,
  type LanguageCode,
  type OutreachDraft,
  type OutreachTone,
  type PlanStep,
  type RoleResult,
  type TrackedApplication,
  type UpdateApplicationInput,
  type UserProfile,
  type WorkArrangement,
} from "@/lib/schemas/agent";
import {
  appendPastRun,
  clearPastRuns,
  deleteWatchlistRule,
  getServerSessionMemorySnapshot,
  getSessionMemorySnapshot,
  markPastRunDispatched,
  recordSeenRoleUrls,
  saveActiveResumeText,
  saveSessionMemory,
  saveWatchlistRule,
  setActiveMemoryNamespace,
  subscribeSessionMemory,
  type PastRunSummary,
  type WatchlistRule,
} from "@/lib/storage/memory";
import { ApplicationTrackerPanel } from "@/components/ApplicationTrackerPanel";
import type { AuthSessionSummary } from "@/components/AuthGate";
import { CareerAssistantPanel } from "@/components/CareerAssistantPanel";
import { DashboardPanel } from "@/components/DashboardPanel";
import {
  ExecutionTrace,
  type TraceExecutionStatus,
} from "@/components/ExecutionTrace";
import { GuideDrawer } from "@/components/GuideDrawer";
import { Header } from "@/components/Header";
import { PanelErrorBoundary } from "@/components/PanelErrorBoundary";
import { ProfileMemoryDrawer } from "@/components/ProfileMemoryDrawer";
import { ProofOfWorkModal } from "@/components/ProofOfWorkModal";
import { RequestForm } from "@/components/RequestForm";
import { ResumeTailorModal } from "@/components/ResumeTailorModal";
import { SampleResumeModal } from "@/components/SampleResumeModal";
import {
  SAMPLE_RESUME_TEXT,
  SAMPLE_STUDENT_PROFILE,
  type ParsedResumeProfile,
} from "@/lib/skills/resumeParser";
import {
  ResultsWorkspace,
  type WorkspaceViewState,
} from "@/components/ResultsWorkspace";

type MainWorkspaceTab = "discover" | "dashboard" | "tracker" | "assistant";

const SafeErrorResponseSchema = z.object({
  message: z.string(),
});

const StreamProgressSchema = z.object({
  plan: z.array(PlanStepSchema),
  activeStep: z.number(),
});

const HealthResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  storageMode: z.enum(["supabase", "postgres", "local-file"]).optional(),
});

const WorkspaceApiResponseSchema = z.object({
  storageMode: z.enum(["supabase", "postgres", "local-file"]),
  profile: UserProfileSchema,
  applications: z.array(TrackedApplicationSchema),
  searchRuns: z.array(
    z.object({
      id: z.string(),
      timestamp: z.string(),
      prompt: z.string(),
      language: z.enum(["en", "ta", "hi"]),
      tone: z.enum(["concise", "warm", "direct"]),
      status: z.string(),
      resultCount: z.number().int().nonnegative(),
      topCompany: z.string().nullable(),
      topFitScore: z.number().nullable(),
    })
  ),
  auditLogs: z.array(AuditTrailEntrySchema),
  discoveredCount: z.number().int().nonnegative(),
  recentOpportunities: z.array(RoleResultSchema).default([]),
});

function toPastRunSummaryStatus(status: string): PastRunSummary["status"] {
  if (status === "dispatched") {
    return "dispatched";
  }
  if (status === "failed_safely") {
    return "failed_safely";
  }
  return "awaiting_confirmation";
}

const SingleApplicationResponseSchema = z.object({
  application: TrackedApplicationSchema,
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

export interface RoleScoutShellProps {
  authSession: AuthSessionSummary;
  onSignOut: () => void;
  onOpenUpgradeAccount: () => void;
  onSessionExpired: () => void;
}

export function RoleScoutShell({
  authSession,
  onSignOut,
  onOpenUpgradeAccount,
  onSessionExpired,
}: RoleScoutShellProps) {
  useEffect(() => {
    setActiveMemoryNamespace(authSession.userId ?? null);
  }, [authSession.userId]);

  const memory = useSyncExternalStore(
    subscribeSessionMemory,
    getSessionMemorySnapshot,
    getServerSessionMemorySnapshot
  );

  const language = memory.profile.language;
  const tone = memory.profile.tone;

  const promptTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [mainTab, setMainTab] = useState<MainWorkspaceTab>("discover");
  const [prompt, setPrompt] = useState<string>("");
  const [workArrangement, setWorkArrangement] = useState<WorkArrangement>("any");
  const [experienceLevel, setExperienceLevel] = useState<
    "any" | "internship" | "entry_level"
  >("any");
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [isSampleResumeOpen, setIsSampleResumeOpen] = useState<boolean>(false);
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<
    "roles" | "outreach"
  >("roles");
  const [healthStatus, setHealthStatus] = useState<"ok" | "degraded" | null>(
    null
  );

  // Server-backed workspace state
  const [storageMode, setStorageMode] =
    useState<StorageDriverMode>("local-file");
  const [applications, setApplications] = useState<TrackedApplication[]>([]);
  const [searchRuns, setSearchRuns] = useState<StoredSearchRun[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditTrailEntry[]>([]);
  const [discoveredCount, setDiscoveredCount] = useState<number>(0);
  const [recentOpportunities, setRecentOpportunities] = useState<RoleResult[]>(
    []
  );
  const [assistantRoleId, setAssistantRoleId] = useState<string | null>(null);
  const [proofOfWorkRole, setProofOfWorkRole] = useState<RoleResult | null>(null);
  const [resumeTailorRole, setResumeTailorRole] = useState<RoleResult | null>(null);
  const [newRoleUrls, setNewRoleUrls] = useState<Set<string>>(() => new Set());

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [optimisticStep, setOptimisticStep] = useState<number>(1);
  const [liveStreamPlan, setLiveStreamPlan] = useState<PlanStep[] | null>(null);
  const [agentResponse, setAgentResponse] = useState<AgentRunResponse | null>(
    null
  );
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [dispatchResult, setDispatchResult] =
    useState<ConfirmActionResponse | null>(null);
  const [isCancelled, setIsCancelled] = useState<boolean>(false);
  const [isConfirming, setIsConfirming] = useState<boolean>(false);
  const [isAutoTracked, setIsAutoTracked] = useState<boolean>(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [lastRunFingerprint, setLastRunFingerprint] = useState<string | null>(null);

  const refreshServerWorkspace = useCallback(async () => {
    const fetchOnce = async (): Promise<Response> => fetch("/api/workspace");
    try {
      let res: Response;
      try {
        res = await fetchOnce();
      } catch {
        // Retry once after brief pause for transient ERR_CONNECTION_RESET after SSE streams
        await new Promise((resolve) => setTimeout(resolve, 600));
        res = await fetchOnce();
      }
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      if (!res.ok) {
        return;
      }
      const json = (await res.json()) as unknown;
      const parsed = WorkspaceApiResponseSchema.safeParse(json);
      if (!parsed.success) {
        return;
      }

      setStorageMode(parsed.data.storageMode);
      setApplications(parsed.data.applications);
      setSearchRuns(parsed.data.searchRuns);
      setAuditLogs(parsed.data.auditLogs);
      setDiscoveredCount(parsed.data.discoveredCount);
      setRecentOpportunities(parsed.data.recentOpportunities);
    } catch {
      // Ignore offline workspace refresh after retry
    }
  }, [onSessionExpired]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadInitial(): Promise<void> {
      try {
        const [healthRes, wsRes] = await Promise.all([
          fetch("/api/health", { signal: controller.signal }),
          fetch("/api/workspace", { signal: controller.signal }),
        ]);

        if (healthRes.ok) {
          const healthJson = (await healthRes.json()) as unknown;
          const parsedHealth = HealthResponseSchema.safeParse(healthJson);
          if (parsedHealth.success) {
            setHealthStatus(parsedHealth.data.status);
          }
        }

        if (wsRes.status === 401) {
          onSessionExpired();
          return;
        }

        if (wsRes.ok) {
          const wsJson = (await wsRes.json()) as unknown;
          const parsedWs = WorkspaceApiResponseSchema.safeParse(wsJson);
          if (parsedWs.success) {
            setStorageMode(parsedWs.data.storageMode);
            setApplications(parsedWs.data.applications);
            setSearchRuns(parsedWs.data.searchRuns);
            setAuditLogs(parsedWs.data.auditLogs);
            setDiscoveredCount(parsedWs.data.discoveredCount);
            setRecentOpportunities(parsedWs.data.recentOpportunities);

            const currentMem = getSessionMemorySnapshot();
            const serverRuns: PastRunSummary[] = parsedWs.data.searchRuns
              .slice(0, 10)
              .map((run) => ({
                id: run.id,
                timestamp: run.timestamp,
                prompt: run.prompt,
                language: run.language,
                tone: run.tone,
                status: toPastRunSummaryStatus(run.status),
                resultCount: run.resultCount,
                topCompany: run.topCompany,
                topFitScore: run.topFitScore,
              }));

            const shouldAdoptProfile =
              parsedWs.data.profile.name.trim().length > 0 ||
              parsedWs.data.profile.skills.length > 0 ||
              parsedWs.data.storageMode === "supabase";

            if (shouldAdoptProfile || serverRuns.length > 0) {
              saveSessionMemory({
                profile: shouldAdoptProfile
                  ? parsedWs.data.profile
                  : currentMem.profile,
                pastRuns:
                  serverRuns.length > 0 ? serverRuns : currentMem.pastRuns,
              });
            }
          }
        }
      } catch {
        // Ignore aborted initial requests
      }
    }

    void loadInitial();
    return () => {
      controller.abort();
    };
  }, [onSessionExpired]);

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

  const persistProfileToServer = useCallback(
    (updatedProfile: UserProfile) => {
      void fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedProfile),
      })
        .then((res) => {
          if (res.status === 401) {
            onSessionExpired();
            return;
          }
          if (!res.ok) {
            setActionError(
              "Could not sync your profile update to the server. Changes remain saved locally in this browser."
            );
          }
        })
        .catch(() => {
          setActionError(
            "Network issue while saving your profile. Changes remain saved locally in this browser."
          );
        });
    },
    [onSessionExpired]
  );

  const handleLanguageChange = useCallback(
    (nextLanguage: LanguageCode) => {
      const latest = getSessionMemorySnapshot();
      const updatedProfile: UserProfile = {
        ...latest.profile,
        language: nextLanguage,
      };
      saveSessionMemory({
        ...latest,
        profile: updatedProfile,
      });
      persistProfileToServer(updatedProfile);
    },
    [persistProfileToServer]
  );

  const handleToneChange = useCallback(
    (nextTone: OutreachTone) => {
      const latest = getSessionMemorySnapshot();
      const updatedProfile: UserProfile = {
        ...latest.profile,
        tone: nextTone,
      };
      saveSessionMemory({
        ...latest,
        profile: updatedProfile,
      });
      persistProfileToServer(updatedProfile);
    },
    [persistProfileToServer]
  );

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

      setMainTab("discover");
      setIsRunning(true);
      setOptimisticStep(1);
      setLiveStreamPlan(null);
      setActiveWorkspaceTab("roles");
      setRunError(null);
      setConfirmError(null);
      setActionError(null);
      setDispatchResult(null);
      setIsAutoTracked(false);
      setIsCancelled(false);
      setActiveRunId(null);

      const abortController = new AbortController();
      const timeoutId = setTimeout(() => {
        abortController.abort();
      }, 65000);

      try {
        const response = await fetch("/api/agent/run", {
          method: "POST",
          signal: abortController.signal,
          headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream, application/json",
          },
          body: JSON.stringify({
            prompt: effectivePrompt,
            language: effectiveLanguage,
            tone: effectiveTone,
            workArrangement,
            experienceLevel,
            relaxConstraints,
            profile: {
              ...latestMemory.profile,
              language: effectiveLanguage,
              tone: effectiveTone,
            },
          }),
        });

        if (response.status === 401) {
          onSessionExpired();
          return;
        }

        const contentType = response.headers.get("content-type") ?? "";
        let rawJson: unknown = null;

        if (response.ok && contentType.includes("text/event-stream") && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let completePayload: unknown = null;
          let streamErrorPayload: unknown = null;

          const processEventBlock = (block: string) => {
            const trimmed = block.trim();
            if (!trimmed) {
              return;
            }
            let eventName = "message";
            const dataLines: string[] = [];
            for (const rawLine of trimmed.split("\n")) {
              const line = rawLine.replace(/\r$/, "");
              if (line.startsWith("event:")) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith("data:")) {
                dataLines.push(line.slice(5).trim());
              }
            }
            if (dataLines.length === 0) {
              return;
            }
            try {
              const parsedJson = JSON.parse(dataLines.join("\n")) as unknown;
              if (eventName === "progress") {
                const parsedProgress = StreamProgressSchema.safeParse(parsedJson);
                if (parsedProgress.success) {
                  setLiveStreamPlan(parsedProgress.data.plan);
                }
              } else if (eventName === "complete") {
                completePayload = parsedJson;
              } else if (eventName === "error") {
                streamErrorPayload = parsedJson;
              }
            } catch {
              // Ignore malformed incremental SSE line
            }
          };

          while (true) {
            const { value, done } = await reader.read();
            if (value) {
              buffer += decoder.decode(value, { stream: !done });
              const normalized = buffer.replace(/\r\n/g, "\n");
              const parts = normalized.split("\n\n");
              buffer = parts.pop() ?? "";
              for (const part of parts) {
                processEventBlock(part);
              }
            }
            if (done) {
              if (buffer.trim()) {
                processEventBlock(buffer.replace(/\r\n/g, "\n"));
              }
              break;
            }
          }

          if (streamErrorPayload && !completePayload) {
            const parsedErr = SafeErrorResponseSchema.safeParse(streamErrorPayload);
            setAgentResponse(null);
            setRunError(
              parsedErr.success
                ? parsedErr.data.message
                : "RoleScout AI encountered an error during execution."
            );
            return;
          }

          rawJson = completePayload;
        } else {
          rawJson = (await response.json()) as unknown;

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
        }

        const parsedResult = AgentRunResponseSchema.safeParse(rawJson);
        if (!parsedResult.success) {
          setAgentResponse(null);
          setRunError("Received an unexpected response format from server.");
          return;
        }

        const data = parsedResult.data;
        setAgentResponse(data);
        setLastRunFingerprint(
          JSON.stringify({
            p: effectivePrompt.trim(),
            w: workArrangement,
            e: experienceLevel,
            s: [...latestMemory.profile.skills].sort(),
          })
        );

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
          status:
            data.status === "needs_clarification"
              ? "failed_safely"
              : data.status,
          resultCount: data.results.length,
          topCompany: topResult?.company ?? null,
          topFitScore: topResult?.fitScore ?? null,
        };

        const withNewUpdated = appendPastRun(getSessionMemorySnapshot(), summary);
        if (data.results.length > 0) {
          const { updated: seenUpdated, newUrls } = recordSeenRoleUrls(
            withNewUpdated,
            data.results.map((r) => r.sourceUrl)
          );
          setNewRoleUrls(newUrls);

          const matchingWatch = (seenUpdated.watchlist ?? []).find(
            (w) => w.prompt.trim().toLowerCase() === effectivePrompt.trim().toLowerCase()
          );
          if (matchingWatch) {
            saveWatchlistRule(seenUpdated, {
              ...matchingWatch,
              lastRunAt: new Date().toISOString(),
              lastNewCount: newUrls.size,
            });
          }
        }
        void refreshServerWorkspace();
      } catch (err: unknown) {
        setAgentResponse(null);
        const isTimeoutAbort =
          err instanceof Error && err.name === "AbortError";
        setRunError(
          isTimeoutAbort
            ? "The search request timed out after 65 seconds. Please retry with a slightly narrower query."
            : "Network error while contacting RoleScout AI. Please retry."
        );
      } finally {
        clearTimeout(timeoutId);
        setIsRunning(false);
        setLiveStreamPlan(null);
      }
    },
    [
      prompt,
      workArrangement,
      experienceLevel,
      handleLanguageChange,
      refreshServerWorkspace,
      onSessionExpired,
    ]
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

  const handleMarkAppliedFromReceipt = useCallback(
    async (previews: ConfirmActionResponse["previews"]) => {
      if (!agentResponse?.results) {
        return;
      }
      const followUp = new Date();
      followUp.setDate(followUp.getDate() + 4);
      const followUpIsoDate = followUp.toISOString().slice(0, 10);

      for (let idx = 0; idx < previews.length; idx += 1) {
        const preview = previews[idx];
        if (!preview) {
          continue;
        }
        const previewCompanyLower = preview.company.trim().toLowerCase();
        const matchingRole =
          agentResponse.results.find(
            (r) => r.company.trim().toLowerCase() === previewCompanyLower
          ) ?? agentResponse.results[idx];

        if (!matchingRole) {
          continue;
        }

        const res = await fetch("/api/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roleId: matchingRole.id,
            company: matchingRole.company,
            roleTitle: matchingRole.roleTitle,
            location: matchingRole.location,
            workArrangement: matchingRole.workArrangement ?? "unspecified",
            sourceUrl: matchingRole.sourceUrl,
            sourceBadge: matchingRole.sourceBadge,
            postedLabel: matchingRole.postedLabel,
            fitScore: matchingRole.fitScore,
            githubOrg: matchingRole.githubOrg,
            githubVerified: matchingRole.githubVerified,
            matchedSkills: matchingRole.matchedSkills,
            missingSkills: matchingRole.missingSkills,
            status: "applied",
            notes: `Outreach approved & sent to Sandbox (${preview.subject ?? "Applied"})`,
            followUpDate: followUpIsoDate,
          }),
        });
        if (res.ok) {
          const json = (await res.json()) as unknown;
          const parsed = SingleApplicationResponseSchema.safeParse(json);
          if (parsed.success) {
            setApplications((prev) => {
              const filtered = prev.filter(
                (item) => item.id !== parsed.data.application.id
              );
              return [parsed.data.application, ...filtered];
            });
          }
        }
      }
      setIsAutoTracked(true);
    },
    [agentResponse]
  );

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

      if (response.status === 401) {
        onSessionExpired();
        return;
      }

      const rawJson = (await response.json()) as unknown;

      if (!response.ok) {
        const parsedErr = SafeErrorResponseSchema.safeParse(rawJson);
        setConfirmError(
          parsedErr.success
            ? parsedErr.data.message
            : `Confirmation failed with status ${response.status}.`
        );
        void refreshServerWorkspace();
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
      await handleMarkAppliedFromReceipt(parsedReceipt.data.previews);
      if (activeRunId) {
        markPastRunDispatched(getSessionMemorySnapshot(), activeRunId);
      }
      void refreshServerWorkspace();
    } catch {
      setConfirmError(
        "Network error while dispatching sandbox outreach. Please retry."
      );
    } finally {
      setIsConfirming(false);
    }
  };

  const handleTrackRole = async (role: RoleResult) => {
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roleId: role.id,
        company: role.company,
        roleTitle: role.roleTitle,
        location: role.location,
        workArrangement: role.workArrangement ?? "unspecified",
        sourceUrl: role.sourceUrl,
        sourceBadge: role.sourceBadge,
        postedLabel: role.postedLabel,
        fitScore: role.fitScore,
        githubOrg: role.githubOrg,
        githubVerified: role.githubVerified,
        matchedSkills: role.matchedSkills,
        missingSkills: role.missingSkills,
        status: "saved",
      }),
    });
    if (res.status === 401) {
      onSessionExpired();
      return;
    }
    if (!res.ok) {
      setActionError("Could not save this role to your Application Tracker. Please try again.");
      return;
    }
    setActionError(null);
    const json = (await res.json()) as unknown;
    const parsed = SingleApplicationResponseSchema.safeParse(json);
    if (parsed.success) {
      setApplications((prev) => {
        const filtered = prev.filter(
          (item) => item.id !== parsed.data.application.id
        );
        return [parsed.data.application, ...filtered];
      });
    }
  };

  const handleUpdateApplication = async (
    id: string,
    patch: UpdateApplicationInput
  ) => {
    const res = await fetch(`/api/applications/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.status === 401) {
      onSessionExpired();
      return;
    }
    if (!res.ok) {
      setActionError("Could not update this application. Please retry.");
      return;
    }
    setActionError(null);
    const json = (await res.json()) as unknown;
    const parsed = SingleApplicationResponseSchema.safeParse(json);
    if (parsed.success) {
      setApplications((prev) =>
        prev.map((item) =>
          item.id === id ? parsed.data.application : item
        )
      );
    }
  };

  const handleDeleteApplication = async (id: string) => {
    const res = await fetch(`/api/applications/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.status === 401) {
      onSessionExpired();
      return;
    }
    if (!res.ok) {
      setActionError("Could not delete this application right now. Please retry.");
      return;
    }
    setActionError(null);
    setApplications((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveProfile = (updatedProfile: UserProfile) => {
    const latest = getSessionMemorySnapshot();
    saveSessionMemory({
      ...latest,
      profile: updatedProfile,
    });
    persistProfileToServer(updatedProfile);
  };

  const handleLoadSampleProfile = useCallback(() => {
    const latest = getSessionMemorySnapshot();
    const updatedProfile: UserProfile = {
      ...SAMPLE_STUDENT_PROFILE,
      language: latest.profile.language,
      tone: latest.profile.tone,
    };
    saveSessionMemory({
      ...latest,
      profile: updatedProfile,
      activeResumeText: SAMPLE_RESUME_TEXT,
    });
    persistProfileToServer(updatedProfile);
  }, [persistProfileToServer]);

  const handleSaveWatchlistRule = useCallback((rawPrompt: string) => {
    const trimmed = rawPrompt.trim();
    if (trimmed.length < 5) return;
    const latest = getSessionMemorySnapshot();
    const shortLabel =
      trimmed.length <= 36 ? trimmed : `${trimmed.slice(0, 33).trimEnd()}...`;
    saveWatchlistRule(latest, {
      id: `watch-${Date.now()}`,
      label: shortLabel,
      prompt: trimmed,
      language: latest.profile.language,
      lastRunAt: null,
      lastNewCount: 0,
    });
  }, []);

  const handleRunWatchlistRule = useCallback(
    (rule: WatchlistRule) => {
      setPrompt(rule.prompt);
      void executeAgentRun(false, {
        prompt: rule.prompt,
        language: rule.language,
      });
    },
    [executeAgentRun]
  );

  const handleDeleteWatchlistRule = useCallback((ruleId: string) => {
    deleteWatchlistRule(getSessionMemorySnapshot(), ruleId);
  }, []);

  const handleUpdateResumeText = useCallback((text: string) => {
    saveActiveResumeText(getSessionMemorySnapshot(), text);
  }, []);

  const handleApplyParsedResume = useCallback(
    (parsed: ParsedResumeProfile, _fileName: string, rawText?: string): number => {
      const latest = getSessionMemorySnapshot();
      const existingLower = new Set(
        latest.profile.skills.map((s) => s.toLowerCase())
      );
      const mergedSkills = [...latest.profile.skills];
      for (const skill of parsed.skills) {
        if (!existingLower.has(skill.toLowerCase()) && mergedSkills.length < 30) {
          existingLower.add(skill.toLowerCase());
          mergedSkills.push(skill);
        }
      }
      const locLower = new Set(
        latest.profile.preferredLocations.map((l) => l.toLowerCase())
      );
      const mergedLocations = [...latest.profile.preferredLocations];
      for (const loc of parsed.preferredLocations) {
        if (!locLower.has(loc.toLowerCase()) && mergedLocations.length < 10) {
          locLower.add(loc.toLowerCase());
          mergedLocations.push(loc);
        }
      }

      const updatedProfile: UserProfile = {
        ...latest.profile,
        name: latest.profile.name.trim()
          ? latest.profile.name
          : (parsed.name ?? latest.profile.name),
        role:
          parsed.role &&
          (!latest.profile.role.trim() || latest.profile.role === "B.E. Student")
            ? parsed.role
            : latest.profile.role,
        education: latest.profile.education.trim()
          ? latest.profile.education
          : (parsed.education ?? latest.profile.education),
        course: latest.profile.course.trim()
          ? latest.profile.course
          : (parsed.course ?? latest.profile.course),
        skills: mergedSkills,
        preferredLocations: mergedLocations,
      };
      saveSessionMemory({
        ...latest,
        profile: updatedProfile,
        activeResumeText:
          rawText && rawText.trim().length >= 40
            ? rawText.slice(0, 15000)
            : latest.activeResumeText,
      });
      persistProfileToServer(updatedProfile);
      return mergedSkills.length;
    },
    [persistProfileToServer]
  );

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
    setMainTab("discover");
    setPrompt(examplePrompt);
    handleLanguageChange(exampleLanguage);
    setIsGuideOpen(false);
    promptTextareaRef.current?.focus();
  };

  const trackedUrls = useMemo(
    () => new Set(applications.map((app) => app.sourceUrl)),
    [applications]
  );

  const displayedPlan = useMemo<PlanStep[]>(() => {
    if (isRunning) {
      return liveStreamPlan ?? buildOptimisticRunningPlan(optimisticStep);
    }
    if (agentResponse) {
      return agentResponse.plan;
    }
    return DEFAULT_BLUEPRINT_PLAN;
  }, [isRunning, liveStreamPlan, optimisticStep, agentResponse]);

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
      : agentResponse?.status === "failed_safely" ||
          agentResponse?.status === "needs_clarification"
        ? "failed_safely"
        : "idle";

  const workspaceViewState: WorkspaceViewState = isRunning
    ? "loading"
    : runError
      ? "error"
      : agentResponse?.status === "needs_clarification"
        ? "needs_clarification"
        : agentResponse?.status === "failed_safely"
          ? "failed_safely"
          : agentResponse?.status === "awaiting_confirmation"
            ? "ready"
            : "idle";

  const navItems: ReadonlyArray<{
    id: MainWorkspaceTab;
    label: string;
    icon: typeof Compass;
    badge?: number;
  }> = [
    { id: "discover", label: labels.nav.discover, icon: Compass },
    { id: "dashboard", label: labels.nav.dashboard, icon: LayoutDashboard },
    {
      id: "tracker",
      label: labels.nav.tracker,
      icon: Briefcase,
      badge: applications.length,
    },
    { id: "assistant", label: labels.nav.assistant, icon: Sparkles },
  ];

  const sidebarGroups: ReadonlyArray<{
    heading: string;
    items: ReadonlyArray<{
      key: string;
      label: string;
      icon: typeof Compass;
      active: boolean;
      badge?: number;
      onClick: () => void;
    }>;
  }> = [
    {
      heading: "Overview",
      items: [
        {
          key: "dashboard",
          label: labels.nav.dashboard,
          icon: LayoutDashboard,
          active: mainTab === "dashboard",
          onClick: () => setMainTab("dashboard"),
        },
      ],
    },
    {
      heading: "Discover",
      items: [
        {
          key: "discover",
          label: labels.nav.discover,
          icon: Compass,
          active: mainTab === "discover",
          onClick: () => setMainTab("discover"),
        },
      ],
    },
    {
      heading: "Intelligence",
      items: [
        {
          key: "assistant",
          label: labels.nav.assistant,
          icon: Sparkles,
          active: mainTab === "assistant",
          onClick: () => setMainTab("assistant"),
        },
      ],
    },
    {
      heading: "Applications",
      items: [
        {
          key: "tracker",
          label: labels.nav.tracker,
          icon: Briefcase,
          active: mainTab === "tracker",
          badge: applications.length,
          onClick: () => setMainTab("tracker"),
        },
      ],
    },
    {
      heading: "Personal",
      items: [
        {
          key: "profile",
          label: "Profile & Skills",
          icon: User,
          active: isProfileOpen,
          badge: memory.profile.skills.length,
          onClick: () => setIsProfileOpen(true),
        },
        {
          key: "guide",
          label: labels.header.guideButton,
          icon: BookOpen,
          active: isGuideOpen,
          onClick: () => setIsGuideOpen(true),
        },
      ],
    },
  ];

  const currentFingerprint = useMemo(
    () =>
      JSON.stringify({
        p: prompt.trim(),
        w: workArrangement,
        e: experienceLevel,
        s: [...memory.profile.skills].sort(),
      }),
    [prompt, workArrangement, experienceLevel, memory.profile.skills]
  );

  const isStaleResults =
    !isRunning &&
    agentResponse?.status === "awaiting_confirmation" &&
    lastRunFingerprint !== null &&
    currentFingerprint !== lastRunFingerprint;

  return (
    <div className="rs-workspace min-h-screen flex flex-col bg-[#FAF9F6] text-[#171715]">
      <Header
        language={language}
        onLanguageChange={handleLanguageChange}
        skillCount={memory.profile.skills.length}
        healthStatus={healthStatus}
        authSession={authSession}
        labels={labels.header}
        onOpenGuide={() => setIsGuideOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onSignOut={onSignOut}
      />

      {/* Mobile / Tablet Compact Workspace Navigation (< lg) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="lg:hidden border-b border-[#E5E4DE] bg-[#FAF9F6]"
      >
        <div className="px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto max-w-full">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = mainTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMainTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors shrink-0 ${
                    active
                      ? "bg-[#1B4D3E] text-white"
                      : "text-[#5C5B57] hover:bg-[#EEEDE7] hover:text-[#171715]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 ? (
                    <span
                      className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-[#E5E4DE] text-[#171715]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {authSession.isAnonymous ? (
            <button
              type="button"
              onClick={onOpenUpgradeAccount}
              className="inline-flex items-center gap-1 rounded-md bg-[#1B4D3E] hover:bg-[#143B2F] px-2.5 py-1 text-[11px] font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              <UserPlus className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Save Account</span>
            </button>
          ) : null}
        </div>
      </nav>

      {/* Desktop Sidebar + Main Editorial Content Canvas */}
      <div className="flex-1 w-full max-w-[1440px] mx-auto flex min-w-0">
        <aside
          aria-label="Workspace navigation"
          className="hidden lg:flex lg:flex-col w-56 shrink-0 border-r border-[#E5E4DE] bg-[#FAF9F6] px-3 py-5 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto justify-between gap-6"
        >
          <div className="space-y-5">
            {sidebarGroups.map((group) => (
              <div key={group.heading} className="space-y-1">
                <p className="px-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#76746E]">
                  {group.heading}
                </p>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={item.onClick}
                      aria-current={item.active ? "page" : undefined}
                      className={`w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors text-left ${
                        item.active
                          ? "bg-[#ECF4F0] text-[#1B4D3E]"
                          : "text-[#5C5B57] hover:bg-[#EEEDE7] hover:text-[#171715]"
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && item.badge > 0 ? (
                        <span
                          className={`font-mono text-[10px] font-medium tabular-nums shrink-0 px-1.5 py-0.5 rounded ${
                            item.active
                              ? "bg-[#1B4D3E]/12 text-[#1B4D3E]"
                              : "bg-[#EEEDE7] text-[#5C5B57]"
                          }`}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {authSession.isAnonymous ? (
            <div className="rounded-lg border border-[#BDD6CA] bg-[#ECF4F0] p-3 space-y-2">
              <p className="text-[11px] font-semibold text-[#1B4D3E]">
                Guest / Demo Session
              </p>
              <p className="text-[11px] text-[#3A5A4E] leading-relaxed">
                Isolated to this browser. Upgrade anytime to keep data across devices.
              </p>
              <button
                type="button"
                onClick={onOpenUpgradeAccount}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1B4D3E] hover:bg-[#143B2F] px-2.5 py-1.5 text-[11px] font-medium text-white transition-colors"
              >
                <UserPlus className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Create Free Account</span>
              </button>
            </div>
          ) : null}
        </aside>

        <main className="flex-1 min-w-0 px-3 sm:px-6 lg:px-8 py-6 space-y-6">
        {actionError ? (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm text-rose-800"
          >
            <div className="flex items-start gap-2 min-w-0">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              aria-label="Dismiss alert"
              onClick={() => setActionError(null)}
              className="rounded p-0.5 hover:bg-rose-100 shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
        {mainTab === "dashboard" ? (
          <PanelErrorBoundary title="Dashboard encountered a display error">
          <DashboardPanel
            profile={memory.profile}
            authSession={authSession}
            applications={applications}
            searchRuns={searchRuns}
            auditLogs={auditLogs}
            discoveredCount={discoveredCount}
            storageMode={storageMode}
            onStartSearch={() => setMainTab("discover")}
            onOpenTracker={() => setMainTab("tracker")}
            onOpenAssistant={() => setMainTab("assistant")}
            onOpenProfile={() => setIsProfileOpen(true)}
            onOpenUpgradeAccount={onOpenUpgradeAccount}
            onQuickPrompt={(q) => {
              setPrompt(q);
              void executeAgentRun(false, { prompt: q });
            }}
          />
          </PanelErrorBoundary>
        ) : mainTab === "tracker" ? (
          <PanelErrorBoundary title="Application Tracker encountered a display error">
          <ApplicationTrackerPanel
            applications={applications}
            userName={memory.profile.name}
            onUpdateApplication={handleUpdateApplication}
            onDeleteApplication={handleDeleteApplication}
            onGoToSearch={() => setMainTab("discover")}
          />
          </PanelErrorBoundary>
        ) : mainTab === "assistant" ? (
          <PanelErrorBoundary title="Career Assistant encountered a display error">
          <CareerAssistantPanel
            language={language}
            availableRoles={
              agentResponse?.results.length
                ? agentResponse.results
                : recentOpportunities
            }
            userSkills={memory.profile.skills}
            initialSelectedRoleId={assistantRoleId}
            onSessionExpired={onSessionExpired}
          />
          </PanelErrorBoundary>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-6">
              <RequestForm
                prompt={prompt}
                onPromptChange={handlePromptChange}
                tone={tone}
                onToneChange={handleToneChange}
                workArrangement={workArrangement}
                onWorkArrangementChange={setWorkArrangement}
                experienceLevel={experienceLevel}
                onExperienceLevelChange={setExperienceLevel}
                labels={labels.requestForm}
                textareaRef={promptTextareaRef}
                onApplyPreset={handleApplyPreset}
                onLoadSampleProfile={handleLoadSampleProfile}
                onOpenSampleResume={() => setIsSampleResumeOpen(true)}
                onApplyParsedResume={handleApplyParsedResume}
                watchlist={memory.watchlist ?? []}
                onSaveWatchlistRule={handleSaveWatchlistRule}
                onRunWatchlistRule={handleRunWatchlistRule}
                onDeleteWatchlistRule={handleDeleteWatchlistRule}
                profileSkillCount={memory.profile.skills.length}
                profileName={memory.profile.name}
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
              <PanelErrorBoundary title="Results panel encountered a display error">
              <ResultsWorkspace
                viewState={workspaceViewState}
                agentResponse={agentResponse}
                recentOpportunities={recentOpportunities}
                errorMessage={runError}
                dispatchResult={dispatchResult}
                isCancelled={isCancelled}
                isConfirming={isConfirming}
                isAutoTracked={isAutoTracked}
                isStaleResults={isStaleResults}
                confirmError={confirmError}
                userName={memory.profile.name}
                labels={labels}
                activeTab={activeWorkspaceTab}
                onTabChange={setActiveWorkspaceTab}
                canBroadenRetry={canBroadenRetry}
                trackedUrls={trackedUrls}
                newRoleUrls={newRoleUrls}
                onTrackRole={handleTrackRole}
                onOpenTracker={() => setMainTab("tracker")}
                onMarkAppliedFromReceipt={handleMarkAppliedFromReceipt}
                onAskAssistant={(role) => {
                  setAssistantRoleId(role.id);
                  setMainTab("assistant");
                }}
                onOpenProofOfWork={(role) => setProofOfWorkRole(role)}
                onOpenResumeTailor={(role) => setResumeTailorRole(role)}
                onSelectRefinement={(refinedPrompt) => {
                  setPrompt(refinedPrompt);
                  void executeAgentRun(false, { prompt: refinedPrompt });
                }}
                onConfirmOutreach={handleConfirmOutreach}
                onCancelOutreach={() => setIsCancelled(true)}
                onRetry={() => void executeAgentRun(false)}
                onRetryBroadened={() => void executeAgentRun(true)}
                onEditPrompt={handleEditPrompt}
              />
              </PanelErrorBoundary>
            </div>
          </div>
        )}
        </main>
      </div>

      <footer className="border-t border-[#E5E4DE] bg-[#FAF9F6]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#172033]">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  healthStatus === "ok"
                    ? "bg-teal-500"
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
              className="font-medium text-slate-700 hover:text-blue-600 transition-colors"
            >
              {labels.footer.guideLink}
            </button>
            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              className="font-medium text-slate-700 hover:text-blue-600 transition-colors"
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
          onOpenSampleResume={() => setIsSampleResumeOpen(true)}
          isGuestSession={authSession.isAnonymous}
          onOpenUpgradeAccount={onOpenUpgradeAccount}
          onClose={() => setIsProfileOpen(false)}
        />
      ) : null}

      <SampleResumeModal
        isOpen={isSampleResumeOpen}
        onClose={() => setIsSampleResumeOpen(false)}
        onLoadSampleProfile={handleLoadSampleProfile}
        isLoaded={memory.profile.name === SAMPLE_STUDENT_PROFILE.name}
      />

      {proofOfWorkRole ? (
        <ProofOfWorkModal
          key={proofOfWorkRole.id}
          role={proofOfWorkRole}
          userSkills={memory.profile.skills}
          language={language}
          onClose={() => setProofOfWorkRole(null)}
          onSessionExpired={onSessionExpired}
        />
      ) : null}

      {resumeTailorRole ? (
        <ResumeTailorModal
          key={resumeTailorRole.id}
          role={resumeTailorRole}
          initialResumeText={memory.activeResumeText ?? SAMPLE_RESUME_TEXT}
          userSkills={memory.profile.skills}
          language={language}
          onUpdateResumeText={handleUpdateResumeText}
          onClose={() => setResumeTailorRole(null)}
          onSessionExpired={onSessionExpired}
        />
      ) : null}
    </div>
  );
}
