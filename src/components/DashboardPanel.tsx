"use client";

import {
  ArrowRight,
  Bookmark,
  Briefcase,
  CalendarClock,
  Compass,
  Sparkles,
} from "lucide-react";
import type { AuthSessionSummary } from "@/components/AuthGate";
import type { StoredSearchRun } from "@/lib/db/repository";
import type { TrackedApplication, UserProfile } from "@/lib/schemas/agent";

interface DashboardPanelProps {
  profile: UserProfile;
  authSession: AuthSessionSummary;
  applications: TrackedApplication[];
  searchRuns: StoredSearchRun[];
  discoveredCount: number;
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
  discoveredCount,
  onStartSearch,
  onOpenTracker,
  onOpenAssistant,
  onOpenProfile,
  onOpenUpgradeAccount,
  onQuickPrompt,
}: DashboardPanelProps) {
  const savedCount = applications.filter(
    (app) => app.status === "saved" || app.status === "interested"
  ).length;
  const activeCount = applications.filter((app) =>
    ["applied", "assessment", "interview", "offer"].includes(app.status)
  ).length;
  const followUps = applications
    .filter((app) => Boolean(app.followUpDate) && app.status !== "rejected")
    .sort((a, b) => (a.followUpDate ?? "").localeCompare(b.followUpDate ?? ""));

  const kpis = [
    {
      label: "Roles Found",
      value: discoveredCount,
      hint: `${searchRuns.length} ${searchRuns.length === 1 ? "search" : "searches"}`,
      icon: Sparkles,
      onClick: onStartSearch,
    },
    {
      label: "Saved",
      value: savedCount,
      hint: "Shortlisted",
      icon: Bookmark,
      onClick: onOpenTracker,
    },
    {
      label: "Active",
      value: activeCount,
      hint: "Applied & beyond",
      icon: Briefcase,
      onClick: onOpenTracker,
    },
    {
      label: "Follow-Ups",
      value: followUps.length,
      hint: "Scheduled dates",
      icon: CalendarClock,
      onClick: onOpenTracker,
    },
  ] as const;

  const greeting = authSession.isAnonymous
    ? "Guest Workspace"
    : profile.name.trim()
      ? `Welcome back, ${profile.name.trim()}`
      : "Overview";

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Compact Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[var(--rs-border)]">
        <div className="space-y-1 min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--rs-ink)]">
            {greeting}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--rs-ink-muted)] truncate">
            {profile.role}
            {profile.skills.length > 0 ? ` · ${profile.skills.length} skills active` : ""}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {authSession.isAnonymous ? (
            <button
              type="button"
              onClick={onOpenUpgradeAccount}
              className="rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-3 py-2 text-xs font-medium text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] transition-colors whitespace-nowrap"
            >
              Save Account
            </button>
          ) : null}
          <button
            type="button"
            onClick={onStartSearch}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--rs-accent)] hover:bg-[var(--rs-accent-hover)] px-3.5 py-2 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap"
          >
            <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>New Search</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Balanced 4-Card Bento Metrics */}
      <section
        aria-label="Workspace metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="text-left rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 sm:p-5 hover:border-[var(--rs-border-strong)] transition-colors flex flex-col justify-between min-h-[112px]"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="text-xs font-medium text-[var(--rs-ink-muted)]">
                  {item.label}
                </span>
                <Icon
                  className="h-4 w-4 text-[var(--rs-ink-subtle)] shrink-0"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-3">
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-[var(--rs-ink)] tabular-nums leading-none">
                  {item.value}
                </p>
                <p className="text-[11px] text-[var(--rs-ink-subtle)] mt-1.5">
                  {item.hint}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Two Clean Balanced Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Recent Searches */}
        <section className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--rs-ink)]">
              Recent Searches
            </h2>
            <button
              type="button"
              onClick={onStartSearch}
              className="text-xs font-medium text-[var(--rs-accent)] hover:underline"
            >
              Discover →
            </button>
          </div>

          {searchRuns.length === 0 ? (
            <div className="flex-1 flex flex-col items-start justify-center rounded-lg border border-dashed border-[var(--rs-border-strong)] bg-[var(--rs-surface-warm)] p-5 gap-3">
              <p className="text-xs text-[var(--rs-ink-muted)] leading-relaxed">
                No searches yet. Run a quick Python internship search to populate your shortlist.
              </p>
              <button
                type="button"
                onClick={() =>
                  onQuickPrompt(
                    "Find 4 Python backend internships in Bengaluru, verify their GitHub tech stack, score my fit, and draft outreach emails."
                  )
                }
                className="rounded-md bg-[var(--rs-accent)] hover:bg-[var(--rs-accent-hover)] px-3 py-1.5 text-xs font-medium text-white transition-colors"
              >
                Run Sample Search
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--rs-border)]">
              {searchRuns.slice(0, 4).map((run) => (
                <li key={run.id} className="py-3 first:pt-1 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onQuickPrompt(run.prompt)}
                    className="w-full text-left group space-y-1"
                  >
                    <p className="text-xs sm:text-sm font-medium text-[var(--rs-ink)] group-hover:text-[var(--rs-accent)] transition-colors line-clamp-1">
                      {run.prompt}
                    </p>
                    <p className="text-[11px] font-mono text-[var(--rs-ink-subtle)]">
                      {run.resultCount} roles · {run.language.toUpperCase()}
                      {run.topCompany ? ` · Top: ${run.topCompany}` : ""}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Follow-Ups & Quick Actions */}
        <section className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--rs-ink)]">
              Upcoming Follow-Ups
            </h2>
            <button
              type="button"
              onClick={onOpenTracker}
              className="text-xs font-medium text-[var(--rs-accent)] hover:underline"
            >
              Tracker →
            </button>
          </div>

          {followUps.length === 0 ? (
            <div className="flex-1 flex flex-col items-start justify-center rounded-lg border border-dashed border-[var(--rs-border-strong)] bg-[var(--rs-surface-warm)] p-5 gap-3">
              <p className="text-xs text-[var(--rs-ink-muted)] leading-relaxed">
                No follow-ups scheduled yet. Save a role or send a draft to track reminders here.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-3 py-1.5 text-xs font-medium text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] transition-colors"
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={onOpenAssistant}
                  className="rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-3 py-1.5 text-xs font-medium text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] transition-colors"
                >
                  Ask Coach
                </button>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--rs-border)]">
              {followUps.slice(0, 4).map((app) => (
                <li
                  key={app.id}
                  className="py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-[var(--rs-ink)] truncate">
                      {app.company}
                    </p>
                    <p className="text-[11px] text-[var(--rs-ink-muted)] truncate">
                      {app.roleTitle}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--rs-ink-subtle)] bg-[var(--rs-surface-warm)] border border-[var(--rs-border)] rounded px-2 py-0.5 shrink-0 tabular-nums">
                    {app.followUpDate}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
