"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  Code2,
  Copy,
  ExternalLink,
  GitBranch,
  Loader2,
  Mail,
  Sparkles,
  X,
} from "lucide-react";
import {
  ProofOfWorkResponseSchema,
  type LanguageCode,
  type ProofOfWorkResponse,
  type RoleResult,
} from "@/lib/schemas/agent";

interface ProofOfWorkModalProps {
  role: RoleResult | null;
  userSkills: string[];
  language: LanguageCode;
  onClose: () => void;
  onSessionExpired?: () => void;
}

export function ProofOfWorkModal({
  role,
  userSkills,
  language,
  onClose,
  onSessionExpired,
}: ProofOfWorkModalProps) {
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(role));
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<ProofOfWorkResponse | null>(null);
  const [copiedField, setCopiedField] = useState<"linkedin" | "email" | null>(
    null
  );
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!role) {
      return;
    }

    let cancelled = false;

    void fetch("/api/proof-of-work", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role, userSkills, language }),
    })
      .then(async (res) => {
        if (res.status === 401) {
          onSessionExpired?.();
          return;
        }
        const json = (await res.json()) as { message?: string };
        if (!res.ok) {
          if (!cancelled) {
            setError(json.message ?? `Failed generating sprint (${res.status}).`);
          }
          return;
        }
        const parsed = ProofOfWorkResponseSchema.safeParse(json);
        if (!cancelled) {
          if (parsed.success) {
            setPlan(parsed.data);
          } else {
            setError("Unexpected response format from Proof-of-Work generator.");
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Network error while generating Proof-of-Work sprint.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [role, userSkills, language, onSessionExpired]);

  useEffect(() => {
    if (!role) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [role, onClose]);

  if (!role) return null;

  const copyText = async (text: string, field: "linkedin" | "email") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const gmailHref = plan
    ? `https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(
        `Proof-of-Work for ${role.roleTitle} @ ${role.company}`
      )}&body=${encodeURIComponent(plan.coldEmailAngle)}`
    : "#";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pow-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <GitBranch className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="pow-modal-title"
                className="text-base font-semibold text-slate-900 truncate"
              >
                48-Hour Proof-of-Work Sprint
              </h2>
              <p className="text-xs text-slate-600 truncate mt-0.5">
                {role.company} — {role.roleTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Proof-of-Work modal"
            className="h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-900 flex items-center justify-center shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isLoading ? (
            <div className="py-12 text-center space-y-3">
              <Loader2 className="h-7 w-7 animate-spin text-indigo-600 mx-auto" />
              <p className="text-sm font-medium text-slate-800">
                Inspecting {role.company}&apos;s engineering stack &amp; building your 48-hour sprint...
              </p>
              <p className="text-xs text-slate-500">
                Grounding deliverables in verified repositories and open issues where available.
              </p>
            </div>
          ) : error ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          ) : plan ? (
            <>
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{plan.groundedSource}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-indigo-800">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    <span>~{plan.hoursEstimate} hrs</span>
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {plan.projectTitle}
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {plan.summary}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {plan.targetRepoUrl ? (
                    <a
                      href={plan.targetRepoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-100"
                    >
                      <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Target Repository</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : null}
                  {plan.targetIssueUrl ? (
                    <a
                      href={plan.targetIssueUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                    >
                      <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Open Issue Reference</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  48-Hour Execution Milestones
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {plan.steps48h.map((step, idx) => (
                    <div
                      key={`${step.window}-${idx}`}
                      className="rounded-xl border border-slate-200 bg-white p-3 space-y-1"
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wide text-indigo-700">
                        {step.window}
                      </p>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {step.task}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Tangible Deliverables
                </h4>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-800 list-disc pl-5">
                  {plan.deliverables.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              {/* LinkedIn Note (<300 chars) */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    LinkedIn Connection Note ({plan.linkedInNote.length}/300 chars)
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText(plan.linkedInNote, "linkedin")}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {copiedField === "linkedin" ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedField === "linkedin" ? "Copied" : "Copy Note"}</span>
                  </button>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {plan.linkedInNote}
                </p>
              </div>

              {/* Cold Email Pitch */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    Proof-of-Work Outreach Angle
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void copyText(plan.coldEmailAngle, "email")}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                    >
                      {copiedField === "email" ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedField === "email" ? "Copied" : "Copy"}</span>
                    </button>
                    <a
                      href={gmailHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-700"
                    >
                      <Mail className="h-3 w-3" />
                      <span>Open in Gmail</span>
                    </a>
                  </div>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {plan.coldEmailAngle}
                </p>
              </div>
            </>
          ) : null}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 bg-white flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
