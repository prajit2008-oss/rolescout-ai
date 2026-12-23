"use client";

import type React from "react";
import { useMemo, useState } from "react";
import {
  Bookmark,
  Check,
  Clock,
  Code2,
  ExternalLink,
  FileCheck2,
  GitBranch,
  MapPin,
  MessageSquareText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { UiLabels } from "@/lib/i18n/labels";
import type { ConfidenceLevel, RoleResult } from "@/lib/schemas/agent";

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

function getScoreBarClass(fitScore: number): string {
  if (fitScore >= 70) {
    return "bg-emerald-600";
  }
  if (fitScore >= 45) {
    return "bg-indigo-600";
  }
  return "bg-amber-500";
}

function getConfidencePill(
  confidence: ConfidenceLevel,
  labels: UiLabels["resultsTable"]
): {
  label: string;
  dotClass: string;
} {
  switch (confidence) {
    case "high":
      return {
        label: labels.confidenceHigh,
        dotClass: "bg-emerald-500",
      };
    case "medium":
      return {
        label: labels.confidenceMedium,
        dotClass: "bg-indigo-500",
      };
    case "low":
    default:
      return {
        label: labels.confidenceLow,
        dotClass: "bg-amber-500",
      };
  }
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
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());
  const [savedOnly, setSavedOnly] = useState<boolean>(false);
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);
  const [expandedLegitimacyId, setExpandedLegitimacyId] = useState<string | null>(null);

  const toggleSavedRole = (role: RoleResult) => {
    setSavedIds((previous) => {
      const next = new Set(previous);
      if (next.has(role.id)) {
        next.delete(role.id);
        if (next.size === 0) {
          setSavedOnly(false);
        }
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
    const filtered =
      savedOnly && savedIds.size > 0
        ? results.filter((role) => savedIds.has(role.id))
        : results;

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
  }, [results, sortMode, savedOnly, savedIds]);

  const sortOptions: ReadonlyArray<{ mode: SortMode; label: string }> = [
    { mode: "priority", label: labels.sortPriority },
    { mode: "fit", label: labels.sortFit },
    { mode: "recent", label: labels.sortRecent },
  ];

  return (
    <section
      aria-labelledby="verified-roles-heading"
      className="space-y-4"
    >
      {/* Self-Check Critic Banner */}
      <div className="rounded-xl border border-slate-200 border-l-4 border-l-emerald-600 bg-white p-5 shadow-sm space-y-3.5">
        <div className="flex items-start gap-3 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="verified-roles-heading"
              className="text-sm font-semibold text-slate-900"
            >
              {labels.criticTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
              {criticSummary}
            </p>
          </div>
        </div>

        {/* Metrics Summary Strip */}
        <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 sm:px-3 py-2.5 text-xs">
          <div>
            <p className="text-[11px] text-slate-500 leading-tight">
              {labels.metricOpenings}
            </p>
            <p className="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
              {results.length}
            </p>
          </div>
          <div className="border-x border-slate-200 px-2 sm:px-3">
            <p className="text-[11px] text-slate-500 leading-tight">
              {labels.metricRecent}
            </p>
            <p className="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
              {recentCount}
            </p>
          </div>
          <div className="pl-1">
            <p className="text-[11px] text-slate-500 leading-tight">
              {labels.metricTopPriority}
            </p>
            <p className="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
              {topFit}/100
            </p>
          </div>
        </div>

        {/* Sort + Bookmark Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500 mr-0.5">
              {labels.sortLabel}
            </span>
            {sortOptions.map((option) => {
              const isSelected = sortMode === option.mode;
              return (
                <button
                  key={option.mode}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSortMode(option.mode)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                    isSelected
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {savedIds.size > 0 ? (
            <button
              type="button"
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                savedOnly
                  ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Bookmark className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                {labels.savedOnlyLabel} ({savedIds.size})
              </span>
            </button>
          ) : null}
        </div>

        {headerActions ? (
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
            {headerActions}
          </div>
        ) : null}
      </div>

      {/* Role Cards Stack */}
      <div className="space-y-4">
        {displayedResults.map((role, index) => {
          const scoreBarClass = getScoreBarClass(role.fitScore);
          const confidencePill = getConfidencePill(role.confidence, labels);
          const rankNumber = role.priorityRank ?? index + 1;
          const isTracked =
            Boolean(trackedUrls?.has(role.sourceUrl)) || savedIds.has(role.id);
          const isSavingThisRole = savingRoleId === role.id;

          return (
            <article
              key={role.id}
              className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 sm:p-6 space-y-4"
            >
              {/* Top Row: Priority Rank, Company, Role, Location + Fit Score & Confidence */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                        rankNumber === 1
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 border border-slate-200 text-slate-700"
                      }`}
                    >
                      #{rankNumber} {labels.priorityBadgePrefix}
                    </span>
                    {newRoleUrls?.has(role.sourceUrl) ? (
                      <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-700">
                        New
                      </span>
                    ) : null}
                    <h3 className="text-base font-semibold text-slate-900 tracking-tight">
                      {role.company}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      <MapPin
                        className="h-3 w-3 text-slate-500 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{role.location}</span>
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-700">
                    {role.roleTitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {role.sourceBadge ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0"
                        />
                        <span>
                          {labels.verifiedSourcePrefix}: {role.sourceBadge}
                        </span>
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      <Clock className="h-3 w-3 text-slate-500 shrink-0" aria-hidden="true" />
                      <span>{role.postedLabel ?? labels.recentLabel}</span>
                    </span>
                    {role.workArrangement && role.workArrangement !== "unspecified" ? (
                      <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 capitalize">
                        {role.workArrangement}
                      </span>
                    ) : null}
                    {role.experienceRequired ? (
                      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                        {role.experienceRequired}
                      </span>
                    ) : null}
                    {role.legitimacy ? (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedLegitimacyId((prev) =>
                            prev === role.id ? null : role.id
                          )
                        }
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                          role.legitimacy.riskLevel === "high"
                            ? "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100"
                            : role.legitimacy.riskLevel === "caution"
                              ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                              : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        }`}
                      >
                        {role.legitimacy.riskLevel === "high" ? (
                          <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
                        ) : (
                          <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                        )}
                        <span>{role.legitimacy.label}</span>
                      </button>
                    ) : null}
                  </div>
                  {role.legitimacy && expandedLegitimacyId === role.id ? (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-700 space-y-1">
                      <p className="font-semibold text-slate-900">
                        Ghost-Job &amp; Scam Reality Check ({role.legitimacy.score}/100)
                      </p>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {role.legitimacy.signals.map((sig, sIdx) => (
                          <li key={sIdx}>{sig}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-wrap sm:flex-col items-center sm:items-end justify-between gap-2 w-full sm:w-auto sm:shrink-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isTracked && onOpenTracker ? (
                      <button
                        type="button"
                        onClick={onOpenTracker}
                        className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2 py-1 text-[11px] font-medium text-teal-800 hover:bg-teal-100 transition-colors"
                      >
                        <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{labels.savedRoleButton}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isSavingThisRole}
                        aria-pressed={isTracked}
                        onClick={() => toggleSavedRole(role)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                          isTracked
                            ? "border-teal-300 bg-teal-50 text-teal-800"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                      >
                        {isTracked ? (
                          <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                        ) : (
                          <Bookmark className="h-3 w-3 shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          {isTracked ? labels.savedRoleButton : labels.saveRoleButton}
                        </span>
                      </button>
                    )}

                    {onAskAssistant ? (
                      <button
                        type="button"
                        onClick={() => onAskAssistant(role)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 hover:text-blue-700 transition-colors"
                      >
                        <MessageSquareText className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>Coach</span>
                      </button>
                    ) : null}
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 min-w-[124px]">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                        {labels.fitScoreLabel}
                      </span>
                      <span className="text-sm font-bold text-slate-900 tabular-nums">
                        {role.fitScore}/100
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${scoreBarClass}`}
                        style={{ width: `${role.fitScore}%` }}
                      />
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${confidencePill.dotClass}`}
                    />
                    <span>{confidencePill.label}</span>
                  </span>
                  {onOpenProofOfWork ? (
                    <button
                      type="button"
                      onClick={() => onOpenProofOfWork(role)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                    >
                      <GitBranch className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>48h Proof-of-Work</span>
                    </button>
                  ) : null}

                  {onOpenResumeTailor ? (
                    <button
                      type="button"
                      onClick={() => onOpenResumeTailor(role)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
                    >
                      <FileCheck2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                      <span>Tailor Resume Diff</span>
                    </button>
                  ) : null}
                </div>

                {(role.githubTopRepos?.length || role.githubOpenIssues?.length) ? (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {role.githubTopRepos?.slice(0, 2).map((repo) => (
                      <a
                        key={repo.url}
                        href={repo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-indigo-200 hover:text-indigo-700"
                      >
                        <Code2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{repo.name}</span>
                        {repo.stars > 0 ? (
                          <span className="text-slate-400">★{repo.stars}</span>
                        ) : null}
                      </a>
                    ))}
                    {role.githubOpenIssues?.slice(0, 1).map((issue) => (
                      <a
                        key={issue.url}
                        href={issue.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50/70 px-2 py-0.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 max-w-full"
                      >
                        <GitBranch className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="truncate max-w-[210px]">
                          Issue: {issue.title}
                        </span>
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Explainable Score Breakdown */}
              {role.scoreBreakdown ? (
                <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-[11px]">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-slate-600 truncate">
                      {labels.scoreBreakdownSkills}
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {role.scoreBreakdown.skillScore}/60
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1 border-x border-slate-200 px-2">
                    <span className="text-slate-600 truncate">
                      {labels.scoreBreakdownGithub}
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {role.scoreBreakdown.githubScore}/25
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-slate-600 truncate">
                      {labels.scoreBreakdownLocation}
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {role.scoreBreakdown.locationScore}/15
                    </span>
                  </div>
                </div>
              ) : null}

              {/* Middle Row: Summary + Source & GitHub Verification */}
              <div className="space-y-3">
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                  {role.summary}
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={role.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-700 hover:border-indigo-200 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                  >
                    <span>{labels.sourceLinkLabel}</span>
                    <ExternalLink
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>

                  {role.githubVerified && role.githubOrg ? (
                    <a
                      href={role.githubOrg}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0"
                      />
                      <Code2 className="h-3.5 w-3.5 text-slate-600 shrink-0" aria-hidden="true" />
                      <span>
                        {labels.githubVerifiedLabel}
                        {role.githubTopLanguages.length > 0
                          ? `: ${role.githubTopLanguages.slice(0, 3).join(", ")}`
                          : ""}
                        {role.githubActivitySummary
                          ? ` • ${role.githubActivitySummary}`
                          : ""}
                      </span>
                      <ExternalLink
                        className="h-3 w-3 text-slate-500 shrink-0"
                        aria-hidden="true"
                      />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500">
                      <Code2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{labels.githubUnverifiedLabel}</span>
                    </span>
                  )}
                  {onOpenProofOfWork ? (
                    <button
                      type="button"
                      onClick={() => onOpenProofOfWork(role)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                    >
                      <GitBranch className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>48h Proof-of-Work</span>
                    </button>
                  ) : null}

                  {onOpenResumeTailor ? (
                    <button
                      type="button"
                      onClick={() => onOpenResumeTailor(role)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
                    >
                      <FileCheck2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                      <span>Tailor Resume Diff</span>
                    </button>
                  ) : null}
                </div>

                {(role.githubTopRepos?.length || role.githubOpenIssues?.length) ? (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {role.githubTopRepos?.slice(0, 2).map((repo) => (
                      <a
                        key={repo.url}
                        href={repo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-indigo-200 hover:text-indigo-700"
                      >
                        <Code2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{repo.name}</span>
                        {repo.stars > 0 ? (
                          <span className="text-slate-400">★{repo.stars}</span>
                        ) : null}
                      </a>
                    ))}
                    {role.githubOpenIssues?.slice(0, 1).map((issue) => (
                      <a
                        key={issue.url}
                        href={issue.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50/70 px-2 py-0.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 max-w-full"
                      >
                        <GitBranch className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="truncate max-w-[210px]">
                          Issue: {issue.title}
                        </span>
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Skills Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                    {labels.matchedSkillsLabel}
                  </p>
                  {role.matchedSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {role.matchedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-800"
                        >
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0"
                          />
                          <span>{skill}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      {labels.noMatchedSkills}
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                    {labels.missingSkillsLabel}
                  </p>
                  {role.missingSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {role.missingSkills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center rounded-md border border-dashed border-slate-300 bg-white px-2 py-0.5 text-xs font-medium text-slate-600"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      {labels.noMissingSkills}
                    </p>
                  )}
                  {onOpenProofOfWork ? (
                    <button
                      type="button"
                      onClick={() => onOpenProofOfWork(role)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                    >
                      <GitBranch className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>48h Proof-of-Work</span>
                    </button>
                  ) : null}

                  {onOpenResumeTailor ? (
                    <button
                      type="button"
                      onClick={() => onOpenResumeTailor(role)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
                    >
                      <FileCheck2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                      <span>Tailor Resume Diff</span>
                    </button>
                  ) : null}
                </div>

                {(role.githubTopRepos?.length || role.githubOpenIssues?.length) ? (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {role.githubTopRepos?.slice(0, 2).map((repo) => (
                      <a
                        key={repo.url}
                        href={repo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-indigo-200 hover:text-indigo-700"
                      >
                        <Code2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{repo.name}</span>
                        {repo.stars > 0 ? (
                          <span className="text-slate-400">★{repo.stars}</span>
                        ) : null}
                      </a>
                    ))}
                    {role.githubOpenIssues?.slice(0, 1).map((issue) => (
                      <a
                        key={issue.url}
                        href={issue.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50/70 px-2 py-0.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 max-w-full"
                      >
                        <GitBranch className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="truncate max-w-[210px]">
                          Issue: {issue.title}
                        </span>
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Tailored Resume Bullets */}
              {role.tailoredBullets && role.tailoredBullets.length > 0 ? (
                <div className="rounded-lg border border-indigo-100 bg-indigo-50/45 p-3 space-y-1.5">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-800">
                    <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>Resume Highlight Tips</span>
                  </p>
                  <ul className="space-y-1 text-xs text-slate-700 leading-relaxed list-disc pl-4">
                    {role.tailoredBullets.map((bullet, bulletIdx) => (
                      <li key={bulletIdx}>{bullet}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {/* Footer Critic Note */}
              <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
                {role.criticNote}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
