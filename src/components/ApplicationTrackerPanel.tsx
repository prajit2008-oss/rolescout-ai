"use client";

import { useMemo, useRef, useState } from "react";
import {
  CalendarPlus,
  Check,
  Download,
  ExternalLink,
  FileText,
  History,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import {
  buildApplicationsTrackerCsv,
  buildFollowUpIcs,
  downloadTextFile,
  exportApplicationsPdfReport,
} from "@/lib/export/artifacts";
import type {
  ApplicationStatus,
  TrackedApplication,
  UpdateApplicationInput,
} from "@/lib/schemas/agent";

interface ApplicationTrackerPanelProps {
  applications: TrackedApplication[];
  userName?: string;
  onUpdateApplication: (
    id: string,
    patch: UpdateApplicationInput
  ) => Promise<void>;
  onDeleteApplication: (id: string) => Promise<void>;
  onGoToSearch: () => void;
}

const STATUS_META: ReadonlyArray<{
  value: ApplicationStatus;
  label: string;
  badgeClass: string;
}> = [
  {
    value: "saved",
    label: "Saved",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  {
    value: "interested",
    label: "Interested",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    value: "applied",
    label: "Applied",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    value: "assessment",
    label: "Assessment",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    value: "interview",
    label: "Interview",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
  },
  {
    value: "offer",
    label: "Offer",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  {
    value: "rejected",
    label: "Rejected",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
];

export function ApplicationTrackerPanel({
  applications,
  userName = "",
  onUpdateApplication,
  onDeleteApplication,
  onGoToSearch,
}: ApplicationTrackerPanelProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | ApplicationStatus>(
    "all"
  );
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [draftDates, setDraftDates] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savedAppId, setSavedAppId] = useState<string | null>(null);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(
    null
  );
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter !== "all" && app.status !== statusFilter) {
        return false;
      }
      if (q.length === 0) {
        return true;
      }
      return (
        app.company.toLowerCase().includes(q) ||
        app.roleTitle.toLowerCase().includes(q) ||
        app.location.toLowerCase().includes(q) ||
        app.notes.toLowerCase().includes(q)
      );
    });
  }, [applications, searchQuery, statusFilter]);

  const handleSaveNotesAndDate = async (app: TrackedApplication) => {
    setBusyId(app.id);
    try {
      const nextNotes = draftNotes[app.id] ?? app.notes;
      const rawDate = draftDates[app.id];
      const nextDate =
        rawDate !== undefined
          ? rawDate.trim() || null
          : app.followUpDate;
      await onUpdateApplication(app.id, {
        notes: nextNotes,
        followUpDate: nextDate,
      });
      setSavedAppId(app.id);
      if (savedTimerRef.current !== null) {
        clearTimeout(savedTimerRef.current);
      }
      savedTimerRef.current = setTimeout(() => {
        setSavedAppId(null);
      }, 2000);
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const csv = buildApplicationsTrackerCsv(filteredApplications);
    downloadTextFile(
      csv,
      "rolescout-applications-tracker.csv",
      "text/csv;charset=utf-8"
    );
  };

  const handleExportIcs = () => {
    const asRoleResults = filteredApplications.map((app) => ({
      id: app.roleId,
      company: app.company,
      roleTitle: app.roleTitle,
      location: app.location,
      sourceUrl: app.sourceUrl,
      summary: app.notes || `${app.status} opportunity`,
      matchedSkills: app.matchedSkills,
      missingSkills: app.missingSkills,
      fitScore: app.fitScore,
      workArrangement: app.workArrangement,
      verificationStatus: "verified_listing" as const,
      githubOrg: app.githubOrg,
      githubTopLanguages: [],
      githubVerified: app.githubVerified,
      confidence: "medium" as const,
      criticNote: app.status,
    }));
    const ics = buildFollowUpIcs(asRoleResults, userName);
    downloadTextFile(
      ics,
      "rolescout-tracker-followup.ics",
      "text/calendar;charset=utf-8"
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#172033]">
              Application Pipeline Tracker
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Track saved opportunities from initial shortlist to offer, with notes, follow-up reminders, and persistent history.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={filteredApplications.length === 0}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              disabled={filteredApplications.length === 0}
              onClick={() =>
                exportApplicationsPdfReport(filteredApplications, userName)
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Save PDF</span>
            </button>
            <button
              type="button"
              disabled={filteredApplications.length === 0}
              onClick={handleExportIcs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <CalendarPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Export Follow-Ups (.ics)</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Filter by company, role, city, or notes..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-transparent focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === "all"
                  ? "bg-[#0B1530] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              All ({applications.length})
            </button>
            {STATUS_META.map((meta) => {
              const count = applications.filter(
                (a) => a.status === meta.value
              ).length;
              return (
                <button
                  key={meta.value}
                  type="button"
                  onClick={() => setStatusFilter(meta.value)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === meta.value
                      ? "bg-[#0B1530] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {meta.label} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {filteredApplications.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3 shadow-xs">
          <p className="text-sm font-medium text-slate-800">
            {applications.length === 0
              ? "No opportunities tracked yet."
              : "No tracked applications match your current filter."}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {applications.length === 0
              ? "Run a career search and click Save to Tracker on any verified opening to manage your applications here."
              : "Clear your search filter or choose All statuses to view all tracked entries."}
          </p>
          {applications.length === 0 ? (
            <button
              type="button"
              onClick={onGoToSearch}
              className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-700 transition-colors"
            >
              Discover Opportunities
            </button>
          ) : null}
        </section>
      ) : (
        <div className="space-y-4">
          {filteredApplications.map((app) => {
            const statusInfo =
              STATUS_META.find((m) => m.value === app.status) ?? STATUS_META[0];
            const currentNote = draftNotes[app.id] ?? app.notes;
            const currentDate =
              draftDates[app.id] !== undefined
                ? draftDates[app.id]
                : (app.followUpDate ?? "");
            const isBusy = busyId === app.id;
            const showHistory = expandedHistoryId === app.id;

            return (
              <article
                key={app.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-[#172033]">
                        {app.company}
                      </h3>
                      {statusInfo ? (
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusInfo.badgeClass}`}
                        >
                          {statusInfo.label}
                        </span>
                      ) : null}
                      <span className="text-xs font-semibold text-slate-600 tabular-nums">
                        Fit {app.fitScore}/100
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-700">
                      {app.roleTitle}
                    </p>
                    <p className="text-xs text-slate-500">
                      {app.location}
                      {app.workArrangement !== "unspecified"
                        ? ` • ${app.workArrangement}`
                        : ""}
                      {app.sourceBadge ? ` • ${app.sourceBadge}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <label htmlFor={`status-${app.id}`} className="sr-only">
                      Application status for {app.company}
                    </label>
                    <select
                      id={`status-${app.id}`}
                      disabled={isBusy}
                      value={app.status}
                      onChange={(event) => {
                        const nextStatus = event.target.value as ApplicationStatus;
                        setBusyId(app.id);
                        void onUpdateApplication(app.id, {
                          status: nextStatus,
                        }).finally(() => setBusyId(null));
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    >
                      {STATUS_META.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <a
                      href={app.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <span>Posting</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setBusyId(app.id);
                        void onDeleteApplication(app.id).finally(() =>
                          setBusyId(null)
                        );
                      }}
                      aria-label={`Remove ${app.company} from tracker`}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Notes & Follow-Up Date Editor */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-100">
                  <div className="md:col-span-7">
                    <label
                      htmlFor={`notes-${app.id}`}
                      className="block text-[11px] font-medium text-slate-600 mb-1"
                    >
                      Application Notes
                    </label>
                    <input
                      id={`notes-${app.id}`}
                      type="text"
                      value={currentNote}
                      onChange={(event) =>
                        setDraftNotes((prev) => ({
                          ...prev,
                          [app.id]: event.target.value,
                        }))
                      }
                      placeholder="Recruiter contact, referral note, interview topics..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <label
                      htmlFor={`followup-${app.id}`}
                      className="flex items-center gap-1 text-[11px] font-medium text-slate-600 mb-1"
                    >
                      <CalendarPlus className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Follow-Up Date</span>
                    </label>
                    <input
                      id={`followup-${app.id}`}
                      type="date"
                      value={currentDate}
                      onChange={(event) =>
                        setDraftDates((prev) => ({
                          ...prev,
                          [app.id]: event.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div className="md:col-span-2 flex items-end gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleSaveNotesAndDate(app)}
                      className="w-full inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
                    >
                      {savedAppId === app.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-teal-400 shrink-0" aria-hidden="true" />
                          <span>Saved</span>
                        </>
                      ) : (
                        <>
                          <Save className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Save</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Expandable History */}
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedHistoryId((prev) =>
                        prev === app.id ? null : app.id
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
                  >
                    <History className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>
                      {showHistory ? "Hide history" : `View history (${app.history.length})`}
                    </span>
                  </button>
                  <span className="text-[11px] text-slate-400">
                    Updated {app.updatedAt.slice(0, 10)}
                  </span>
                </div>

                {showHistory && app.history.length > 0 ? (
                  <ul className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5 text-xs">
                    {app.history.map((entry, idx) => (
                      <li
                        key={`${app.id}-hist-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 text-slate-700"
                      >
                        <span>
                          <span className="font-semibold uppercase">
                            {entry.status}
                          </span>
                          {entry.note ? ` — ${entry.note}` : ""}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {entry.timestamp.slice(0, 16).replace("T", " ")}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
