"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  Loader2,
  Printer,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  ResumeTailorResponseSchema,
  type LanguageCode,
  type ResumeTailorResponse,
  type RoleResult,
} from "@/lib/schemas/agent";
import { SAMPLE_RESUME_TEXT } from "@/lib/skills/resumeParser";

interface ResumeTailorModalProps {
  role: RoleResult | null;
  initialResumeText: string;
  userSkills: string[];
  language: LanguageCode;
  onUpdateResumeText: (text: string) => void;
  onClose: () => void;
  onSessionExpired?: () => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function ResumeTailorModal({
  role,
  initialResumeText,
  userSkills,
  language,
  onUpdateResumeText,
  onClose,
  onSessionExpired,
}: ResumeTailorModalProps) {
  const [resumeDraft, setResumeDraft] = useState(
    initialResumeText.trim().length >= 40 ? initialResumeText : SAMPLE_RESUME_TEXT
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResumeTailorResponse | null>(null);

  useEffect(() => {
    if (!role) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [role, onClose]);

  if (!role) return null;

  const handleTailor = async () => {
    const trimmed = resumeDraft.trim();
    if (trimmed.length < 40) {
      setError("Paste at least 40 characters of your resume to generate tailored diffs.");
      return;
    }
    onUpdateResumeText(trimmed);
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/resume/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText: trimmed,
          role,
          userSkills,
          language,
        }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const json = (await res.json()) as { message?: string };
      if (!res.ok) {
        setError(json.message ?? `Failed tailoring resume (${res.status}).`);
        return;
      }
      const parsed = ResumeTailorResponseSchema.safeParse(json);
      if (parsed.success) {
        setResult(parsed.data);
      } else {
        setError("Unexpected response from Resume Rewriter.");
      }
    } catch {
      setError("Network error while tailoring your resume.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportPdf = () => {
    if (!result) return;
    const win = window.open("", "_blank", "width=900,height=720");
    if (!win) return;
    const bulletRows = result.diffs
      .map(
        (d) => `
          <div class="card">
            <div class="orig"><strong>Original:</strong> ${escapeHtml(d.original)}</div>
            <div class="new"><strong>Tailored:</strong> ${escapeHtml(d.rewritten)}</div>
            <div class="note">${escapeHtml(d.rationale)}</div>
          </div>`
      )
      .join("");
    win.document.write(`<!DOCTYPE html><html><head><title>Tailored Resume Diff — ${escapeHtml(role.company)}</title>
      <style>
        body { font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; padding: 28px; line-height: 1.5; }
        h1 { font-size: 18pt; margin: 0 0 4px; }
        .sub { color: #475569; font-size: 10pt; margin-bottom: 16px; }
        .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; font-size: 9pt; font-weight: 600; margin-bottom: 14px; }
        .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; margin-bottom: 14px; }
        .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; margin-bottom: 10px; break-inside: avoid; }
        .orig { color: #9f1239; background: #fff1f2; padding: 6px 8px; border-radius: 6px; margin-bottom: 6px; font-size: 9.5pt; }
        .new { color: #065f46; background: #ecfdf5; padding: 6px 8px; border-radius: 6px; margin-bottom: 6px; font-size: 9.5pt; }
        .note { color: #475569; font-size: 8.8pt; }
      </style></head><body>
      <h1>Tailored Resume Sheet — ${escapeHtml(role.company)}</h1>
      <div class="sub">Target Role: ${escapeHtml(role.roleTitle)} • RoleScout AI Truth-Checked Resume Rewriter</div>
      <div class="badge">${escapeHtml(result.truthAuditNote)}</div>
      <div class="box"><strong>Tailored Summary:</strong><br/>${escapeHtml(result.tailoredSummary)}</div>
      <div class="box"><strong>Emphasized Verified Skills:</strong> ${escapeHtml(result.emphasizedSkills.join(", "))}</div>
      ${bulletRows}
      <script>window.print();</script>
      </body></html>`);
    win.document.close();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tailor-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <FileCheck2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="tailor-modal-title"
                className="text-base font-semibold text-slate-900 truncate"
              >
                Truth-Checked Resume Rewriter &amp; Diff
              </h2>
              <p className="text-xs text-slate-600 truncate mt-0.5">
                {role.company} — {role.roleTitle} • Zero fabricated skills or metrics allowed
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close resume tailor modal"
            className="h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-900 flex items-center justify-center shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {!result ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="tailor-resume-input"
                  className="text-xs font-semibold text-slate-800"
                >
                  Source Resume Text (pre-loaded from your uploaded or sample resume)
                </label>
                <button
                  type="button"
                  onClick={() => setResumeDraft(SAMPLE_RESUME_TEXT)}
                  className="text-[11px] font-medium text-indigo-600 hover:text-indigo-800"
                >
                  Use Sample Resume Text
                </button>
              </div>
              <textarea
                id="tailor-resume-input"
                rows={9}
                value={resumeDraft}
                onChange={(e) => setResumeDraft(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 resize-y"
              />
              {error ? (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <p>{error}</p>
                </div>
              ) : null}
              <button
                type="button"
                disabled={isLoading}
                onClick={() => void handleTailor()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Rewriting &amp; Running Truth Audit...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Generate Truth-Checked Resume Diff</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div
                className={`rounded-xl border p-3.5 flex items-start gap-2.5 text-xs ${
                  result.truthAuditPassed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold">{result.truthAuditNote}</p>
                  <p className="opacity-85 mt-0.5">
                    Every rewritten bullet is cross-checked deterministically against your source resume skills and numeric metrics.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Tailored Summary
                </p>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                  {result.tailoredSummary}
                </p>
                {result.emphasizedSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {result.emphasizedSkills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-emerald-800"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{skill}</span>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Side-by-Side Bullet Diffs
                </p>
                {result.diffs.map((diff, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-white overflow-hidden"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                      <div className="p-3 bg-rose-50/50 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-rose-700">
                          − Original
                        </p>
                        <p className="text-xs text-slate-800 leading-relaxed">
                          {diff.original}
                        </p>
                      </div>
                      <div className="p-3 bg-emerald-50/55 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                          + Tailored (Verified)
                        </p>
                        <p className="text-xs text-slate-900 font-medium leading-relaxed">
                          {diff.rewritten}
                        </p>
                      </div>
                    </div>
                    <div className="px-3 py-2 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                      <span>{diff.rationale}</span>
                      {diff.flaggedRemovedTerms.length > 0 ? (
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
                          Blocked: {diff.flaggedRemovedTerms.join(", ")}
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2">
          {result ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setResult(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
              >
                Edit Source Resume
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print / Save Tailored PDF</span>
              </button>
            </div>
          ) : (
            <span className="text-[11px] text-slate-500">
              Truth Guard runs server-side before returning diffs.
            </span>
          )}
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
