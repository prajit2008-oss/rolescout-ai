"use client";

import type React from "react";
import { Code2, ExternalLink, MapPin, ShieldCheck } from "lucide-react";
import type { UiLabels } from "@/lib/i18n/labels";
import type { ConfidenceLevel, RoleResult } from "@/lib/schemas/agent";

interface ResultsTableProps {
  results: RoleResult[];
  criticSummary: string;
  labels: UiLabels["resultsTable"];
  headerActions?: React.ReactNode;
}

function getScoreColors(fitScore: number): {
  badge: string;
  bar: string;
} {
  if (fitScore >= 70) {
    return {
      badge: "bg-emerald-50 border-emerald-200 text-emerald-800",
      bar: "bg-emerald-600",
    };
  }
  if (fitScore >= 45) {
    return {
      badge: "bg-indigo-50 border-indigo-200 text-indigo-800",
      bar: "bg-indigo-600",
    };
  }
  return {
    badge: "bg-amber-50 border-amber-200 text-amber-800",
    bar: "bg-amber-500",
  };
}

function getConfidencePill(
  confidence: ConfidenceLevel,
  labels: UiLabels["resultsTable"]
): {
  label: string;
  classes: string;
} {
  switch (confidence) {
    case "high":
      return {
        label: labels.confidenceHigh,
        classes: "bg-emerald-50 border-emerald-200 text-emerald-700",
      };
    case "medium":
      return {
        label: labels.confidenceMedium,
        classes: "bg-indigo-50 border-indigo-200 text-indigo-700",
      };
    case "low":
    default:
      return {
        label: labels.confidenceLow,
        classes: "bg-amber-50 border-amber-200 text-amber-700",
      };
  }
}

export function ResultsTable({
  results,
  criticSummary,
  labels,
  headerActions,
}: ResultsTableProps) {
  return (
    <section
      aria-labelledby="verified-roles-heading"
      className="space-y-4"
    >
      {/* Self-Check Critic Banner */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="h-8 w-8 rounded-lg border border-emerald-200 bg-white text-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="verified-roles-heading"
                className="text-sm font-semibold text-emerald-950"
              >
                {labels.criticTitle}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-900 mt-0.5 leading-relaxed">
                {criticSummary}
              </p>
            </div>
          </div>

          {headerActions ? (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {headerActions}
            </div>
          ) : null}
        </div>
      </div>

      {/* Role Cards Stack */}
      <div className="space-y-4">
        {results.map((role) => {
          const scoreColors = getScoreColors(role.fitScore);
          const confidencePill = getConfidencePill(role.confidence, labels);

          return (
            <article
              key={role.id}
              className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 sm:p-6 space-y-4"
            >
              {/* Top Row: Company, Role, Location + Fit Score & Confidence */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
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
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div
                    className={`rounded-lg border px-3 py-1.5 min-w-[116px] ${scoreColors.badge}`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[11px] font-medium uppercase tracking-wide">
                        {labels.fitScoreLabel}
                      </span>
                      <span className="text-sm font-bold tabular-nums">
                        {role.fitScore}/100
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${scoreColors.bar}`}
                        style={{ width: `${role.fitScore}%` }}
                      />
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${confidencePill.classes}`}
                  >
                    {confidencePill.label}
                  </span>
                </div>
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
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                    >
                      <Code2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {labels.githubVerifiedLabel}
                        {role.githubTopLanguages.length > 0
                          ? `: ${role.githubTopLanguages.slice(0, 3).join(", ")}`
                          : ""}
                      </span>
                      <ExternalLink
                        className="h-3 w-3 shrink-0"
                        aria-hidden="true"
                      />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500">
                      <Code2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{labels.githubUnverifiedLabel}</span>
                    </span>
                  )}
                </div>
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
                          className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800"
                        >
                          {skill}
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
                          className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800"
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
                </div>
              </div>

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
