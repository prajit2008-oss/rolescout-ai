"use client";

import {
  CheckCircle2,
  GitBranch,
  Info,
  MailCheck,
  SearchCheck,
  Sparkles,
  X,
} from "lucide-react";

interface ResultsWorkspaceProps {
  statusNotice: string | null;
  onDismissStatusNotice: () => void;
}

interface CapabilityCard {
  id: string;
  title: string;
  description: string;
  icon: typeof GitBranch;
  accentClasses: string;
}

const CAPABILITIES: ReadonlyArray<CapabilityCard> = [
  {
    id: "discovery-github",
    title: "Live Discovery & GitHub Stack Verification",
    description:
      "Queries active internship and job listings in real time and inspects public company GitHub repositories to verify real engineering languages.",
    icon: GitBranch,
    accentClasses: "bg-indigo-50 text-indigo-600 border-indigo-200",
  },
  {
    id: "fit-critic",
    title: "Deterministic Fit Scoring & Self-Check Audit",
    description:
      "Computes transparent 0–100 skill match scores with matched and missing skills, then runs a self-check critic to flag weak or unverified leads.",
    icon: SearchCheck,
    accentClasses: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    id: "sandbox-outreach",
    title: "Human-Approved Sandbox Outreach & Exports",
    description:
      "Drafts tailored outreach in English, Tamil, or Hindi and gates every dispatch behind explicit human review in safe Sandbox Mode.",
    icon: MailCheck,
    accentClasses: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
];

export function ResultsWorkspace({
  statusNotice,
  onDismissStatusNotice,
}: ResultsWorkspaceProps) {
  return (
    <div className="space-y-4">
      {statusNotice ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 text-sm text-indigo-900 shadow-xs"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Info
              className="h-4 w-4 text-indigo-600 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <p className="leading-snug font-medium">{statusNotice}</p>
          </div>
          <button
            type="button"
            onClick={onDismissStatusNotice}
            aria-label="Dismiss status notice"
            className="rounded-md p-1 text-indigo-600 hover:bg-indigo-100 hover:text-indigo-800 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <X className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <section
        aria-labelledby="workspace-empty-heading"
        className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 sm:p-8"
      >
        <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-medium text-indigo-700">
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Execution Workspace</span>
        </div>

        <h2
          id="workspace-empty-heading"
          className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 mt-4"
        >
          Ready to scout verified roles
        </h2>
        <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
          Enter your target role, location, and preferences on the left — or pick
          a quick preset — to trace live discovery, GitHub tech verification,
          deterministic fit scoring, and gated outreach drafts.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4">
          {CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5"
              >
                <div
                  className={`h-9 w-9 rounded-lg border flex items-center justify-center shrink-0 ${item.accentClasses}`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <CheckCircle2
              className="h-4 w-4 text-emerald-600 shrink-0"
              aria-hidden="true"
            />
            <span>Zero unverified listings • Every outreach action requires approval</span>
          </div>
          <span className="font-medium text-slate-600">
            Stage 1 UI Shell
          </span>
        </div>
      </section>
    </div>
  );
}
