"use client";

import {
  ArrowRight,
  Bookmark,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Compass,
  Database,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { AuthSessionSummary } from "@/components/AuthGate";
import type {
  AuditTrailEntry,
  TrackedApplication,
  UserProfile,
} from "@/lib/schemas/agent";
import type { StoredSearchRun, StorageDriverMode } from "@/lib/db/repository";

interface DashboardPanelProps {
  profile: UserProfile;
  authSession: AuthSessionSummary;
  applications: TrackedApplication[];
  searchRuns: StoredSearchRun[];
  auditLogs: AuditTrailEntry[];
  discoveredCount: number;
  storageMode: StorageDriverMode;
  onStartSearch: () => void;
  onOpenTracker: () => void;
  onOpenAssistant: () => void;
  onOpenProfile: () => void;
  onOpenUpgradeAccount: () => void;
  onQuickPrompt: (prompt: string) => void;
}

export function DashboardPanel({
  profile,
  authSession,
  applications,
  searchRuns,
  auditLogs,
  discoveredCount,
  storageMode,
  onStartSearch,
  onOpenTracker,
  onOpenAssistant,
  onOpenProfile,
  onOpenUpgradeAccount,
  onQuickPrompt,
}: DashboardPanelProps) {
  const savedOrInterested = applications.filter(
    (app) => app.status === "saved" || app.status === "interested"
  ).length;
  const activePipeline = applications.filter((app) =>
    ["applied", "assessment", "interview", "offer"].includes(app.status)
  ).length;
  const upcomingFollowUps = applications.filter(
    (app) => Boolean(app.followUpDate) && app.status !== "rejected"
  );

  const recommendations: Array<{ title: string; actionLabel: string; onClick: () => void }> = [];
  if (profile.name.trim().length === 0 || profile.education.trim().length === 0) {
    recommendations.push({
      title: "Complete your name, degree, and skills to improve fit-score accuracy and outreach tone.",
      actionLabel: "Edit Profile",
      onClick: onOpenProfile,
    });
  }
  if (discoveredCount === 0) {
    recommendations.push({
      title: "Run your first natural-language career search to discover verified roles.",
      actionLabel: "Search Roles",
      onClick: () =>
        onQuickPrompt(
          "Find 4 Python backend internships in Bengaluru, verify their tech stack, score my fit, and draft outreach emails."
        ),
    });
  }
  if (savedOrInterested > 0) {
    recommendations.push({
      title: `You have ${savedOrInterested} saved opportunity${savedOrInterested === 1 ? "" : "s"} waiting for status updates or follow-up dates.`,
      actionLabel: "Open Tracker",
      onClick: onOpenTracker,
    });
  }
  if (applications.length > 0) {
    recommendations.push({
      title: "Use the AI Career Assistant to prioritize skill gaps and practice interview questions.",
      actionLabel: "Ask Assistant",
      onClick: onOpenAssistant,
    });
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                <Database className="h-3 w-3 text-teal-600 shrink-0" aria-hidden="true" />
                <span>
                  {storageMode === "supabase"
                    ? authSession.isAnonymous
                      ? "Supabase RLS • Guest Demo Session"
                      : "Supabase RLS • Permanent Account"
                    : storageMode === "postgres"
                      ? "PostgreSQL Workspace Connected"
                      : "Workspace Session Persistence Active"}
                </span>
              </span>
              {authSession.isAnonymous && (
                <button
                  type="button"
                  onClick={onOpenUpgradeAccount}
                  className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                >
                  Create Your Free Account
                </button>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#172033] tracking-tight">
              {authSession.isAnonymous
                ? "Welcome, Guest / Judge Explorer"
                : profile.name.trim()
                  ? `Welcome back, ${profile.name.trim()}`
                  : "Career Workspace Overview"}
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
              {profile.role}
              {profile.education ? ` • ${profile.education}` : ""}
              {profile.skills.length > 0
                ? ` • Core stack: ${profile.skills.slice(0, 5).join(", ")}`
                : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onStartSearch}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Discover Opportunities</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Real Workspace Stats (100% derived from persisted store) */}
      <section aria-label="Workspace metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Discovered Roles</span>
            <Sparkles className="h-4 w-4 text-blue-600 shrink-0" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#172033] tabular-nums mt-2">
            {discoveredCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            From {searchRuns.length} completed {searchRuns.length === 1 ? "search" : "searches"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Saved Opportunities</span>
            <Bookmark className="h-4 w-4 text-teal-600 shrink-0" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#172033] tabular-nums mt-2">
            {savedOrInterested}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Saved &amp; interested roles</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Active Applications</span>
            <Briefcase className="h-4 w-4 text-indigo-600 shrink-0" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#172033] tabular-nums mt-2">
            {activePipeline}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Applied through interview</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Follow-Ups Scheduled</span>
            <CalendarClock className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#172033] tabular-nums mt-2">
            {upcomingFollowUps.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Tracked reminder dates</p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Recommended Next Steps + Follow-ups */}
        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <h3 className="text-base font-semibold text-[#172033]">
            Recommended Next Steps
          </h3>
          <div className="space-y-3">
            {recommendations.map((rec) => (
              <div
                key={rec.title}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5"
              >
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {rec.title}
                </p>
                <button
                  type="button"
                  onClick={rec.onClick}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors shrink-0"
                >
                  {rec.actionLabel}
                </button>
              </div>
            ))}
          </div>

          {upcomingFollowUps.length > 0 ? (
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Upcoming Follow-Ups
              </h4>
              {upcomingFollowUps.slice(0, 4).map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between gap-2 text-xs rounded-lg border border-slate-200 px-3 py-2"
                >
                  <span className="font-medium text-slate-800 truncate">
                    {app.company} — {app.roleTitle}
                  </span>
                  <span className="font-mono text-slate-600 shrink-0">
                    {app.followUpDate}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </section>

        {/* Right: Recent Activity & Confirmation Audit Log */}
        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <h3 className="text-base font-semibold text-[#172033]">
            Recent Searches &amp; Security Audit Trail
          </h3>

          {searchRuns.length === 0 && auditLogs.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-500 rounded-lg border border-dashed border-slate-200 p-4">
              No searches or approved outreach dispatches recorded yet in this workspace.
            </p>
          ) : (
            <div className="space-y-2.5">
              {searchRuns.slice(0, 4).map((run) => (
                <div
                  key={run.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="font-medium text-slate-700 uppercase">
                      Search • {run.language}
                    </span>
                    <span>{run.resultCount} verified results</span>
                  </div>
                  <p className="text-xs font-medium text-slate-900 line-clamp-1">
                    {run.prompt}
                  </p>
                </div>
              ))}

              {auditLogs.slice(0, 4).map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-3 text-xs"
                >
                  {log.status === "executed" ? (
                    <CheckCircle2
                      className="h-4 w-4 text-teal-600 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <ShieldCheck
                      className="h-4 w-4 text-amber-600 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 uppercase text-[11px]">
                        {log.status.replace("_", " ")}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {log.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <p className="text-slate-600 mt-0.5">{log.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
