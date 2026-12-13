"use client";

import React, { useEffect } from "react";
import { CheckCircle2, Download, FileText, Sparkles, X } from "lucide-react";
import {
  SAMPLE_RESUME_FILENAME,
  SAMPLE_RESUME_TEXT,
} from "@/lib/skills/resumeParser";
import { downloadTextFile } from "@/lib/export/artifacts";

interface SampleResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadSampleProfile: () => void;
  isLoaded?: boolean;
}

export function SampleResumeModal({
  isOpen,
  onClose,
  onLoadSampleProfile,
  isLoaded = false,
}: SampleResumeModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function handleDownload() {
    downloadTextFile(
      SAMPLE_RESUME_TEXT,
      SAMPLE_RESUME_FILENAME,
      "text/plain;charset=utf-8",
    );
  }

  function handleLoadAndClose() {
    onLoadSampleProfile();
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sample-resume-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[88vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-4 bg-slate-50/70">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="sample-resume-modal-title"
                className="text-base font-semibold text-slate-900 truncate"
              >
                Sample Engineering Resume
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {SAMPLE_RESUME_FILENAME} • Ready for instant testing or download
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sample resume preview"
            className="h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Resume Body */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-50/40">
          <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-800 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-2xs select-all">
            {SAMPLE_RESUME_TEXT}
          </pre>
        </div>

        {/* Sticky Footer Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            <span>Download .txt</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleLoadAndClose}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white shadow-xs transition-colors"
            >
              {isLoaded ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>Load Into My Profile</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
