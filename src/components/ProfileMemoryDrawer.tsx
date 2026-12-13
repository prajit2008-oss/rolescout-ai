"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Clock,
  Eye,
  FileUp,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import type { UiLabels } from "@/lib/i18n/labels";
import type {
  ExperiencePreference,
  LanguageCode,
  OutreachTone,
  UserProfile,
  WorkArrangement,
} from "@/lib/schemas/agent";
import { extractSkillsFromText, normalizeSkillName } from "@/lib/skills/extractor";
import {
  SAMPLE_RESUME_TEXT,
  SAMPLE_STUDENT_PROFILE,
  extractTextFromResumeFile,
} from "@/lib/skills/resumeParser";
import type { PastRunSummary } from "@/lib/storage/memory";

interface ProfileMemoryDrawerProps {
  profile: UserProfile;
  pastRuns: PastRunSummary[];
  currentLanguage: LanguageCode;
  currentTone: OutreachTone;
  labels: UiLabels["profileDrawer"];
  toneLabels: UiLabels["requestForm"]["tones"];
  onLanguageChange: (language: LanguageCode) => void;
  onToneChange: (tone: OutreachTone) => void;
  onSaveProfile: (profile: UserProfile) => void;
  onRerun: (run: PastRunSummary) => void;
  onClearHistory: () => void;
  onOpenSampleResume?: () => void;
  isGuestSession?: boolean;
  onOpenUpgradeAccount?: () => void;
  onClose: () => void;
}

const LANGUAGE_OPTIONS: ReadonlyArray<{ code: LanguageCode; label: string }> = [
  { code: "en", label: "EN" },
  { code: "ta", label: "தமிழ்" },
  { code: "hi", label: "हिंदी" },
];

function formatRunTimestamp(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return isoString;
  }
  return parsed.toLocaleString();
}

function getRunStatusBadge(status: PastRunSummary["status"]): {
  label: string;
  classes: string;
} {
  switch (status) {
    case "dispatched":
      return {
        label: "Dispatched",
        classes: "bg-emerald-50 border-emerald-200 text-emerald-700",
      };
    case "failed_safely":
      return {
        label: "Stopped Safely",
        classes: "bg-amber-50 border-amber-200 text-amber-800",
      };
    case "awaiting_confirmation":
    default:
      return {
        label: "Awaiting Approval",
        classes: "bg-indigo-50 border-indigo-200 text-indigo-700",
      };
  }
}

export function ProfileMemoryDrawer({
  profile,
  pastRuns,
  currentLanguage,
  currentTone,
  labels,
  toneLabels,
  onLanguageChange,
  onToneChange,
  onSaveProfile,
  onRerun,
  onClearHistory,
  onOpenSampleResume,
  isGuestSession = false,
  onOpenUpgradeAccount,
  onClose,
}: ProfileMemoryDrawerProps) {
  const [draftProfile, setDraftProfile] = useState<UserProfile>(() => ({
    ...profile,
    language: currentLanguage,
    tone: currentTone,
    skills: [...profile.skills],
    preferredLocations: [...profile.preferredLocations],
  }));
  const [newSkillInput, setNewSkillInput] = useState<string>("");
  const [newLocationInput, setNewLocationInput] = useState<string>("");
  const [bioSnippet, setBioSnippet] = useState<string>("");
  const [extractFeedback, setExtractFeedback] = useState<string | null>(null);
  const [extractFeedbackTone, setExtractFeedbackTone] = useState<"success" | "warning">("success");
  const [showSavedBadge, setShowSavedBadge] = useState<boolean>(false);

  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drawerResumeInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const addSkill = (rawSkill: string) => {
    const normalized = normalizeSkillName(rawSkill);
    if (!normalized) {
      return;
    }

    setDraftProfile((previous) => {
      if (previous.skills.length >= 30) {
        return previous;
      }
      const alreadyExists = previous.skills.some(
        (existing) => existing.toLowerCase() === normalized.toLowerCase()
      );
      if (alreadyExists) {
        return previous;
      }
      return {
        ...previous,
        skills: [...previous.skills, normalized.slice(0, 50)],
      };
    });
    setNewSkillInput("");
  };

  const removeSkill = (skillToRemove: string) => {
    setDraftProfile((previous) => ({
      ...previous,
      skills: previous.skills.filter((skill) => skill !== skillToRemove),
    }));
  };

  const addLocation = (rawLocation: string) => {
    const trimmed = rawLocation.trim().slice(0, 80);
    if (trimmed.length === 0) {
      return;
    }

    setDraftProfile((previous) => {
      if (previous.preferredLocations.length >= 10) {
        return previous;
      }
      const alreadyExists = previous.preferredLocations.some(
        (existing) => existing.toLowerCase() === trimmed.toLowerCase()
      );
      if (alreadyExists) {
        return previous;
      }
      return {
        ...previous,
        preferredLocations: [...previous.preferredLocations, trimmed],
      };
    });
    setNewLocationInput("");
  };

  const removeLocation = (locationToRemove: string) => {
    setDraftProfile((previous) => ({
      ...previous,
      preferredLocations: previous.preferredLocations.filter(
        (loc) => loc !== locationToRemove
      ),
    }));
  };

  const handleExtractBioSkills = (overrideText?: string) => {
    const sourceText = overrideText ?? bioSnippet;
    const detected = extractSkillsFromText(sourceText);
    if (detected.length === 0) {
      setExtractFeedbackTone("warning");
      setExtractFeedback(labels.extractNoMatch);
      return;
    }

    const existingLower = new Set(
      draftProfile.skills.map((skill) => skill.toLowerCase())
    );
    const newlyAdded = detected.filter(
      (skill) => !existingLower.has(skill.toLowerCase())
    );

    if (newlyAdded.length === 0) {
      setExtractFeedbackTone("success");
      setExtractFeedback(labels.extractAllPresent);
      return;
    }

    const availableSlots = Math.max(0, 30 - draftProfile.skills.length);
    const skillsToAppend = newlyAdded.slice(0, availableSlots);

    setDraftProfile((previous) => ({
      ...previous,
      skills: [...previous.skills, ...skillsToAppend],
    }));

    setExtractFeedbackTone("success");
    setExtractFeedback(
      `${skillsToAppend.length} ${
        skillsToAppend.length === 1
          ? labels.extractAddedSingle
          : labels.extractAddedPlural
      }`
    );
  };

  const handleDrawerResumeUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    try {
      const { text, parsed, warning } = await extractTextFromResumeFile(file);
      if (text) {
        setBioSnippet(text.slice(0, 4000));
      }
      setDraftProfile((previous) => {
        const existingLower = new Set(previous.skills.map((s) => s.toLowerCase()));
        const mergedSkills = [...previous.skills];
        for (const skill of parsed.skills) {
          if (!existingLower.has(skill.toLowerCase()) && mergedSkills.length < 30) {
            existingLower.add(skill.toLowerCase());
            mergedSkills.push(skill);
          }
        }
        return {
          ...previous,
          name: previous.name.trim() ? previous.name : (parsed.name ?? previous.name),
          role:
            parsed.role && (!previous.role.trim() || previous.role === "B.E. Student")
              ? parsed.role
              : previous.role,
          education: parsed.education ?? previous.education,
          course: parsed.course ?? previous.course,
          skills: mergedSkills,
        };
      });
      if (warning && parsed.skills.length === 0) {
        setExtractFeedbackTone("warning");
        setExtractFeedback(warning);
      } else {
        setExtractFeedbackTone("success");
        setExtractFeedback(`Parsed ${parsed.skills.length} skills from ${file.name}`);
      }
    } catch (err) {
      setExtractFeedbackTone("warning");
      setExtractFeedback(
        err instanceof Error ? err.message : "Could not parse uploaded resume"
      );
    }
  };

  const handleLoadSampleIntoDrawer = () => {
    setBioSnippet(SAMPLE_RESUME_TEXT);
    setDraftProfile((previous) => ({
      ...previous,
      name: SAMPLE_STUDENT_PROFILE.name,
      role: SAMPLE_STUDENT_PROFILE.role,
      education: SAMPLE_STUDENT_PROFILE.education,
      course: SAMPLE_STUDENT_PROFILE.course,
      experienceLevel: SAMPLE_STUDENT_PROFILE.experienceLevel,
      remotePreference: SAMPLE_STUDENT_PROFILE.remotePreference,
      skills: [...SAMPLE_STUDENT_PROFILE.skills],
      preferredLocations: [...SAMPLE_STUDENT_PROFILE.preferredLocations],
    }));
    setExtractFeedbackTone("success");
    setExtractFeedback("Loaded sample resume (Aarav Kumar • 13 skills)");
  };

  const handleSave = () => {
    onSaveProfile({
      ...draftProfile,
      name: draftProfile.name.trim().slice(0, 100),
      role: draftProfile.role.trim().slice(0, 100),
    });
    setShowSavedBadge(true);
    if (savedTimerRef.current !== null) {
      clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = setTimeout(() => {
      setShowSavedBadge(false);
    }, 2000);
  };

  const toneOptions: ReadonlyArray<{ value: OutreachTone; label: string }> = [
    { value: "concise", label: toneLabels.concise },
    { value: "warm", label: toneLabels.warm },
    { value: "direct", label: toneLabels.direct },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-drawer-heading"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Panel */}
      <div className="relative z-10 w-full max-w-md bg-white shadow-2xl border-l border-slate-200 flex flex-col h-full">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
              <User className="h-4 w-4 shrink-0" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="profile-drawer-heading"
                className="text-base font-semibold text-slate-900 tracking-tight"
              >
                {labels.title}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {labels.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Profile & Memory drawer"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <X className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {isGuestSession ? (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 space-y-2 text-xs text-indigo-950">
              <p className="font-semibold">Guest / Demo Session</p>
              <p className="text-indigo-900/90 leading-relaxed">
                Your profile, searches, and tracker data are saved to this
                browser&apos;s isolated anonymous session. Clearing browser data
                may remove access.
              </p>
              {onOpenUpgradeAccount ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenUpgradeAccount();
                  }}
                  className="inline-flex items-center rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors"
                >
                  Create Your Free Account
                </button>
              ) : null}
            </div>
          ) : null}

          {/* 1. Personal Details */}
          <div className="space-y-3">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {labels.nameLabel}
              </label>
              <input
                id="profile-name"
                type="text"
                maxLength={100}
                value={draftProfile.name}
                onChange={(event) =>
                  setDraftProfile((previous) => ({
                    ...previous,
                    name: event.target.value,
                  }))
                }
                placeholder="e.g., Prajit Harihara"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-transparent focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-role"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {labels.roleLabel}
              </label>
              <input
                id="profile-role"
                type="text"
                maxLength={100}
                value={draftProfile.role}
                onChange={(event) =>
                  setDraftProfile((previous) => ({
                    ...previous,
                    role: event.target.value,
                  }))
                }
                placeholder="e.g., B.E. Student"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-transparent focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="profile-education"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Education / Degree
                </label>
                <input
                  id="profile-education"
                  type="text"
                  maxLength={120}
                  value={draftProfile.education}
                  onChange={(event) =>
                    setDraftProfile((previous) => ({
                      ...previous,
                      education: event.target.value,
                    }))
                  }
                  placeholder="e.g., B.E. CSE"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-transparent focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-course"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Course / Grad Year
                </label>
                <input
                  id="profile-course"
                  type="text"
                  maxLength={120}
                  value={draftProfile.course}
                  onChange={(event) =>
                    setDraftProfile((previous) => ({
                      ...previous,
                      course: event.target.value,
                    }))
                  }
                  placeholder="e.g., Batch of 2027"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-transparent focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="profile-exp-level"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Experience Level
                </label>
                <select
                  id="profile-exp-level"
                  value={draftProfile.experienceLevel}
                  onChange={(event) =>
                    setDraftProfile((previous) => ({
                      ...previous,
                      experienceLevel: event.target.value as ExperiencePreference,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="student">Student / Intern</option>
                  <option value="fresher">Fresh Graduate</option>
                  <option value="junior">Junior (0-2 yrs)</option>
                  <option value="any">Any Level</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="profile-remote-pref"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Remote Preference
                </label>
                <select
                  id="profile-remote-pref"
                  value={draftProfile.remotePreference}
                  onChange={(event) =>
                    setDraftProfile((previous) => ({
                      ...previous,
                      remotePreference: event.target.value as WorkArrangement,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="any">Flexible / Any</option>
                  <option value="remote">Remote Only</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="onsite">Onsite</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. Bio / Resume Skill Extractor */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
            <label
              htmlFor="bio-skill-extractor"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-800"
            >
              <Sparkles
                className="h-3.5 w-3.5 text-indigo-600 shrink-0"
                aria-hidden="true"
              />
              <span>{labels.bioExtractorTitle}</span>
            </label>
            <textarea
              id="bio-skill-extractor"
              rows={3}
              value={bioSnippet}
              onChange={(event) => {
                setBioSnippet(event.target.value);
                if (extractFeedback) {
                  setExtractFeedback(null);
                }
              }}
              placeholder={labels.bioExtractorPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-transparent focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 resize-y"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleExtractBioSkills()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{labels.extractButton}</span>
              </button>

              <input
                ref={drawerResumeInputRef}
                type="file"
                accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                onChange={(e) => void handleDrawerResumeUpload(e)}
                className="sr-only"
                aria-label="Upload resume file to extract skills"
              />
              <button
                type="button"
                onClick={() => drawerResumeInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <FileUp className="h-3.5 w-3.5 text-indigo-600 shrink-0" aria-hidden="true" />
                <span>Upload .pdf / .txt</span>
              </button>

              <button
                type="button"
                onClick={handleLoadSampleIntoDrawer}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <span>Use Sample Resume</span>
              </button>

              {onOpenSampleResume ? (
                <button
                  type="button"
                  onClick={onOpenSampleResume}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                >
                  <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Preview</span>
                </button>
              ) : null}

              {extractFeedback ? (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    extractFeedbackTone === "warning"
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-emerald-200 bg-emerald-50 text-emerald-700"
                  }`}
                >
                  <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{extractFeedback}</span>
                </span>
              ) : null}
            </div>
          </div>

          {/* 3. Skills Chips + Inline Add */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="add-skill-input"
                className="text-xs font-medium text-slate-700"
              >
                {labels.skillsLabel}
              </label>
              <span className="text-[11px] text-slate-500 tabular-nums">
                {draftProfile.skills.length} / 30
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {draftProfile.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-800"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => removeSkill(skill)}
                    aria-label={`Remove skill ${skill}`}
                    className="rounded-full p-0.5 text-indigo-600 hover:bg-indigo-200/70 hover:text-indigo-900 transition-colors"
                  >
                    <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                id="add-skill-input"
                type="text"
                maxLength={50}
                value={newSkillInput}
                onChange={(event) => setNewSkillInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    addSkill(newSkillInput);
                  }
                }}
                placeholder="Add skill (e.g., FastAPI)"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-transparent focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                onClick={() => addSkill(newSkillInput)}
                aria-label="Add skill"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Preferred Locations Chips + Inline Add */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="add-location-input"
                className="text-xs font-medium text-slate-700"
              >
                {labels.locationsLabel}
              </label>
              <span className="text-[11px] text-slate-500 tabular-nums">
                {draftProfile.preferredLocations.length} / 10
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {draftProfile.preferredLocations.map((location) => (
                <span
                  key={location}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  <span>{location}</span>
                  <button
                    type="button"
                    onClick={() => removeLocation(location)}
                    aria-label={`Remove location ${location}`}
                    className="rounded-full p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 transition-colors"
                  >
                    <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                id="add-location-input"
                type="text"
                maxLength={80}
                value={newLocationInput}
                onChange={(event) => setNewLocationInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    addLocation(newLocationInput);
                  }
                }}
                placeholder="Add city (e.g., Hyderabad)"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-transparent focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                onClick={() => addLocation(newLocationInput)}
                aria-label="Add preferred location"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* 4. Default Preferences (Language & Tone synced with shell) */}
          <div className="space-y-3 pt-1 border-t border-slate-200">
            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Language
              </span>
              <div className="grid grid-cols-3 rounded-lg bg-slate-100 p-1 border border-slate-200">
                {LANGUAGE_OPTIONS.map((option) => {
                  const active = draftProfile.language === option.code;
                  return (
                    <button
                      key={option.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setDraftProfile((previous) => ({
                          ...previous,
                          language: option.code,
                        }));
                        onLanguageChange(option.code);
                      }}
                      className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                        active
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Default Tone
              </span>
              <div className="grid grid-cols-3 rounded-lg bg-slate-100 p-1 border border-slate-200">
                {toneOptions.map((option) => {
                  const active = draftProfile.tone === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setDraftProfile((previous) => ({
                          ...previous,
                          tone: option.value,
                        }));
                        onToneChange(option.value);
                      }}
                      className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                        active
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 5. Past Runs History */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 uppercase tracking-wide">
                <Clock className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                <span>{labels.pastRunsTitle}</span>
              </h3>
              {pastRuns.length > 0 ? (
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 transition-colors"
                >
                  <Trash2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{labels.clearHistoryButton}</span>
                </button>
              ) : null}
            </div>

            {pastRuns.length === 0 ? (
              <p className="text-xs text-slate-500 rounded-lg border border-dashed border-slate-200 p-3">
                {labels.emptyRuns}
              </p>
            ) : (
              <div className="space-y-2.5">
                {pastRuns.map((run) => {
                  const badge = getRunStatusBadge(run.status);
                  return (
                    <div
                      key={run.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {formatRunTimestamp(run.timestamp)}
                        </span>
                      </div>

                      <p className="text-xs font-medium text-slate-800 line-clamp-2 leading-relaxed">
                        {run.prompt}
                      </p>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-slate-600 truncate">
                          {run.topCompany
                            ? `${run.topCompany} • ${run.topFitScore ?? 0}/100 (${run.resultCount})`
                            : `${run.resultCount} results`}
                        </span>

                        <button
                          type="button"
                          onClick={() => onRerun(run)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 transition-colors shrink-0"
                        >
                          <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{labels.rerunButton}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="border-t border-slate-200 bg-white px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
          {showSavedBadge ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{labels.savedBadge}</span>
            </span>
          ) : (
            <span className="text-xs text-slate-500">
              Local browser memory
            </span>
          )}

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <span>{labels.saveButton}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
