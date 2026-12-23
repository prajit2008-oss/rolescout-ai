"use client";

import type React from "react";
import { useMemo, useState } from "react";
import {
  Bookmark,
  Check,
  ChevronDown,
  Clock,
  Code2,
  ExternalLink,
  FileCheck2,
  GitBranch,
  MapPin,
  MessageSquareText,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { UiLabels } from "@/lib/i18n/labels";
import type { RoleResult } from "@/lib/schemas/agent";

type SortMode = "priority" | "fit" | "recent";

interface ResultsTableProps {
  results: RoleResult[];
  criticSummary: string;
  labels: UiLabels["resultsTable"];
  headerActions?: React.ReactNode;
  trackedUrls?: Set<string>;
  newRoleUrls?: Set<string>;
  onTrackRole?: (role: RoleResult) => Promise<void>;
  onOpenTracker?: () => void;
  onAskAssistant?: (role: RoleResult) => void;
  onOpenProofOfWork?: (role: RoleResult) => void;
  onOpenResumeTailor?: (role: RoleResult) => void;
}

export function ResultsTable({
  results,
  criticSummary,
  labels,
  headerActions,
  trackedUrls,
  newRoleUrls,
  onTrackRole,
  onOpenTracker,
  onAskAssistant,
  onOpenProofOfWork,
  onOpenResumeTailor,
}: ResultsTableProps) {
  const [sortMode, setSortMode] = useState<SortMode>("priority");
  const [filterQuery, setFilterQuery] = useState<string>("");
  const [githubOnly, setGithubOnly] = useState<boolean>(false);
  const [modeFilter, setModeFilter] = useState<"all" | "remote" | "hybrid" | "onsite">("all");
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSavedRole = (role: RoleResult) => {
    setSavedIds((previous) => {
      const next = new Set(previous);
      if (next.has(role.id)) {
        next.delete(role.id);
      } else {
        next.add(role.id);
      }
      return next;
    });

    if (onTrackRole && !trackedUrls?.has(role.sourceUrl)) {
      setSavingRoleId(role.id);
      void onTrackRole(role).finally(() => setSavingRoleId(null));
    }
  };

  const recentCount = useMemo(
    () => results.filter((r) => (r.recencyScore ?? 75) >= 65).length,
    [results]
  );

  const topFit = useMemo(
    () => results.reduce((max, r) => Math.max(max, r.fitScore), 0),
    [results]
  );

  const displayedResults = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    const filtered = results.filter((role) => {
      if (githubOnly && !role.githubVerified) {
        return false;
      }
      if (modeFilter !== "all" && role.workArrangement !== modeFilter) {
        return false;
      }
      if (q.length > 0) {
        const haystack = [
          role.company,
          role.roleTitle,
          role.location,
          ...role.matchedSkills,
          ...role.missingSkills,
          ...role.githubTopLanguages,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) {
          return false;
        }
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === "fit") {
        return b.fitScore - a.fitScore;
      }
      if (sortMode === "recent") {
        const recencyDiff = (b.recencyScore ?? 0) - (a.recencyScore ?? 0);
        return recencyDiff !== 0 ? recencyDiff : b.fitScore - a.fitScore;
      }
      const rankA = a.priorityRank ?? Number.MAX_SAFE_INTEGER;
      const rankB = b.priorityRank ?? Number.MAX_SAFE_INTEGER;
      if (rankA !== rankB) {
        return rankA - rankB;
      }
      return (b.priorityScore ?? b.fitScore) - (a.priorityScore ?? a.fitScore);
    });
  }, [results, sortMode, filterQuery, githubOnly, modeFilter]);

  return (
    <section aria-labelledby="verified-roles-heading" className="space-y-4">
      {/* Compact Summary + Toolbar */}
      <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="verified-roles-heading"
              className="text-sm font-semibold text-[var(--rs-ink)] flex items-center gap-1.5"
            >
              <ShieldCheck className="h-4 w-4 text-[var(--rs-accent)] shrink-0" aria-hidden="true" />
              <span>{labels.criticTitle}</span>
            </h2>
            <p className="text-xs text-[var(--rs-ink-muted)] mt-0.5 line-clamp-1">
              {criticSummary}
            </p>
          </div>

          {headerActions ? (
            <div className="flex items-center gap-2 shrink-0">{headerActions}</div>
          ) : null}
        </div>

        {/* Clean 3-stat strip */}
        <div className="grid grid-cols-3 divide-x divide-[var(--rs-border)] rounded-lg border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] py-2.5 text-center">
          <div>
            <p className="text-[11px] text-[var(--rs-ink-muted)]">{labels.metricOpenings}</p>
            <p className="font-mono text-base font-semibold text-[var(--rs-ink)] tabular-nums">
              {results.length}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--rs-ink-muted)]">{labels.metricRecent}</p>
            <p className="font-mono text-base font-semibold text-[var(--rs-ink)] tabular-nums">
              {recentCount}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--rs-ink-muted)]">{labels.metricTopPriority}</p>
            <p className="font-mono text-base font-semibold text-[var(--rs-accent)] tabular-nums">
              {topFit}/100
            </p>
          </div>
        </div>

        {/* Single aligned Filter & Sort row */}
        <div className="flex flex-col md:flex-row md:items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search
              className="h-3.5 w-3.5 text-[var(--rs-ink-subtle)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filterQuery}
              onChange={(event) => setFilterQuery(event.target.value)}
              placeholder="Filter company, role, skill, or city..."
              aria-label="Filter scouted roles"
              className="w-full rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] pl-8 pr-7 py-1.5 text-xs text-[var(--rs-ink)] placeholder:text-[var(--rs-ink-subtle)]"
            />
            {filterQuery ? (
              <button
                type="button"
                aria-label="Clear role filter"
                onClick={() => setFilterQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--rs-ink-subtle)] hover:text-[var(--rs-ink)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Sort roles"
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value as SortMode)}
              className="rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--rs-ink)]"
            >
              <option value="priority">Sort: {labels.sortPriority}</option>
              <option value="fit">Sort: {labels.sortFit}</option>
              <option value="recent">Sort: {labels.sortRecent}</option>
            </select>

            <select
              aria-label="Filter by work mode"
              value={modeFilter}
              onChange={(event) =>
                setModeFilter(event.target.value as "all" | "remote" | "hybrid" | "onsite")
              }
              className="rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--rs-ink)]"
            >
              <option value="all">All modes</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">Onsite</option>
            </select>

            <button
              type="button"
              aria-pressed={githubOnly}
              onClick={() => setGithubOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                githubOnly
                  ? "border-[var(--rs-accent-border)] bg-[var(--rs-accent-soft)] text-[var(--rs-accent)]"
                  : "border-[var(--rs-border-strong)] bg-[var(--rs-surface)] text-[var(--rs-ink-muted)] hover:text-[var(--rs-ink)]"
              }`}
            >
              <Code2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>GitHub</span>
            </button>
          </div>
        </div>
      </div>

      {/* Empty Filter State */}
      {displayedResults.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--rs-border-strong)] bg-[var(--rs-surface)] p-8 text-center space-y-2.5">
          <p className="text-sm font-medium text-[var(--rs-ink)]">
            No roles match your current filter
          </p>
          <p className="text-xs text-[var(--rs-ink-muted)]">
            Clear your search term, work mode, or GitHub toggle to see all verified openings.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterQuery("");
              setGithubOnly(false);
              setModeFilter("all");
            }}
            className="inline-flex items-center rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-3 py-1.5 text-xs font-medium text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)]"
          >
            Reset filters
          </button>
        </div>
      ) : null}

      {/* Clean, Aligned Role Cards */}
      <div className="space-y-3.5">
        {displayedResults.map((role, index) => {
          const rankNumber = role.priorityRank ?? index + 1;
          const isTracked =
            Boolean(trackedUrls?.has(role.sourceUrl)) || savedIds.has(role.id);
          const isSaving = savingRoleId === role.id;
          const isExpanded = expandedIds.has(role.id);

          return (
            <article
              key={role.id}
              className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 sm:p-5 space-y-3.5"
            >
              {/* Zone 1: Company / Role / Location + Fit Score */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[var(--rs-ink-subtle)] tabular-nums">
                      #{rankNumber}
                    </span>
                    <h3 className="text-[15px] font-semibold text-[var(--rs-ink)] tracking-tight">
                      {role.company}
                    </h3>
                    {newRoleUrls?.has(role.sourceUrl) ? (
                      <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase bg-[var(--rs-info-bg)] text-[var(--rs-info-ink)]">
                        New
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-[var(--rs-ink-muted)] font-medium">
                    {role.roleTitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-[var(--rs-ink-subtle)]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{role.location}</span>
                    </span>
                    {role.workArrangement && role.workArrangement !== "unspecified" ? (
                      <span className="capitalize">{role.workArrangement}</span>
                    ) : null}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{role.postedLabel ?? labels.recentLabel}</span>
                    </span>
                    {role.githubVerified ? (
                      <span className="inline-flex items-center gap-1 text-[var(--rs-accent)] font-medium">
                        <Code2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>GitHub Verified</span>
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Single clean score box */}
                <div className="flex items-center sm:flex-col sm:items-end justify-between gap-2 shrink-0">
                  <div className="w-28 sm:w-28">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--rs-ink-subtle)]">
                        Fit
                      </span>
                      <span className="font-mono text-sm font-semibold text-[var(--rs-ink)] tabular-nums">
                        {role.fitScore}/100
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full rounded-full bg-[var(--rs-surface-muted)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--rs-accent)]"
                        style={{ width: `${role.fitScore}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Zone 2: Clean 2-col Skill Match */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-[var(--rs-border)]">
                <div className="pt-2.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--rs-ink-subtle)] mb-1.5">
                    Matched
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {role.matchedSkills.length > 0 ? (
                      role.matchedSkills.slice(0, 6).map((skill) => (
                        <span
                          key={skill}
                          className="rounded border border-[var(--rs-accent-border)] bg-[var(--rs-accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--rs-accent)]"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[var(--rs-ink-subtle)]">—</span>
                    )}
                  </div>
                </div>

                <div className="pt-2.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--rs-ink-subtle)] mb-1.5">
                    Gaps
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {role.missingSkills.length > 0 ? (
                      role.missingSkills.slice(0, 6).map((skill) => (
                        <span
                          key={skill}
                          className="rounded border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] px-2 py-0.5 text-[11px] font-medium text-[var(--rs-ink-muted)]"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[var(--rs-ink-subtle)]">None detected</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Zone 3: Focused Action Bar */}
              <div className="pt-2.5 border-t border-[var(--rs-border)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={role.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] transition-colors"
                  >
                    <span>View Posting</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>

                  {isTracked && onOpenTracker ? (
                    <button
                      type="button"
                      onClick={onOpenTracker}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--rs-accent-border)] bg-[var(--rs-accent-soft)] px-2.5 py-1.5 text-xs font-medium text-[var(--rs-accent)]"
                    >
                      <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Saved</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => toggleSavedRole(role)}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--rs-border)] bg-[var(--rs-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--rs-ink-muted)] hover:text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] transition-colors"
                    >
                      <Bookmark className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Save</span>
                    </button>
                  )}

                  {onAskAssistant ? (
                    <button
                      type="button"
                      onClick={() => onAskAssistant(role)}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--rs-border)] bg-[var(--rs-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--rs-ink-muted)] hover:text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)] transition-colors"
                    >
                      <MessageSquareText className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Coach</span>
                    </button>
                  ) : null}
                </div>

                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => toggleExpanded(role.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--rs-ink-muted)] hover:text-[var(--rs-ink)] px-2 py-1"
                >
                  <span>{isExpanded ? "Hide details" : "Details & tools"}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      isExpanded ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>

              {/* Expandable Evidence, Reality Check & Power Tools */}
              {isExpanded ? (
                <div className="pt-3 border-t border-[var(--rs-border)] space-y-3 text-xs">
                  <p className="text-[var(--rs-ink-muted)] leading-relaxed">
                    {role.summary}
                  </p>

                  {role.scoreBreakdown ? (
                    <div className="grid grid-cols-3 gap-2 rounded-lg border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] p-2.5 text-[11px]">
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--rs-ink-muted)]">Skills</span>
                        <span className="font-mono font-semibold text-[var(--rs-ink)] tabular-nums">
                          {role.scoreBreakdown.skillScore}/60
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 border-x border-[var(--rs-border)] px-2">
                        <span className="text-[var(--rs-ink-muted)]">GitHub</span>
                        <span className="font-mono font-semibold text-[var(--rs-ink)] tabular-nums">
                          {role.scoreBreakdown.githubScore}/25
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--rs-ink-muted)]">Location</span>
                        <span className="font-mono font-semibold text-[var(--rs-ink)] tabular-nums">
                          {role.scoreBreakdown.locationScore}/15
                        </span>
                      </div>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2">
                    {role.githubVerified && role.githubOrg ? (
                      <a
                        href={role.githubOrg}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] px-2.5 py-1.5 text-xs font-medium text-[var(--rs-ink)] hover:border-[var(--rs-accent-border)]"
                      >
                        <Code2 className="h-3.5 w-3.5 text-[var(--rs-accent)] shrink-0" aria-hidden="true" />
                        <span>
                          {role.githubTopLanguages.slice(0, 3).join(", ") || "GitHub Org"}
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    ) : null}

                    {onOpenProofOfWork ? (
                      <button
                        type="button"
                        onClick={() => onOpenProofOfWork(role)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--rs-accent-border)] bg-[var(--rs-accent-soft)] px-2.5 py-1.5 text-xs font-medium text-[var(--rs-accent)] hover:bg-[var(--rs-accent-soft-hover)]"
                      >
                        <GitBranch className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>48h Proof-of-Work</span>
                      </button>
                    ) : null}

                    {onOpenResumeTailor ? (
                      <button
                        type="button"
                        onClick={() => onOpenResumeTailor(role)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--rs-border-strong)] bg-[var(--rs-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--rs-ink)] hover:bg-[var(--rs-surface-warm)]"
                      >
                        <FileCheck2 className="h-3.5 w-3.5 text-[var(--rs-accent)] shrink-0" aria-hidden="true" />
                        <span>Tailor Resume Diff</span>
                      </button>
                    ) : null}
                  </div>

                  {role.legitimacy ? (
                    <div className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-surface-warm)] p-3 space-y-1">
                      <p className="inline-flex items-center gap-1.5 font-semibold text-[var(--rs-ink)]">
                        {role.legitimacy.riskLevel === "high" ? (
                          <ShieldAlert className="h-3.5 w-3.5 text-[var(--rs-error-ink)] shrink-0" aria-hidden="true" />
                        ) : (
                          <ShieldCheck className="h-3.5 w-3.5 text-[var(--rs-accent)] shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          {role.legitimacy.label} · Reality Check ({role.legitimacy.score}/100)
                        </span>
                      </p>
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[var(--rs-ink-muted)]">
                        {role.legitimacy.signals.map((sig, sIdx) => (
                          <li key={sIdx}>{sig}</li>
                        ))}
                      </ul>
                      <p className="pt-1 text-[10px] text-[var(--rs-ink-subtle)]">
                        Automated indicators support human review and are not definitive fraud determinations. Always verify directly on the employer&apos;s official site.
                      </p>
                    </div>
                  ) : null}

                  {role.tailoredBullets && role.tailoredBullets.length > 0 ? (
                    <div className="rounded-lg border border-[var(--rs-accent-border)] bg-[var(--rs-accent-soft)] p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="inline-flex items-center gap-1 font-semibold text-[var(--rs-accent)] text-[11px]">
                          <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Resume Highlight Tips</span>
                        </p>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--rs-surface)] border border-[var(--rs-accent-border)] text-[var(--rs-accent)]">
                          AI Suggestion
                        </span>
                      </div>
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[var(--rs-ink)]">
                        {role.tailoredBullets.map((b, bIdx) => (
                          <li key={bIdx}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <div className="space-y-1 text-[11px] text-[var(--rs-ink-subtle)]">
                    {(role.verificationEvidence || role.githubVerificationEvidence) ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-[var(--rs-accent-border)] bg-[var(--rs-accent-soft)] text-[var(--rs-accent)]">
                          Extracted Fact
                        </span>
                        <span>
                          {[role.verificationEvidence, role.githubVerificationEvidence]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </div>
                    ) : null}
                    <p>{role.criticNote}</p>
                  </div>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
