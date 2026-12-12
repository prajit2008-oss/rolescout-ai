import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextResponse } from "next/server";
import { POST as confirmOutreach } from "@/app/api/agent/confirm/route";
import { POST as runAgent } from "@/app/api/agent/run/route";
import {
  DELETE as deleteApplication,
  PATCH as patchApplication,
} from "@/app/api/applications/[id]/route";
import {
  GET as listApplications,
  POST as createApplication,
} from "@/app/api/applications/route";
import { POST as careerAssistant } from "@/app/api/assistant/route";
import { POST as syncProfile } from "@/app/api/auth/sync-profile/route";
import { PUT as putProfile } from "@/app/api/profile/route";
import { GET as getWorkspace } from "@/app/api/workspace/route";
import { signPendingAction } from "@/lib/agent/confirmationStore";
import { NotFoundError } from "@/lib/errors";
import { resetRateLimitBucketsForTest } from "@/lib/security/rateLimit";
import {
  appendPastRun,
  getSessionMemorySnapshot,
  setActiveMemoryNamespace,
} from "@/lib/storage/memory";

interface MockAuthUser {
  id: string;
  is_anonymous?: boolean;
  email?: string | null;
  user_metadata?: Record<string, unknown>;
}

const mockState: {
  configured: boolean;
  currentUser: MockAuthUser | null;
  lastRepoUserId: string | null;
  lastRepoIsAnon: boolean | null;
  applicationsByUser: Map<string, Array<{ id: string; status: string }>>;
  consumedNonces: Set<string>;
} = {
  configured: true,
  currentUser: null,
  lastRepoUserId: null,
  lastRepoIsAnon: null,
  applicationsByUser: new Map(),
  consumedNonces: new Set(),
};

vi.mock("@/lib/supabase/config", () => ({
  isSupabaseConfigured: () => mockState.configured,
  getSupabasePublicConfig: () =>
    mockState.configured
      ? {
          url: "https://example.supabase.co",
          anonKey: "anon-test-key-placeholder",
        }
      : null,
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClientForRequest: async () => ({
    supabase: {
      auth: {
        getUser: async () => ({
          data: { user: mockState.currentUser },
          error: null,
        }),
      },
    },
    getSetCookieHeaders: () => [],
  }),
  createSupabaseServerClientForComponent: async () => ({
    supabase: {},
    user: mockState.currentUser,
  }),
}));

vi.mock("@/lib/db/supabaseRepository", () => ({
  getSupabaseWorkspaceSnapshot: async (
    _supabase: unknown,
    userId: string,
    defaultProfile: Record<string, unknown>
  ) => {
    mockState.lastRepoUserId = userId;
    return {
      storageMode: "supabase" as const,
      profile: {
        ...defaultProfile,
        name: "",
        role: "B.E. Student",
        education: "",
        course: "",
        experienceLevel: "student",
        skills: ["Python", "SQL"],
        preferredLocations: ["Bengaluru"],
        preferredRoles: [],
        remotePreference: "any",
        interests: [],
        language: "en",
        tone: "concise",
      },
      applications: [],
      searchRuns: [],
      auditLogs: [],
      discoveredCount: 0,
      recentOpportunities: [],
    };
  },
  saveSupabaseProfile: async (
    _supabase: unknown,
    userId: string,
    isAnonymous: boolean,
    profile: Record<string, unknown>
  ) => {
    mockState.lastRepoUserId = userId;
    mockState.lastRepoIsAnon = isAnonymous;
    return profile;
  },
  syncSupabaseIdentityStatus: async (
    _supabase: unknown,
    userId: string,
    isAnonymous: boolean
  ) => {
    mockState.lastRepoUserId = userId;
    mockState.lastRepoIsAnon = isAnonymous;
  },
  recordSupabaseSearchRun: async (_supabase: unknown, userId: string) => {
    mockState.lastRepoUserId = userId;
  },
  upsertSupabaseApplication: async (
    _supabase: unknown,
    userId: string,
    input: {
      roleId: string;
      company: string;
      roleTitle: string;
      location: string;
      workArrangement: string;
      sourceUrl: string;
      fitScore: number;
      githubOrg: string | null;
      githubVerified: boolean;
      matchedSkills: string[];
      missingSkills: string[];
      status: string;
      notes: string;
      followUpDate: string | null;
    }
  ) => {
    mockState.lastRepoUserId = userId;
    const id = `app-${userId}-1`;
    const list = mockState.applicationsByUser.get(userId) ?? [];
    list.push({ id, status: input.status });
    mockState.applicationsByUser.set(userId, list);
    const now = new Date().toISOString();
    return {
      id,
      roleId: input.roleId,
      company: input.company,
      roleTitle: input.roleTitle,
      location: input.location,
      workArrangement: input.workArrangement,
      sourceUrl: input.sourceUrl,
      fitScore: input.fitScore,
      githubOrg: input.githubOrg,
      githubVerified: input.githubVerified,
      matchedSkills: input.matchedSkills,
      missingSkills: input.missingSkills,
      status: input.status,
      notes: input.notes,
      followUpDate: input.followUpDate,
      createdAt: now,
      updatedAt: now,
      history: [{ timestamp: now, status: input.status }],
    };
  },
  updateSupabaseApplication: async (
    _supabase: unknown,
    userId: string,
    applicationId: string
  ) => {
    mockState.lastRepoUserId = userId;
    const owned = (mockState.applicationsByUser.get(userId) ?? []).find(
      (item) => item.id === applicationId
    );
    if (!owned) {
      throw new NotFoundError("Tracked application not found in your workspace.");
    }
    const now = new Date().toISOString();
    return {
      id: applicationId,
      roleId: "role-1",
      company: "Acme Labs",
      roleTitle: "Python Intern",
      location: "Bengaluru",
      workArrangement: "remote",
      sourceUrl: "https://example.com/jobs/1",
      fitScore: 80,
      githubOrg: null,
      githubVerified: false,
      matchedSkills: ["Python"],
      missingSkills: [],
      status: "applied",
      notes: "",
      followUpDate: null,
      createdAt: now,
      updatedAt: now,
      history: [],
    };
  },
  deleteSupabaseApplication: async (
    _supabase: unknown,
    userId: string,
    applicationId: string
  ) => {
    mockState.lastRepoUserId = userId;
    const owned = (mockState.applicationsByUser.get(userId) ?? []).find(
      (item) => item.id === applicationId
    );
    if (!owned) {
      throw new NotFoundError("Tracked application not found in your workspace.");
    }
  },
  tryConsumeSupabaseNonce: async (
    _supabase: unknown,
    actionId: string,
    userId: string
  ) => {
    mockState.lastRepoUserId = userId;
    if (mockState.consumedNonces.has(actionId)) {
      return false;
    }
    mockState.consumedNonces.add(actionId);
    return true;
  },
  appendSupabaseAuditLog: async (_supabase: unknown, userId: string) => {
    mockState.lastRepoUserId = userId;
  },
}));

describe("Supabase Auth, Guest/Judge Isolation & Security Boundaries", () => {
  beforeEach(() => {
    resetRateLimitBucketsForTest();
    mockState.configured = true;
    mockState.currentUser = null;
    mockState.lastRepoUserId = null;
    mockState.lastRepoIsAnon = null;
    mockState.applicationsByUser.clear();
    mockState.consumedNonces.clear();
  });

  it("rejects all unauthenticated API requests with HTTP 401 when Supabase Auth is active", async () => {
    mockState.currentUser = null;

    const checks: Array<Promise<Response | NextResponse>> = [
      getWorkspace(new Request("http://localhost/api/workspace", { method: "GET" })),
      putProfile(
        new Request("http://localhost/api/profile", {
          method: "PUT",
          body: JSON.stringify({}),
        })
      ),
      listApplications(
        new Request("http://localhost/api/applications", { method: "GET" })
      ),
      createApplication(
        new Request("http://localhost/api/applications", {
          method: "POST",
          body: JSON.stringify({}),
        })
      ),
      patchApplication(
        new Request("http://localhost/api/applications/app-1", {
          method: "PATCH",
          body: JSON.stringify({}),
        }),
        { params: Promise.resolve({ id: "app-1" }) }
      ),
      deleteApplication(
        new Request("http://localhost/api/applications/app-1", {
          method: "DELETE",
        }),
        { params: Promise.resolve({ id: "app-1" }) }
      ),
      runAgent(
        new Request("http://localhost/api/agent/run", {
          method: "POST",
          body: JSON.stringify({ prompt: "Python internships" }),
        })
      ),
      confirmOutreach(
        new Request("http://localhost/api/agent/confirm", {
          method: "POST",
          body: JSON.stringify({}),
        })
      ),
      careerAssistant(
        new Request("http://localhost/api/assistant", {
          method: "POST",
          body: JSON.stringify({ question: "How to prepare?" }),
        })
      ),
      syncProfile(
        new Request("http://localhost/api/auth/sync-profile", {
          method: "POST",
          body: JSON.stringify({}),
        })
      ),
    ];

    const responses = await Promise.all(checks);
    for (const res of responses) {
      expect(res.status).toBe(401);
    }
  });

  it("isolates Guest A vs Guest B and never exposes email in Guest / Demo mode", async () => {
    // Guest A initializes and saves an application
    mockState.currentUser = {
      id: "11111111-1111-4111-8111-111111111111",
      is_anonymous: true,
      email: "private-should-not-leak@example.com",
    };

    const wsGuestA = await getWorkspace(
      new Request("http://localhost/api/workspace", { method: "GET" })
    );
    expect(wsGuestA.status).toBe(200);
    const wsJson = (await wsGuestA.json()) as {
      storageMode: string;
      auth: {
        userId: string;
        isAnonymous: boolean;
        email: string | null;
      };
    };
    expect(wsJson.storageMode).toBe("supabase");
    expect(wsJson.auth.userId).toBe("11111111-1111-4111-8111-111111111111");
    expect(wsJson.auth.isAnonymous).toBe(true);
    expect(wsJson.auth.email).toBeNull();

    const saveRes = await createApplication(
      new Request("http://localhost/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roleId: "r-1",
          company: "Zoho",
          roleTitle: "Backend Intern",
          location: "Chennai",
          workArrangement: "onsite",
          sourceUrl: "https://careers.zohocorp.com/jobs/1",
          fitScore: 84,
          githubOrg: "https://github.com/zoho",
          githubVerified: true,
          matchedSkills: ["Python"],
          missingSkills: [],
          status: "saved",
        }),
      })
    );
    expect(saveRes.status).toBe(201);
    const createdJson = (await saveRes.json()) as { application: { id: string } };
    const guestAAppId = createdJson.application.id;

    // Guest B tries to PATCH or DELETE Guest A's application
    mockState.currentUser = {
      id: "22222222-2222-4222-8222-222222222222",
      is_anonymous: true,
    };

    const crossPatch = await patchApplication(
      new Request(`http://localhost/api/applications/${guestAAppId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "applied" }),
      }),
      { params: Promise.resolve({ id: guestAAppId }) }
    );
    expect(crossPatch.status).toBe(404);
    expect(mockState.lastRepoUserId).toBe(
      "22222222-2222-4222-8222-222222222222"
    );

    const crossDelete = await deleteApplication(
      new Request(`http://localhost/api/applications/${guestAAppId}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: guestAAppId }) }
    );
    expect(crossDelete.status).toBe(404);
  });

  it("never trusts client-supplied userId or isAnonymous during guest-to-account sync", async () => {
    mockState.currentUser = {
      id: "33333333-3333-4333-8333-333333333333",
      is_anonymous: true,
    };

    const spoofRes = await syncProfile(
      new Request("http://localhost/api/auth/sync-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: "99999999-9999-4999-8999-999999999999",
          isAnonymous: false,
          displayName: "Spoofed Admin",
        }),
      })
    );
    expect(spoofRes.status).toBe(200);
    const json = (await spoofRes.json()) as {
      userId: string;
      isAnonymous: boolean;
      displayName: string;
    };
    expect(json.userId).toBe("33333333-3333-4333-8333-333333333333");
    expect(json.isAnonymous).toBe(true);
    expect(json.displayName).toBe("");
    expect(mockState.lastRepoUserId).toBe(
      "33333333-3333-4333-8333-333333333333"
    );
    expect(mockState.lastRepoIsAnon).toBe(true);

    // After verified Supabase identity linking, server updates is_anonymous=false
    mockState.currentUser = {
      id: "33333333-3333-4333-8333-333333333333",
      is_anonymous: false,
      email: "student@example.edu",
      user_metadata: { full_name: "Ananya" },
    };

    const convertedRes = await syncProfile(
      new Request("http://localhost/api/auth/sync-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(convertedRes.status).toBe(200);
    const convertedJson = (await convertedRes.json()) as {
      userId: string;
      isAnonymous: boolean;
      displayName: string;
    };
    expect(convertedJson.userId).toBe("33333333-3333-4333-8333-333333333333");
    expect(convertedJson.isAnonymous).toBe(false);
    expect(convertedJson.displayName).toBe("Ananya");
    expect(mockState.lastRepoIsAnon).toBe(false);
  });

  it("binds HMAC confirmation tokens to authenticated userId and blocks cross-user replay", async () => {
    const guestAId = "44444444-4444-4444-8444-444444444444";
    const guestBId = "55555555-5555-4555-8555-555555555555";

    const pendingForA = signPendingAction(
      [
        {
          id: "draft-1",
          company: "Freshworks",
          roleTitle: "Backend Intern",
          recipientEmail: "careers+test@freshworks.example.com",
          subject: "Internship Application",
          body: "Hello team, I would love to apply.",
          language: "en",
        },
      ],
      guestAId
    );

    // Guest B tries to execute Guest A's confirmation lock
    mockState.currentUser = { id: guestBId, is_anonymous: true };
    const stolenConfirm = await confirmOutreach(
      new Request("http://localhost/api/agent/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pendingAction: pendingForA }),
      })
    );
    expect(stolenConfirm.status).toBe(403);

    // Guest A executes once -> 200; replay -> 409
    mockState.currentUser = { id: guestAId, is_anonymous: true };
    const validConfirm = await confirmOutreach(
      new Request("http://localhost/api/agent/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pendingAction: pendingForA }),
      })
    );
    expect(validConfirm.status).toBe(200);

    const replayConfirm = await confirmOutreach(
      new Request("http://localhost/api/agent/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pendingAction: pendingForA }),
      })
    );
    expect(replayConfirm.status).toBe(409);
  });

  it("applies stricter per-minute rate limits to anonymous guests vs permanent users", async () => {
    mockState.currentUser = {
      id: "66666666-6666-4666-8666-666666666666",
      is_anonymous: true,
    };

    for (let i = 0; i < 8; i += 1) {
      // Invalid short prompt hits rateLimit check first before Zod validation
      const res = await runAgent(
        new Request("http://localhost/api/agent/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: "hi" }),
        })
      );
      expect(res.status).toBe(400);
    }

    const ninthAnonReq = await runAgent(
      new Request("http://localhost/api/agent/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: "hi" }),
      })
    );
    expect(ninthAnonReq.status).toBe(429);

    // Permanent user gets higher allowance (9th request is NOT rate limited)
    mockState.currentUser = {
      id: "77777777-7777-4777-8777-777777777777",
      is_anonymous: false,
      email: "perm@example.edu",
    };

    for (let i = 0; i < 12; i += 1) {
      const res = await runAgent(
        new Request("http://localhost/api/agent/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: "hi" }),
        })
      );
      expect(res.status).toBe(400);
    }
  });

  it("isolates browser memory namespaces per userId", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, val: string) => {
          store.set(key, val);
        },
        removeItem: (key: string) => {
          store.delete(key);
        },
      },
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    });

    try {
      setActiveMemoryNamespace("guest-ns-a");
      const memA = getSessionMemorySnapshot();
      appendPastRun(memA, {
        id: "run-a",
        timestamp: "2026-12-12T10:00:00.000Z",
        prompt: "Python intern",
        language: "en",
        tone: "concise",
        status: "awaiting_confirmation",
        resultCount: 3,
        topCompany: "Zoho",
        topFitScore: 88,
      });
      expect(getSessionMemorySnapshot().pastRuns.length).toBe(1);

      setActiveMemoryNamespace("guest-ns-b");
      expect(getSessionMemorySnapshot().pastRuns.length).toBe(0);
    } finally {
      setActiveMemoryNamespace(null);
      vi.unstubAllGlobals();
    }
  });
});
