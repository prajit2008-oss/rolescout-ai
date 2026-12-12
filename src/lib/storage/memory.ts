import { z } from "zod";
import {
  LanguageCodeSchema,
  OutreachToneSchema,
  UserProfileSchema,
  type UserProfile,
} from "@/lib/schemas/agent";

const MEMORY_STORAGE_KEY_PREFIX = "rolescout_memory_v1";
const MAX_PAST_RUNS = 10;
let activeMemoryNamespace: string | null = null;

function getMemoryStorageKey(): string {
  return activeMemoryNamespace
    ? `${MEMORY_STORAGE_KEY_PREFIX}_${activeMemoryNamespace}`
    : MEMORY_STORAGE_KEY_PREFIX;
}

export function setActiveMemoryNamespace(namespace: string | null): void {
  const normalized = namespace?.trim() || null;
  if (normalized === activeMemoryNamespace) {
    return;
  }
  activeMemoryNamespace = normalized;
  hasInitializedClientCache = false;
  cachedRawStorage = null;
  cachedMemorySnapshot = DEFAULT_SESSION_MEMORY;
  lastWriteFailed = false;
  emitMemoryChange();
}

export const PastRunSummarySchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  prompt: z.string(),
  language: LanguageCodeSchema,
  tone: OutreachToneSchema,
  status: z.enum(["awaiting_confirmation", "failed_safely", "dispatched"]),
  resultCount: z.number().int().nonnegative(),
  topCompany: z.string().nullable(),
  topFitScore: z.number().min(0).max(100).nullable(),
});
export type PastRunSummary = z.infer<typeof PastRunSummarySchema>;

export const SessionMemorySchema = z.object({
  profile: UserProfileSchema,
  pastRuns: z.array(PastRunSummarySchema).max(MAX_PAST_RUNS),
});
export type SessionMemory = z.infer<typeof SessionMemorySchema>;

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: "",
  role: "B.E. Student",
  education: "",
  course: "",
  experienceLevel: "student",
  skills: ["Python", "JavaScript", "React", "SQL", "Git"],
  preferredLocations: ["Bengaluru", "Chennai", "Remote"],
  preferredRoles: [],
  remotePreference: "any",
  interests: [],
  language: "en",
  tone: "concise",
};

export const DEFAULT_SESSION_MEMORY: SessionMemory = {
  profile: DEFAULT_USER_PROFILE,
  pastRuns: [],
};

type MemoryListener = () => void;
const memoryListeners = new Set<MemoryListener>();
let cachedRawStorage: string | null = null;
let cachedMemorySnapshot: SessionMemory = DEFAULT_SESSION_MEMORY;
let hasInitializedClientCache = false;
let lastWriteFailed = false;

function emitMemoryChange(): void {
  for (const listener of memoryListeners) {
    listener();
  }
}

export function loadSessionMemory(): SessionMemory {
  if (typeof window === "undefined") {
    return DEFAULT_SESSION_MEMORY;
  }

  try {
    const raw = window.localStorage.getItem(getMemoryStorageKey());
    if (!raw) {
      return DEFAULT_SESSION_MEMORY;
    }

    const parsedJson = JSON.parse(raw) as unknown;
    const validated = SessionMemorySchema.safeParse(parsedJson);
    if (!validated.success) {
      return DEFAULT_SESSION_MEMORY;
    }

    return validated.data;
  } catch {
    return DEFAULT_SESSION_MEMORY;
  }
}

export function saveSessionMemory(memory: SessionMemory): void {
  const serialized = JSON.stringify(memory);
  cachedMemorySnapshot = memory;
  cachedRawStorage = serialized;
  hasInitializedClientCache = true;
  lastWriteFailed = false;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(getMemoryStorageKey(), serialized);
    } catch {
      lastWriteFailed = true;
    }
  }

  emitMemoryChange();
}

export function subscribeSessionMemory(listener: MemoryListener): () => void {
  memoryListeners.add(listener);

  if (typeof window !== "undefined") {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === getMemoryStorageKey()) {
        hasInitializedClientCache = false;
        lastWriteFailed = false;
        emitMemoryChange();
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      memoryListeners.delete(listener);
      window.removeEventListener("storage", handleStorage);
    };
  }

  return () => {
    memoryListeners.delete(listener);
  };
}

export function getSessionMemorySnapshot(): SessionMemory {
  if (typeof window === "undefined") {
    return DEFAULT_SESSION_MEMORY;
  }

  if (lastWriteFailed && hasInitializedClientCache) {
    return cachedMemorySnapshot;
  }

  try {
    const raw = window.localStorage.getItem(getMemoryStorageKey());
    if (hasInitializedClientCache && raw === cachedRawStorage) {
      return cachedMemorySnapshot;
    }

    hasInitializedClientCache = true;
    cachedRawStorage = raw;
    cachedMemorySnapshot = loadSessionMemory();
    return cachedMemorySnapshot;
  } catch {
    return cachedMemorySnapshot;
  }
}

export function getServerSessionMemorySnapshot(): SessionMemory {
  return DEFAULT_SESSION_MEMORY;
}

export function appendPastRun(
  memory: SessionMemory,
  run: PastRunSummary
): SessionMemory {
  const deduped = memory.pastRuns.filter((item) => item.id !== run.id);
  const updated: SessionMemory = {
    profile: memory.profile,
    pastRuns: [run, ...deduped].slice(0, MAX_PAST_RUNS),
  };

  saveSessionMemory(updated);
  return updated;
}

export function markPastRunDispatched(
  memory: SessionMemory,
  runId: string
): SessionMemory {
  const updated: SessionMemory = {
    profile: memory.profile,
    pastRuns: memory.pastRuns.map((item) =>
      item.id === runId ? { ...item, status: "dispatched" } : item
    ),
  };

  saveSessionMemory(updated);
  return updated;
}

export function clearPastRuns(memory: SessionMemory): SessionMemory {
  const updated: SessionMemory = {
    profile: memory.profile,
    pastRuns: [],
  };

  saveSessionMemory(updated);
  return updated;
}
