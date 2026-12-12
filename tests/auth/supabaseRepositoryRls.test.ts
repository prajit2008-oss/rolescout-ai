import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import {
  deleteSupabaseApplication,
  getSupabaseWorkspaceSnapshot,
  syncSupabaseIdentityStatus,
  updateSupabaseApplication,
} from "@/lib/db/supabaseRepository";
import { NotFoundError } from "@/lib/errors";
import type { UserProfile } from "@/lib/schemas/agent";

interface QueryLogEntry {
  table: string;
  op: "select" | "update" | "delete" | "upsert" | "insert";
  eqFilters: Array<{ column: string; value: unknown }>;
  payload?: unknown;
}

function createFakeSupabaseClient(options?: {
  emptyRows?: boolean;
  existingProfile?: { user_id: string; name: string } | null;
}) {
  const logs: QueryLogEntry[] = [];

  const from = (table: string) => {
    const entry: QueryLogEntry = {
      table,
      op: "select",
      eqFilters: [],
    };
    logs.push(entry);

    const builder = {
      select: () => builder,
      update: (payload: unknown) => {
        entry.op = "update";
        entry.payload = payload;
        return builder;
      },
      delete: () => {
        entry.op = "delete";
        return builder;
      },
      upsert: (payload: unknown) => {
        entry.op = "upsert";
        entry.payload = payload;
        return builder;
      },
      insert: (payload: unknown) => {
        entry.op = "insert";
        entry.payload = payload;
        return builder;
      },
      eq: (column: string, value: unknown) => {
        entry.eqFilters.push({ column, value });
        return builder;
      },
      order: () => builder,
      limit: () => builder,
      maybeSingle: async () => ({
        data: options?.emptyRows ? null : (options?.existingProfile ?? null),
        error: null,
      }),
      single: async () => ({
        data: null,
        error: options?.emptyRows ? { message: "No rows" } : null,
      }),
      then: (
        resolve: (value: {
          data: unknown[];
          count: number;
          error: null;
        }) => unknown
      ) =>
        Promise.resolve(
          resolve({
            data: [],
            count: 0,
            error: null,
          })
        ),
    };

    return builder;
  };

  return {
    client: { from } as unknown as SupabaseClient,
    logs,
  };
}

const DEFAULT_PROFILE: UserProfile = {
  name: "",
  role: "B.E. Student",
  education: "",
  course: "",
  experienceLevel: "student",
  skills: ["Python"],
  preferredLocations: ["Bengaluru"],
  preferredRoles: [],
  remotePreference: "any",
  interests: [],
  language: "en",
  tone: "concise",
};

describe("supabaseRepository strict auth.uid() / user_id scoping", () => {
  it("scopes every read query in getSupabaseWorkspaceSnapshot to the authenticated userId", async () => {
    const { client, logs } = createFakeSupabaseClient();
    const uid = "aaaa1111-2222-4333-8444-555566667777";

    const snapshot = await getSupabaseWorkspaceSnapshot(
      client,
      uid,
      DEFAULT_PROFILE
    );
    expect(snapshot.storageMode).toBe("supabase");

    const queriedTables = logs.map((l) => l.table);
    expect(queriedTables).toEqual([
      "user_profiles",
      "applications",
      "search_runs",
      "discovered_opportunities",
      "audit_logs",
    ]);

    for (const log of logs) {
      expect(log.eqFilters).toContainEqual({ column: "user_id", value: uid });
    }
  });

  it("throws NotFoundError when another user attempts to update or delete an unowned application", async () => {
    const { client, logs } = createFakeSupabaseClient({ emptyRows: true });
    const otherUserId = "bbbb1111-2222-4333-8444-555566667777";

    await expect(
      updateSupabaseApplication(client, otherUserId, "target-app-id", {
        status: "applied",
      })
    ).rejects.toThrow(NotFoundError);

    await expect(
      deleteSupabaseApplication(client, otherUserId, "target-app-id")
    ).rejects.toThrow(NotFoundError);

    const deleteQuery = logs.find(
      (l) => l.table === "applications" && l.op === "delete"
    );
    expect(deleteQuery?.eqFilters).toContainEqual({
      column: "id",
      value: "target-app-id",
    });
    expect(deleteQuery?.eqFilters).toContainEqual({
      column: "user_id",
      value: otherUserId,
    });
  });

  it("syncSupabaseIdentityStatus scopes inserts and updates strictly to verified auth userId", async () => {
    const uid = "cccc1111-2222-4333-8444-555566667777";

    const first = createFakeSupabaseClient({ existingProfile: null });
    await syncSupabaseIdentityStatus(first.client, uid, true, null);
    const selectLog = first.logs.find(
      (l) => l.table === "user_profiles" && l.op === "select"
    );
    const insertLog = first.logs.find(
      (l) => l.table === "user_profiles" && l.op === "insert"
    );
    expect(selectLog?.eqFilters).toContainEqual({ column: "user_id", value: uid });
    expect(insertLog?.payload).toMatchObject({
      user_id: uid,
      is_anonymous: true,
    });

    const converted = createFakeSupabaseClient({
      existingProfile: { user_id: uid, name: "" },
    });
    await syncSupabaseIdentityStatus(converted.client, uid, false, "Priya");
    const updateLog = converted.logs.find(
      (l) => l.table === "user_profiles" && l.op === "update"
    );
    expect(updateLog?.eqFilters).toContainEqual({ column: "user_id", value: uid });
    expect(updateLog?.payload).toMatchObject({
      is_anonymous: false,
      name: "Priya",
    });
  });
});
