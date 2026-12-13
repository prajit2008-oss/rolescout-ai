import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError, NotFoundError } from "@/lib/errors";
import {
  RoleResultSchema,
  TrackedApplicationSchema,
  UserProfileSchema,
  type ApplicationStatus,
  type AuditTrailEntry,
  type CreateApplicationInput,
  type RoleResult,
  type TrackedApplication,
  type UpdateApplicationInput,
  type UserProfile,
} from "@/lib/schemas/agent";

export interface SupabaseSearchRunRow {
  id: string;
  prompt: string;
  language: "en" | "ta" | "hi";
  tone: "concise" | "warm" | "direct";
  status: string;
  result_count: number;
  top_company: string | null;
  top_fit_score: number | null;
  created_at: string;
}

export interface SupabaseProfileRow {
  user_id: string;
  is_anonymous: boolean;
  name: string;
  role: string;
  education: string;
  course: string;
  experience_level: string;
  skills: unknown;
  preferred_locations: unknown;
  preferred_roles: unknown;
  remote_preference: string;
  interests: unknown;
  language: string;
  tone: string;
}

export interface SupabaseApplicationRow {
  id: string;
  user_id: string;
  role_id: string;
  company: string;
  role_title: string;
  location: string;
  work_arrangement: string;
  source_url: string;
  source_badge: string | null;
  posted_label: string | null;
  fit_score: number;
  github_org: string | null;
  github_verified: boolean;
  matched_skills: unknown;
  missing_skills: unknown;
  status: ApplicationStatus;
  notes: string;
  follow_up_date: string | null;
  history: unknown;
  created_at: string;
  updated_at: string;
}

export interface SupabaseAuditLogRow {
  id: string;
  action_id: string;
  action_type: "sandbox_outreach_dispatch";
  target_count: number;
  recipients: unknown;
  status: AuditTrailEntry["status"];
  detail: string;
  created_at: string;
}

function throwSupabaseDbError(context: string, errMessage: string): never {
  throw new AppError(`${context}: ${errMessage}`, {
    code: "SUPABASE_DB_ERROR",
    statusCode: 502,
    recoverable: true,
    toolName: "Supabase RLS Store",
  });
}

function mapSupabaseAppRow(row: SupabaseApplicationRow): TrackedApplication {
  return TrackedApplicationSchema.parse({
    id: row.id,
    roleId: row.role_id,
    company: row.company,
    roleTitle: row.role_title,
    location: row.location,
    workArrangement: row.work_arrangement,
    sourceUrl: row.source_url,
    sourceBadge: row.source_badge ?? undefined,
    postedLabel: row.posted_label ?? undefined,
    fitScore: row.fit_score,
    githubOrg: row.github_org,
    githubVerified: row.github_verified,
    matchedSkills: Array.isArray(row.matched_skills) ? row.matched_skills : [],
    missingSkills: Array.isArray(row.missing_skills) ? row.missing_skills : [],
    status: row.status,
    notes: row.notes,
    followUpDate: row.follow_up_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    history: Array.isArray(row.history) ? row.history : [],
  });
}

export async function getSupabaseWorkspaceSnapshot(
  supabase: SupabaseClient,
  userId: string,
  defaultProfile: UserProfile
) {
  const [profileRes, appsRes, runsRes, oppsRes, auditRes] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle<SupabaseProfileRow>(),
    supabase
      .from("applications")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("search_runs")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("discovered_opportunities")
      .select("payload", { count: "exact" })
      .eq("user_id", userId)
      .order("discovered_at", { ascending: false })
      .limit(6),
    supabase
      .from("audit_logs")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(25),
  ]);

  if (profileRes.error) {
    throwSupabaseDbError("Failed loading profile", profileRes.error.message);
  }
  if (appsRes.error) {
    throwSupabaseDbError("Failed loading applications", appsRes.error.message);
  }
  if (runsRes.error) {
    throwSupabaseDbError("Failed loading search runs", runsRes.error.message);
  }
  if (auditRes.error) {
    throwSupabaseDbError("Failed loading audit logs", auditRes.error.message);
  }

  const pRow = profileRes.data;
  const profile = pRow
    ? UserProfileSchema.parse({
        name: pRow.name,
        role: pRow.role,
        education: pRow.education,
        course: pRow.course,
        experienceLevel: pRow.experience_level,
        skills: Array.isArray(pRow.skills) ? pRow.skills : [],
        preferredLocations: Array.isArray(pRow.preferred_locations)
          ? pRow.preferred_locations
          : [],
        preferredRoles: Array.isArray(pRow.preferred_roles)
          ? pRow.preferred_roles
          : [],
        remotePreference: pRow.remote_preference,
        interests: Array.isArray(pRow.interests) ? pRow.interests : [],
        language: pRow.language,
        tone: pRow.tone,
      })
    : { ...defaultProfile };

  const apps = ((appsRes.data ?? []) as SupabaseApplicationRow[]).map(
    mapSupabaseAppRow
  );
  const searchRuns = ((runsRes.data ?? []) as SupabaseSearchRunRow[]).map(
    (row) => ({
      id: row.id,
      timestamp: row.created_at,
      prompt: row.prompt,
      language: row.language,
      tone: row.tone,
      status: row.status,
      resultCount: row.result_count,
      topCompany: row.top_company,
      topFitScore: row.top_fit_score,
    })
  );
  const auditLogs = ((auditRes.data ?? []) as SupabaseAuditLogRow[]).map(
    (row): AuditTrailEntry => ({
      id: row.id,
      actionId: row.action_id,
      actionType: row.action_type,
      targetCount: row.target_count,
      recipients: Array.isArray(row.recipients)
        ? row.recipients.filter((r): r is string => typeof r === "string")
        : [],
      status: row.status,
      detail: row.detail,
      createdAt: row.created_at,
    })
  );

  const recentOpportunities: RoleResult[] = [];
  if (Array.isArray(oppsRes.data)) {
    for (const row of oppsRes.data as Array<{ payload?: unknown }>) {
      const parsed = RoleResultSchema.safeParse(row.payload);
      if (parsed.success) {
        recentOpportunities.push(parsed.data);
      }
    }
  }

  return {
    storageMode: "supabase" as const,
    profile,
    applications: apps,
    searchRuns,
    auditLogs,
    discoveredCount: oppsRes.count ?? recentOpportunities.length,
    recentOpportunities,
  };
}

export async function saveSupabaseProfile(
  supabase: SupabaseClient,
  userId: string,
  isAnonymous: boolean,
  rawProfile: UserProfile
): Promise<UserProfile> {
  const profile = UserProfileSchema.parse(rawProfile);

  const { error } = await supabase.from("user_profiles").upsert(
    {
      user_id: userId,
      is_anonymous: isAnonymous,
      name: profile.name,
      role: profile.role,
      education: profile.education,
      course: profile.course,
      experience_level: profile.experienceLevel,
      skills: profile.skills,
      preferred_locations: profile.preferredLocations,
      preferred_roles: profile.preferredRoles,
      remote_preference: profile.remotePreference,
      interests: profile.interests,
      language: profile.language,
      tone: profile.tone,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) {
    throwSupabaseDbError("Failed saving profile", error.message);
  }

  return profile;
}

export async function syncSupabaseIdentityStatus(
  supabase: SupabaseClient,
  userId: string,
  isAnonymous: boolean,
  displayName: string | null
): Promise<void> {
  const { data: existing } = await supabase
    .from("user_profiles")
    .select("user_id, name")
    .eq("user_id", userId)
    .maybeSingle<{ user_id: string; name: string }>();

  if (existing) {
    const updatePayload: Record<string, unknown> = {
      is_anonymous: isAnonymous,
      updated_at: new Date().toISOString(),
    };
    if (displayName && existing.name.trim().length === 0) {
      updatePayload.name = displayName;
    }
    const { error } = await supabase
      .from("user_profiles")
      .update(updatePayload)
      .eq("user_id", userId);
    if (error) {
      throwSupabaseDbError("Failed updating user identity status", error.message);
    }
  } else {
    const { error } = await supabase.from("user_profiles").insert({
      user_id: userId,
      is_anonymous: isAnonymous,
      name: displayName ?? "",
      role: "B.E. Student",
      skills: ["Python", "JavaScript", "React", "SQL", "Git"],
      preferred_locations: ["Bengaluru", "Chennai", "Remote"],
    });
    if (error) {
      throwSupabaseDbError("Failed initializing user profile", error.message);
    }
  }
}

export async function recordSupabaseSearchRun(
  supabase: SupabaseClient,
  userId: string,
  run: {
    id: string;
    timestamp: string;
    prompt: string;
    language: "en" | "ta" | "hi";
    tone: "concise" | "warm" | "direct";
    status: string;
    resultCount: number;
    topCompany: string | null;
    topFitScore: number | null;
  },
  roles: RoleResult[],
  normalizeUrlForKey: (rawUrl: string) => string
): Promise<void> {
  await supabase.from("search_runs").upsert(
    {
      id: run.id,
      user_id: userId,
      prompt: run.prompt,
      language: run.language,
      tone: run.tone,
      status: run.status,
      result_count: run.resultCount,
      top_company: run.topCompany,
      top_fit_score: run.topFitScore,
      created_at: run.timestamp,
    },
    { onConflict: "id" }
  );

  if (roles.length > 0) {
    const oppRows = roles.map((role) => ({
      id: `${userId}:${normalizeUrlForKey(role.sourceUrl)}`,
      user_id: userId,
      company: role.company,
      role_title: role.roleTitle,
      location: role.location,
      source_url: role.sourceUrl,
      fit_score: role.fitScore,
      payload: role,
      discovered_at: new Date().toISOString(),
    }));
    await supabase
      .from("discovered_opportunities")
      .upsert(oppRows, { onConflict: "user_id,source_url" });
  }
}

export async function upsertSupabaseApplication(
  supabase: SupabaseClient,
  userId: string,
  input: CreateApplicationInput
): Promise<TrackedApplication> {
  const nowIso = new Date().toISOString();

  const { data: existing } = await supabase
    .from("applications")
    .select("*")
    .eq("user_id", userId)
    .eq("source_url", input.sourceUrl)
    .maybeSingle<SupabaseApplicationRow>();

  if (existing) {
    const mappedPrev = mapSupabaseAppRow(existing);
    const nextHistory =
      input.status !== mappedPrev.status
        ? [
            ...mappedPrev.history,
            {
              timestamp: nowIso,
              status: input.status,
              note: input.notes || undefined,
            },
          ]
        : mappedPrev.history;

    const { data: updatedRow, error } = await supabase
      .from("applications")
      .update({
        status: input.status,
        notes: input.notes || mappedPrev.notes,
        follow_up_date: input.followUpDate ?? mappedPrev.followUpDate,
        history: nextHistory,
        updated_at: nowIso,
      })
      .eq("id", mappedPrev.id)
      .eq("user_id", userId)
      .select("*")
      .single<SupabaseApplicationRow>();

    if (error || !updatedRow) {
      throwSupabaseDbError(
        "Failed updating tracked application",
        error?.message ?? "No row returned"
      );
    }
    return mapSupabaseAppRow(updatedRow);
  }

  const initialHistory = [
    {
      timestamp: nowIso,
      status: input.status,
      note: input.notes || "Saved from RoleScout search",
    },
  ];

  const { data: insertedRow, error } = await supabase
    .from("applications")
    .insert({
      user_id: userId,
      role_id: input.roleId,
      company: input.company,
      role_title: input.roleTitle,
      location: input.location,
      work_arrangement: input.workArrangement,
      source_url: input.sourceUrl,
      source_badge: input.sourceBadge ?? null,
      posted_label: input.postedLabel ?? null,
      fit_score: input.fitScore,
      github_org: input.githubOrg,
      github_verified: input.githubVerified,
      matched_skills: input.matchedSkills,
      missing_skills: input.missingSkills,
      status: input.status,
      notes: input.notes,
      follow_up_date: input.followUpDate,
      history: initialHistory,
      created_at: nowIso,
      updated_at: nowIso,
    })
    .select("*")
    .single<SupabaseApplicationRow>();

  if (error || !insertedRow) {
    const isDuplicateConstraint =
      error?.code === "23505" ||
      (error?.message?.toLowerCase().includes("duplicate key") ?? false);

    if (isDuplicateConstraint) {
      const { data: racedExisting } = await supabase
        .from("applications")
        .select("*")
        .eq("user_id", userId)
        .eq("source_url", input.sourceUrl)
        .maybeSingle<SupabaseApplicationRow>();

      if (racedExisting) {
        const mappedPrev = mapSupabaseAppRow(racedExisting);
        const nextHistory =
          input.status !== mappedPrev.status
            ? [
                ...mappedPrev.history,
                {
                  timestamp: nowIso,
                  status: input.status,
                  note: input.notes || undefined,
                },
              ]
            : mappedPrev.history;

        const { data: updatedAfterRace, error: raceUpdateErr } = await supabase
          .from("applications")
          .update({
            status: input.status,
            notes: input.notes || mappedPrev.notes,
            follow_up_date: input.followUpDate ?? mappedPrev.followUpDate,
            history: nextHistory,
            updated_at: nowIso,
          })
          .eq("id", mappedPrev.id)
          .eq("user_id", userId)
          .select("*")
          .single<SupabaseApplicationRow>();

        if (!raceUpdateErr && updatedAfterRace) {
          return mapSupabaseAppRow(updatedAfterRace);
        }
      }
    }

    throwSupabaseDbError(
      "Failed creating tracked application",
      error?.message ?? "No row returned"
    );
  }

  return mapSupabaseAppRow(insertedRow);
}

export async function updateSupabaseApplication(
  supabase: SupabaseClient,
  userId: string,
  applicationId: string,
  patch: UpdateApplicationInput
): Promise<TrackedApplication> {
  const { data: existing, error: fetchErr } = await supabase
    .from("applications")
    .select("*")
    .eq("id", applicationId)
    .eq("user_id", userId)
    .maybeSingle<SupabaseApplicationRow>();

  if (fetchErr) {
    throwSupabaseDbError("Failed finding application", fetchErr.message);
  }
  if (!existing) {
    throw new NotFoundError("Tracked application not found in your workspace.");
  }

  const mapped = mapSupabaseAppRow(existing);
  const nowIso = new Date().toISOString();
  const nextStatus = patch.status ?? mapped.status;
  const nextNotes = patch.notes !== undefined ? patch.notes : mapped.notes;
  const nextFollowUp =
    patch.followUpDate !== undefined ? patch.followUpDate : mapped.followUpDate;
  const nextHistory =
    patch.status && patch.status !== mapped.status
      ? [...mapped.history, { timestamp: nowIso, status: patch.status, note: patch.notes }]
      : mapped.history;

  const { data: updatedRow, error: updateErr } = await supabase
    .from("applications")
    .update({
      status: nextStatus,
      notes: nextNotes,
      follow_up_date: nextFollowUp,
      history: nextHistory,
      updated_at: nowIso,
    })
    .eq("id", applicationId)
    .eq("user_id", userId)
    .select("*")
    .single<SupabaseApplicationRow>();

  if (updateErr || !updatedRow) {
    throwSupabaseDbError(
      "Failed updating application",
      updateErr?.message ?? "No row returned"
    );
  }

  return mapSupabaseAppRow(updatedRow);
}

export async function deleteSupabaseApplication(
  supabase: SupabaseClient,
  userId: string,
  applicationId: string
): Promise<void> {
  const { data, error } = await supabase
    .from("applications")
    .delete()
    .eq("id", applicationId)
    .eq("user_id", userId)
    .select("id");

  if (error) {
    throwSupabaseDbError("Failed deleting application", error.message);
  }
  if (!data || data.length === 0) {
    throw new NotFoundError("Tracked application not found in your workspace.");
  }
}

export async function tryConsumeSupabaseNonce(
  supabase: SupabaseClient,
  actionId: string,
  userId: string,
  expiresAt: string
): Promise<boolean> {
  const { error } = await supabase.from("confirmation_consumptions").insert({
    action_id: actionId,
    user_id: userId,
    expires_at: expiresAt,
    consumed_at: new Date().toISOString(),
  });

  if (error) {
    // Unique constraint violation (23505) means nonce was already consumed
    if (error.code === "23505" || error.message.toLowerCase().includes("duplicate")) {
      return false;
    }
    throwSupabaseDbError("Failed recording confirmation nonce", error.message);
  }

  return true;
}

export async function appendSupabaseAuditLog(
  supabase: SupabaseClient,
  userId: string,
  entry: Omit<AuditTrailEntry, "id" | "createdAt">
): Promise<void> {
  await supabase.from("audit_logs").insert({
    user_id: userId,
    action_id: entry.actionId,
    action_type: entry.actionType,
    target_count: entry.targetCount,
    recipients: entry.recipients,
    status: entry.status,
    detail: entry.detail,
    created_at: new Date().toISOString(),
  });
}
