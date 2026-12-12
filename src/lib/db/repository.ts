import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Pool } from "pg";
import { isConfiguredSecret } from "@/lib/config/models";
import {
  appendSupabaseAuditLog,
  deleteSupabaseApplication,
  getSupabaseWorkspaceSnapshot,
  recordSupabaseSearchRun,
  saveSupabaseProfile,
  tryConsumeSupabaseNonce,
  updateSupabaseApplication,
  upsertSupabaseApplication,
} from "@/lib/db/supabaseRepository";
import { NotFoundError, UnauthorizedError } from "@/lib/errors";
import {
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
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type StorageDriverMode = "supabase" | "postgres" | "local-file";

export interface RepositoryDbContext {
  supabase?: SupabaseClient | null;
  isAnonymous?: boolean;
}

export interface StoredSearchRun {
  id: string;
  timestamp: string;
  prompt: string;
  language: "en" | "ta" | "hi";
  tone: "concise" | "warm" | "direct";
  status: string;
  resultCount: number;
  topCompany: string | null;
  topFitScore: number | null;
}

export interface WorkspaceSnapshot {
  storageMode: StorageDriverMode;
  profile: UserProfile;
  applications: TrackedApplication[];
  searchRuns: StoredSearchRun[];
  auditLogs: AuditTrailEntry[];
  discoveredCount: number;
  recentOpportunities?: RoleResult[];
}

const DEFAULT_SERVER_PROFILE: UserProfile = {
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

interface SessionBucketData {
  profile: UserProfile;
  applications: TrackedApplication[];
  searchRuns: StoredSearchRun[];
  discoveredUrls: string[];
  auditLogs: AuditTrailEntry[];
}

interface LocalStoreFile {
  sessions: Record<string, SessionBucketData>;
  consumedConfirmations: Record<string, { sessionId: string; expiresAt: string }>;
}

const POSTGRES_BOOTSTRAP_SQL = `
CREATE TABLE IF NOT EXISTS workspace_sessions (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS user_profiles (
  session_id TEXT PRIMARY KEY REFERENCES workspace_sessions(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'B.E. Student',
  education TEXT NOT NULL DEFAULT '',
  course TEXT NOT NULL DEFAULT '',
  experience_level TEXT NOT NULL DEFAULT 'student',
  skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_locations JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
  remote_preference TEXT NOT NULL DEFAULT 'any',
  interests JSONB NOT NULL DEFAULT '[]'::jsonb,
  language TEXT NOT NULL DEFAULT 'en',
  tone TEXT NOT NULL DEFAULT 'concise',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS search_runs (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES workspace_sessions(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  language TEXT NOT NULL,
  tone TEXT NOT NULL,
  status TEXT NOT NULL,
  result_count INTEGER NOT NULL DEFAULT 0,
  top_company TEXT,
  top_fit_score INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS discovered_opportunities (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES workspace_sessions(id) ON DELETE CASCADE,
  company TEXT NOT NULL,
  role_title TEXT NOT NULL,
  location TEXT NOT NULL,
  source_url TEXT NOT NULL,
  fit_score INTEGER NOT NULL DEFAULT 0,
  payload JSONB NOT NULL,
  discovered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, source_url)
);
CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES workspace_sessions(id) ON DELETE CASCADE,
  role_id TEXT NOT NULL,
  company TEXT NOT NULL,
  role_title TEXT NOT NULL,
  location TEXT NOT NULL,
  work_arrangement TEXT NOT NULL DEFAULT 'unspecified',
  source_url TEXT NOT NULL,
  source_badge TEXT,
  posted_label TEXT,
  fit_score INTEGER NOT NULL DEFAULT 0,
  github_org TEXT,
  github_verified BOOLEAN NOT NULL DEFAULT FALSE,
  matched_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  missing_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  follow_up_date TEXT,
  history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, source_url)
);
CREATE TABLE IF NOT EXISTS confirmation_consumptions (
  action_id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES workspace_sessions(id) ON DELETE CASCADE,
  action_id TEXT NOT NULL,
  action_type TEXT NOT NULL,
  target_count INTEGER NOT NULL DEFAULT 0,
  recipients JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

let pgPool: Pool | null = null;
let pgSchemaPromise: Promise<void> | null = null;
let fileWriteQueue: Promise<void> = Promise.resolve();
let inMemoryFallbackStore: LocalStoreFile = {
  sessions: {},
  consumedConfirmations: {},
};

export function getStorageDriverMode(): StorageDriverMode {
  if (isSupabaseConfigured()) {
    return "supabase";
  }
  const dbUrl = process.env.DATABASE_URL;
  return isConfiguredSecret(dbUrl) ? "postgres" : "local-file";
}

function getPgPool(): Pool {
  if (!pgPool) {
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL?.trim(),
      max: 5,
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: 5000,
    });
  }
  return pgPool;
}

async function ensurePgSchema(): Promise<Pool> {
  const pool = getPgPool();
  if (!pgSchemaPromise) {
    pgSchemaPromise = pool.query(POSTGRES_BOOTSTRAP_SQL).then(() => undefined);
  }
  await pgSchemaPromise;
  return pool;
}

async function ensurePgSession(pool: Pool, sessionId: string): Promise<void> {
  await pool.query(
    `INSERT INTO workspace_sessions (id, created_at, last_seen_at)
     VALUES ($1, NOW(), NOW())
     ON CONFLICT (id) DO UPDATE SET last_seen_at = NOW()`,
    [sessionId]
  );
}

function resolveLocalStorePaths(): string[] {
  const customPath = process.env.ROLESCOUT_STORE_PATH?.trim();
  if (customPath) {
    return [customPath];
  }
  return [
    path.join(process.cwd(), ".data", "rolescout-db.json"),
    path.join(os.tmpdir(), "rolescout-db.json"),
  ];
}

async function readLocalStoreFile(): Promise<LocalStoreFile> {
  for (const filePath of resolveLocalStorePaths()) {
    try {
      const raw = await fs.readFile(filePath, "utf8");
      const parsed = JSON.parse(raw) as Partial<LocalStoreFile>;
      return {
        sessions: parsed.sessions ?? {},
        consumedConfirmations: parsed.consumedConfirmations ?? {},
      };
    } catch {
      // Try next fallback location
    }
  }
  return inMemoryFallbackStore;
}

async function writeLocalStoreFile(store: LocalStoreFile): Promise<void> {
  inMemoryFallbackStore = store;
  const serialized = JSON.stringify(store, null, 2);

  for (const filePath of resolveLocalStorePaths()) {
    try {
      const dir = path.dirname(filePath);
      await fs.mkdir(dir, { recursive: true });
      const tempPath = `${filePath}.${crypto.randomUUID()}.tmp`;
      await fs.writeFile(tempPath, serialized, "utf8");
      await fs.rename(tempPath, filePath);
      return;
    } catch {
      // Try /tmp fallback when repository filesystem is read-only
    }
  }
}

async function withLocalStoreLock<T>(
  mutator: (store: LocalStoreFile) => Promise<T> | T
): Promise<T> {
  let result!: T;
  const nextOp = fileWriteQueue.then(async () => {
    const store = await readLocalStoreFile();
    result = await mutator(store);
    await writeLocalStoreFile(store);
  });
  fileWriteQueue = nextOp.catch(() => undefined);
  await nextOp;
  return result;
}

function getOrCreateSessionBucket(
  store: LocalStoreFile,
  sessionId: string
): SessionBucketData {
  const existing = store.sessions[sessionId];
  if (existing) {
    return existing;
  }
  const fresh: SessionBucketData = {
    profile: { ...DEFAULT_SERVER_PROFILE },
    applications: [],
    searchRuns: [],
    discoveredUrls: [],
    auditLogs: [],
  };
  store.sessions[sessionId] = fresh;
  return fresh;
}

function normalizeUrlForKey(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    return `${parsed.hostname.toLowerCase().replace(/^www\./, "")}${parsed.pathname.replace(/\/+$/, "")}`;
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

interface PgProfileRow {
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

interface PgApplicationRow {
  id: string;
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
  created_at: Date | string;
  updated_at: Date | string;
}

function mapPgAppRow(row: PgApplicationRow): TrackedApplication {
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
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
    history: Array.isArray(row.history) ? row.history : [],
  });
}

export async function getWorkspaceSnapshot(
  sessionId: string,
  dbCtx?: RepositoryDbContext
): Promise<WorkspaceSnapshot> {
  if (dbCtx?.supabase) {
    return getSupabaseWorkspaceSnapshot(
      dbCtx.supabase,
      sessionId,
      DEFAULT_SERVER_PROFILE
    );
  }
  const mode = getStorageDriverMode();
  if (mode === "supabase") {
    throw new UnauthorizedError("Authenticated Supabase session required.");
  }
  if (mode === "postgres") {
    const pool = await ensurePgSchema();
    await ensurePgSession(pool, sessionId);

    const [profileRes, appsRes, runsRes, oppsRes, auditRes] = await Promise.all([
      pool.query<PgProfileRow>(
        `SELECT name, role, education, course, experience_level, skills, preferred_locations, preferred_roles, remote_preference, interests, language, tone
         FROM user_profiles WHERE session_id = $1`,
        [sessionId]
      ),
      pool.query<PgApplicationRow>(
        `SELECT * FROM applications WHERE session_id = $1 ORDER BY updated_at DESC`,
        [sessionId]
      ),
      pool.query<{
        id: string;
        prompt: string;
        language: "en" | "ta" | "hi";
        tone: "concise" | "warm" | "direct";
        status: string;
        result_count: number;
        top_company: string | null;
        top_fit_score: number | null;
        created_at: Date;
      }>(
        `SELECT id, prompt, language, tone, status, result_count, top_company, top_fit_score, created_at
         FROM search_runs WHERE session_id = $1 ORDER BY created_at DESC LIMIT 20`,
        [sessionId]
      ),
      pool.query<{ total: string }>(
        `SELECT COUNT(*)::text AS total FROM discovered_opportunities WHERE session_id = $1`,
        [sessionId]
      ),
      pool.query<{
        id: string;
        action_id: string;
        action_type: "sandbox_outreach_dispatch";
        target_count: number;
        recipients: unknown;
        status: AuditTrailEntry["status"];
        detail: string;
        created_at: Date;
      }>(
        `SELECT id, action_id, action_type, target_count, recipients, status, detail, created_at
         FROM audit_logs WHERE session_id = $1 ORDER BY created_at DESC LIMIT 25`,
        [sessionId]
      ),
    ]);

    const pRow = profileRes.rows[0];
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
      : { ...DEFAULT_SERVER_PROFILE };

    return {
      storageMode: "postgres",
      profile,
      applications: appsRes.rows.map(mapPgAppRow),
      searchRuns: runsRes.rows.map((row) => ({
        id: row.id,
        timestamp: row.created_at.toISOString(),
        prompt: row.prompt,
        language: row.language,
        tone: row.tone,
        status: row.status,
        resultCount: row.result_count,
        topCompany: row.top_company,
        topFitScore: row.top_fit_score,
      })),
      auditLogs: auditRes.rows.map((row) => ({
        id: row.id,
        actionId: row.action_id,
        actionType: row.action_type,
        targetCount: row.target_count,
        recipients: Array.isArray(row.recipients)
          ? row.recipients.filter((r): r is string => typeof r === "string")
          : [],
        status: row.status,
        detail: row.detail,
        createdAt: row.created_at.toISOString(),
      })),
      discoveredCount: Number.parseInt(oppsRes.rows[0]?.total ?? "0", 10) || 0,
      recentOpportunities: [],
    };
  }

  const store = await readLocalStoreFile();
  const bucket = store.sessions[sessionId];
  if (!bucket) {
    return {
      storageMode: "local-file",
      profile: { ...DEFAULT_SERVER_PROFILE },
      applications: [],
      searchRuns: [],
      auditLogs: [],
      discoveredCount: 0,
      recentOpportunities: [],
    };
  }

  return {
    storageMode: "local-file",
    profile: bucket.profile,
    applications: bucket.applications,
    searchRuns: bucket.searchRuns,
    auditLogs: bucket.auditLogs,
    discoveredCount: bucket.discoveredUrls.length,
    recentOpportunities: [],
  };
}

export async function saveWorkspaceProfile(
  sessionId: string,
  rawProfile: UserProfile,
  dbCtx?: RepositoryDbContext
): Promise<UserProfile> {
  if (dbCtx?.supabase) {
    return saveSupabaseProfile(
      dbCtx.supabase,
      sessionId,
      Boolean(dbCtx.isAnonymous ?? true),
      rawProfile
    );
  }
  const mode = getStorageDriverMode();
  if (mode === "supabase") {
    throw new UnauthorizedError("Authenticated Supabase session required.");
  }
  const profile = UserProfileSchema.parse(rawProfile);

  if (mode === "postgres") {
    const pool = await ensurePgSchema();
    await ensurePgSession(pool, sessionId);
    await pool.query(
      `INSERT INTO user_profiles (
        session_id, name, role, education, course, experience_level, skills,
        preferred_locations, preferred_roles, remote_preference, interests, language, tone, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9::jsonb,$10,$11::jsonb,$12,$13,NOW())
      ON CONFLICT (session_id) DO UPDATE SET
        name = EXCLUDED.name,
        role = EXCLUDED.role,
        education = EXCLUDED.education,
        course = EXCLUDED.course,
        experience_level = EXCLUDED.experience_level,
        skills = EXCLUDED.skills,
        preferred_locations = EXCLUDED.preferred_locations,
        preferred_roles = EXCLUDED.preferred_roles,
        remote_preference = EXCLUDED.remote_preference,
        interests = EXCLUDED.interests,
        language = EXCLUDED.language,
        tone = EXCLUDED.tone,
        updated_at = NOW()`,
      [
        sessionId,
        profile.name,
        profile.role,
        profile.education,
        profile.course,
        profile.experienceLevel,
        JSON.stringify(profile.skills),
        JSON.stringify(profile.preferredLocations),
        JSON.stringify(profile.preferredRoles),
        profile.remotePreference,
        JSON.stringify(profile.interests),
        profile.language,
        profile.tone,
      ]
    );
    return profile;
  }

  return withLocalStoreLock((store) => {
    const bucket = getOrCreateSessionBucket(store, sessionId);
    bucket.profile = profile;
    return profile;
  });
}

export async function recordSearchRunAndOpportunities(
  sessionId: string,
  run: StoredSearchRun,
  roles: RoleResult[],
  dbCtx?: RepositoryDbContext
): Promise<void> {
  if (dbCtx?.supabase) {
    await recordSupabaseSearchRun(
      dbCtx.supabase,
      sessionId,
      run,
      roles,
      normalizeUrlForKey
    );
    return;
  }
  const mode = getStorageDriverMode();
  if (mode === "supabase") {
    throw new UnauthorizedError("Authenticated Supabase session required.");
  }
  if (mode === "postgres") {
    const pool = await ensurePgSchema();
    await ensurePgSession(pool, sessionId);
    await pool.query(
      `INSERT INTO search_runs (id, session_id, prompt, language, tone, status, result_count, top_company, top_fit_score, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status`,
      [
        run.id,
        sessionId,
        run.prompt,
        run.language,
        run.tone,
        run.status,
        run.resultCount,
        run.topCompany,
        run.topFitScore,
        run.timestamp,
      ]
    );

    for (const role of roles) {
      await pool.query(
        `INSERT INTO discovered_opportunities (id, session_id, company, role_title, location, source_url, fit_score, payload)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb)
         ON CONFLICT (session_id, source_url) DO UPDATE SET
           fit_score = EXCLUDED.fit_score,
           payload = EXCLUDED.payload,
           discovered_at = NOW()`,
        [
          `${sessionId}:${normalizeUrlForKey(role.sourceUrl)}`,
          sessionId,
          role.company,
          role.roleTitle,
          role.location,
          role.sourceUrl,
          role.fitScore,
          JSON.stringify(role),
        ]
      );
    }
    return;
  }

  await withLocalStoreLock((store) => {
    const bucket = getOrCreateSessionBucket(store, sessionId);
    bucket.searchRuns = [
      run,
      ...bucket.searchRuns.filter((item) => item.id !== run.id),
    ].slice(0, 20);

    const seen = new Set(bucket.discoveredUrls);
    for (const role of roles) {
      seen.add(normalizeUrlForKey(role.sourceUrl));
    }
    bucket.discoveredUrls = Array.from(seen).slice(-200);
  });
}

export async function upsertTrackedApplication(
  sessionId: string,
  input: CreateApplicationInput,
  dbCtx?: RepositoryDbContext
): Promise<TrackedApplication> {
  if (dbCtx?.supabase) {
    return upsertSupabaseApplication(dbCtx.supabase, sessionId, input);
  }
  const mode = getStorageDriverMode();
  if (mode === "supabase") {
    throw new UnauthorizedError("Authenticated Supabase session required.");
  }
  const nowIso = new Date().toISOString();
  const normalizedKey = normalizeUrlForKey(input.sourceUrl);

  if (mode === "postgres") {
    const pool = await ensurePgSchema();
    await ensurePgSession(pool, sessionId);

    const existing = await pool.query<PgApplicationRow>(
      `SELECT * FROM applications WHERE session_id = $1 AND source_url = $2`,
      [sessionId, input.sourceUrl]
    );

    const prevRow = existing.rows[0];
    if (prevRow) {
      const mappedPrev = mapPgAppRow(prevRow);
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

      const updatedRes = await pool.query<PgApplicationRow>(
        `UPDATE applications
         SET status = $1, notes = $2, follow_up_date = $3, history = $4::jsonb, updated_at = NOW()
         WHERE id = $5 AND session_id = $6
         RETURNING *`,
        [
          input.status,
          input.notes || mappedPrev.notes,
          input.followUpDate ?? mappedPrev.followUpDate,
          JSON.stringify(nextHistory),
          mappedPrev.id,
          sessionId,
        ]
      );
      return mapPgAppRow(updatedRes.rows[0] ?? prevRow);
    }

    const appId = crypto.randomUUID();
    const initialHistory = [
      {
        timestamp: nowIso,
        status: input.status,
        note: input.notes || "Saved from RoleScout search",
      },
    ];

    const inserted = await pool.query<PgApplicationRow>(
      `INSERT INTO applications (
        id, session_id, role_id, company, role_title, location, work_arrangement,
        source_url, source_badge, posted_label, fit_score, github_org, github_verified,
        matched_skills, missing_skills, status, notes, follow_up_date, history, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15::jsonb,$16,$17,$18,$19::jsonb,$20,$20)
      RETURNING *`,
      [
        appId,
        sessionId,
        input.roleId,
        input.company,
        input.roleTitle,
        input.location,
        input.workArrangement,
        input.sourceUrl,
        input.sourceBadge ?? null,
        input.postedLabel ?? null,
        input.fitScore,
        input.githubOrg,
        input.githubVerified,
        JSON.stringify(input.matchedSkills),
        JSON.stringify(input.missingSkills),
        input.status,
        input.notes,
        input.followUpDate,
        JSON.stringify(initialHistory),
        nowIso,
      ]
    );

    const row = inserted.rows[0];
    if (!row) {
      throw new Error("Failed to persist application");
    }
    return mapPgAppRow(row);
  }

  return withLocalStoreLock((store) => {
    const bucket = getOrCreateSessionBucket(store, sessionId);
    const existingIndex = bucket.applications.findIndex(
      (app) => normalizeUrlForKey(app.sourceUrl) === normalizedKey
    );

    if (existingIndex !== -1) {
      const existingApp = bucket.applications[existingIndex];
      if (!existingApp) {
        throw new NotFoundError("Application record could not be read.");
      }
      const nextHistory =
        input.status !== existingApp.status
          ? [
              ...existingApp.history,
              {
                timestamp: nowIso,
                status: input.status,
                note: input.notes || undefined,
              },
            ]
          : existingApp.history;

      const updated: TrackedApplication = {
        ...existingApp,
        status: input.status,
        notes: input.notes || existingApp.notes,
        followUpDate:
          input.followUpDate !== undefined
            ? input.followUpDate
            : existingApp.followUpDate,
        updatedAt: nowIso,
        history: nextHistory,
      };
      bucket.applications[existingIndex] = updated;
      return updated;
    }

    const created: TrackedApplication = TrackedApplicationSchema.parse({
      id: crypto.randomUUID(),
      roleId: input.roleId,
      company: input.company,
      roleTitle: input.roleTitle,
      location: input.location,
      workArrangement: input.workArrangement,
      sourceUrl: input.sourceUrl,
      sourceBadge: input.sourceBadge,
      postedLabel: input.postedLabel,
      fitScore: input.fitScore,
      githubOrg: input.githubOrg,
      githubVerified: input.githubVerified,
      matchedSkills: input.matchedSkills,
      missingSkills: input.missingSkills,
      status: input.status,
      notes: input.notes,
      followUpDate: input.followUpDate,
      createdAt: nowIso,
      updatedAt: nowIso,
      history: [
        {
          timestamp: nowIso,
          status: input.status,
          note: input.notes || "Saved from RoleScout search",
        },
      ],
    });

    bucket.applications.unshift(created);
    return created;
  });
}

export async function updateTrackedApplication(
  sessionId: string,
  applicationId: string,
  patch: UpdateApplicationInput,
  dbCtx?: RepositoryDbContext
): Promise<TrackedApplication> {
  if (dbCtx?.supabase) {
    return updateSupabaseApplication(
      dbCtx.supabase,
      sessionId,
      applicationId,
      patch
    );
  }
  const mode = getStorageDriverMode();
  if (mode === "supabase") {
    throw new UnauthorizedError("Authenticated Supabase session required.");
  }
  const nowIso = new Date().toISOString();

  if (mode === "postgres") {
    const pool = await ensurePgSchema();
    const existingRes = await pool.query<PgApplicationRow>(
      `SELECT * FROM applications WHERE id = $1 AND session_id = $2`,
      [applicationId, sessionId]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      throw new NotFoundError("Tracked application not found in your workspace.");
    }

    const mapped = mapPgAppRow(existing);
    const nextStatus = patch.status ?? mapped.status;
    const nextNotes = patch.notes !== undefined ? patch.notes : mapped.notes;
    const nextFollowUp =
      patch.followUpDate !== undefined ? patch.followUpDate : mapped.followUpDate;
    const nextHistory =
      patch.status && patch.status !== mapped.status
        ? [
            ...mapped.history,
            { timestamp: nowIso, status: patch.status, note: patch.notes },
          ]
        : mapped.history;

    const updatedRes = await pool.query<PgApplicationRow>(
      `UPDATE applications
       SET status = $1, notes = $2, follow_up_date = $3, history = $4::jsonb, updated_at = NOW()
       WHERE id = $5 AND session_id = $6
       RETURNING *`,
      [
        nextStatus,
        nextNotes,
        nextFollowUp,
        JSON.stringify(nextHistory),
        applicationId,
        sessionId,
      ]
    );
    const updatedRow = updatedRes.rows[0];
    if (!updatedRow) {
      throw new NotFoundError("Tracked application not found in your workspace.");
    }
    return mapPgAppRow(updatedRow);
  }

  return withLocalStoreLock((store) => {
    const bucket = getOrCreateSessionBucket(store, sessionId);
    const idx = bucket.applications.findIndex((item) => item.id === applicationId);
    if (idx === -1) {
      throw new NotFoundError("Tracked application not found in your workspace.");
    }

    const existing = bucket.applications[idx];
    if (!existing) {
      throw new NotFoundError("Tracked application not found in your workspace.");
    }

    const nextStatus = patch.status ?? existing.status;
    const nextHistory =
      patch.status && patch.status !== existing.status
        ? [
            ...existing.history,
            { timestamp: nowIso, status: patch.status, note: patch.notes },
          ]
        : existing.history;

    const updated: TrackedApplication = {
      ...existing,
      status: nextStatus,
      notes: patch.notes !== undefined ? patch.notes : existing.notes,
      followUpDate:
        patch.followUpDate !== undefined
          ? patch.followUpDate
          : existing.followUpDate,
      updatedAt: nowIso,
      history: nextHistory,
    };

    bucket.applications[idx] = updated;
    return updated;
  });
}

export async function deleteTrackedApplication(
  sessionId: string,
  applicationId: string,
  dbCtx?: RepositoryDbContext
): Promise<void> {
  if (dbCtx?.supabase) {
    await deleteSupabaseApplication(dbCtx.supabase, sessionId, applicationId);
    return;
  }
  const mode = getStorageDriverMode();
  if (mode === "supabase") {
    throw new UnauthorizedError("Authenticated Supabase session required.");
  }
  if (mode === "postgres") {
    const pool = await ensurePgSchema();
    const res = await pool.query(
      `DELETE FROM applications WHERE id = $1 AND session_id = $2`,
      [applicationId, sessionId]
    );
    if ((res.rowCount ?? 0) === 0) {
      throw new NotFoundError("Tracked application not found in your workspace.");
    }
    return;
  }

  await withLocalStoreLock((store) => {
    const bucket = getOrCreateSessionBucket(store, sessionId);
    const prevLen = bucket.applications.length;
    bucket.applications = bucket.applications.filter(
      (item) => item.id !== applicationId
    );
    if (bucket.applications.length === prevLen) {
      throw new NotFoundError("Tracked application not found in your workspace.");
    }
  });
}

/**
 * Atomically marks a signed `actionId` as consumed exactly once.
 * Returns `true` if newly consumed, or `false` if already used (replay attempt).
 */
export async function tryConsumeConfirmationNonce(
  actionId: string,
  sessionId: string,
  expiresAt: string,
  dbCtx?: RepositoryDbContext
): Promise<boolean> {
  if (dbCtx?.supabase) {
    return tryConsumeSupabaseNonce(
      dbCtx.supabase,
      actionId,
      sessionId,
      expiresAt
    );
  }
  const mode = getStorageDriverMode();
  if (mode === "supabase") {
    throw new UnauthorizedError("Authenticated Supabase session required.");
  }
  if (mode === "postgres") {
    const pool = await ensurePgSchema();
    await pool.query(
      `DELETE FROM confirmation_consumptions WHERE expires_at < NOW()`
    );
    const res = await pool.query(
      `INSERT INTO confirmation_consumptions (action_id, session_id, expires_at, consumed_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (action_id) DO NOTHING
       RETURNING action_id`,
      [actionId, sessionId, expiresAt]
    );
    return (res.rowCount ?? 0) > 0;
  }

  return withLocalStoreLock((store) => {
    const nowMs = Date.now();
    for (const [id, meta] of Object.entries(store.consumedConfirmations)) {
      const expMs = Date.parse(meta.expiresAt);
      if (!Number.isNaN(expMs) && expMs < nowMs) {
        delete store.consumedConfirmations[id];
      }
    }

    if (store.consumedConfirmations[actionId]) {
      return false;
    }

    store.consumedConfirmations[actionId] = { sessionId, expiresAt };
    return true;
  });
}

export async function appendAuditTrail(
  sessionId: string,
  entry: Omit<AuditTrailEntry, "id" | "createdAt">,
  dbCtx?: RepositoryDbContext
): Promise<void> {
  if (dbCtx?.supabase) {
    await appendSupabaseAuditLog(dbCtx.supabase, sessionId, entry);
    return;
  }
  const mode = getStorageDriverMode();
  if (mode === "supabase") {
    throw new UnauthorizedError("Authenticated Supabase session required.");
  }
  const fullEntry: AuditTrailEntry = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };

  if (mode === "postgres") {
    const pool = await ensurePgSchema();
    await ensurePgSession(pool, sessionId);
    await pool.query(
      `INSERT INTO audit_logs (id, session_id, action_id, action_type, target_count, recipients, status, detail, created_at)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9)`,
      [
        fullEntry.id,
        sessionId,
        fullEntry.actionId,
        fullEntry.actionType,
        fullEntry.targetCount,
        JSON.stringify(fullEntry.recipients),
        fullEntry.status,
        fullEntry.detail,
        fullEntry.createdAt,
      ]
    );
    return;
  }

  await withLocalStoreLock((store) => {
    const bucket = getOrCreateSessionBucket(store, sessionId);
    bucket.auditLogs = [fullEntry, ...bucket.auditLogs].slice(0, 25);
  });
}
