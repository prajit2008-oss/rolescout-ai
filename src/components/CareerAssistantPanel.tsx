"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  AssistantResponseSchema,
  MockInterviewResponseSchema,
  type AssistantResponse,
  type AssistantTaskType,
  type InterviewRubric,
  type InterviewTurn,
  type LanguageCode,
  type RoleResult,
} from "@/lib/schemas/agent";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface CareerAssistantPanelProps {
  language: LanguageCode;
  availableRoles: RoleResult[];
  userSkills?: string[];
  initialSelectedRoleId?: string | null;
  onSessionExpired?: () => void;
}

const SafeErrorSchema = z.object({
  message: z.string(),
});

const QUICK_PROMPTS: ReadonlyArray<{
  id: string;
  taskType: AssistantTaskType;
  label: string;
  question: string;
}> = [
  {
    id: "explain-fit",
    taskType: "explain_fit",
    label: "Explain my fit score",
    question:
      "Explain why I scored this fit percentage for the selected role and what strengths I should highlight.",
  },
  {
    id: "learning-plan",
    taskType: "learning_plan",
    label: "1-week skill gap plan",
    question:
      "Based on my missing skills for this opportunity, suggest a realistic 7-day learning and mini-project plan.",
  },
  {
    id: "interview-prep",
    taskType: "interview_prep",
    label: "Interview prep topics",
    question:
      "What technical and behavioral interview questions should I prepare for this role and company stack?",
  },
  {
    id: "improve-pitch",
    taskType: "improve_draft",
    label: "Improve outreach pitch",
    question:
      "Suggest how I can personalize my cold outreach message for engineering teams without sounding generic.",
  },
];

export function CareerAssistantPanel({
  language,
  availableRoles,
  userSkills = [],
  initialSelectedRoleId = null,
  onSessionExpired,
}: CareerAssistantPanelProps) {
  const [panelMode, setPanelMode] = useState<"coach" | "interview">("coach");
  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    () => initialSelectedRoleId ?? availableRoles[0]?.id ?? ""
  );
  const [taskType, setTaskType] = useState<AssistantTaskType>("career_qa");
  const [question, setQuestion] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [response, setResponse] = useState<AssistantResponse | null>(null);

  // Stateful Mock Interviewer state
  const [interviewTurns, setInterviewTurns] = useState<InterviewTurn[]>([]);
  const [interviewRound, setInterviewRound] = useState<number>(1);
  const [interviewMaxRounds] = useState<number>(3);
  const [interviewFocus, setInterviewFocus] = useState<string>("");
  const [interviewCompleted, setInterviewCompleted] = useState<boolean>(false);
  const [interviewRubric, setInterviewRubric] = useState<InterviewRubric | null>(
    null
  );
  const [answerDraft, setAnswerDraft] = useState<string>("");
  const [isInterviewBusy, setIsInterviewBusy] = useState<boolean>(false);
  const [interviewError, setInterviewError] = useState<string | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const selectedRole =
    availableRoles.find((role) => role.id === selectedRoleId) ?? undefined;

  const speakText = useCallback(
    (text: string) => {
      if (!voiceEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang =
          language === "ta" ? "ta-IN" : language === "hi" ? "hi-IN" : "en-IN";
        window.speechSynthesis.speak(utterance);
      } catch {
        // ignore speech synthesis errors
      }
    },
    [voiceEnabled, language]
  );

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleMicListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechCtor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setInterviewError(
        "Voice dictation is not supported in this browser — type your answer instead."
      );
      return;
    }
    try {
      const recognition = new SpeechCtor();
      recognition.lang =
        language === "ta" ? "ta-IN" : language === "hi" ? "hi-IN" : "en-IN";
      recognition.interimResults = false;
      recognition.onresult = (event) => {
        const lastIdx = event.results.length - 1;
        const transcript = event.results[lastIdx]?.[0]?.transcript ?? "";
        if (transcript) {
          setAnswerDraft((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
      setInterviewError(null);
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setInterviewError("Could not start microphone dictation.");
    }
  };

  const resetInterview = () => {
    setInterviewTurns([]);
    setInterviewRound(1);
    setInterviewFocus("");
    setInterviewCompleted(false);
    setInterviewRubric(null);
    setAnswerDraft("");
    setInterviewError(null);
  };

  const runInterviewStep = async (candidateAnswer?: string) => {
    const roleForInterview = selectedRole ?? availableRoles[0];
    if (!roleForInterview) {
      setInterviewError(
        "Run a role search first so the mock interviewer can target a real company and tech stack."
      );
      return;
    }
    setIsInterviewBusy(true);
    setInterviewError(null);

    const nextHistory: InterviewTurn[] = candidateAnswer
      ? [
          ...interviewTurns,
          { role: "candidate", content: candidateAnswer, round: interviewRound },
        ]
      : interviewTurns;

    if (candidateAnswer) {
      setInterviewTurns(nextHistory);
      setAnswerDraft("");
    }

    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: roleForInterview,
          userSkills,
          language,
          history: interviewTurns,
          candidateAnswer: candidateAnswer || undefined,
          maxRounds: interviewMaxRounds,
        }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const rawJson = (await res.json()) as unknown;
      if (!res.ok) {
        const parsedErr = SafeErrorSchema.safeParse(rawJson);
        setInterviewError(
          parsedErr.success
            ? parsedErr.data.message
            : `Interview step failed (${res.status}).`
        );
        return;
      }
      const parsed = MockInterviewResponseSchema.safeParse(rawJson);
      if (!parsed.success) {
        setInterviewError("Unexpected mock interviewer response.");
        return;
      }
      setInterviewTurns([
        ...nextHistory,
        {
          role: "interviewer",
          content: parsed.data.interviewerMessage,
          round: parsed.data.round,
        },
      ]);
      setInterviewRound(parsed.data.round);
      setInterviewFocus(parsed.data.focusArea);
      setInterviewCompleted(parsed.data.completed);
      setInterviewRubric(parsed.data.rubric);
      speakText(parsed.data.interviewerMessage);
    } catch {
      setInterviewError("Network error while contacting Mock Interviewer.");
    } finally {
      setIsInterviewBusy(false);
    }
  };

  const submitAssistantQuery = async (
    effectiveQuestion: string,
    effectiveTaskType: AssistantTaskType
  ) => {
    const trimmed = effectiveQuestion.trim();
    if (trimmed.length < 3) {
      setErrorMessage("Please enter a career question (at least 3 characters).");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          taskType: effectiveTaskType,
          language,
          roleContext: selectedRole,
        }),
      });

      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }

      const rawJson = (await res.json()) as unknown;
      if (!res.ok) {
        const parsedErr = SafeErrorSchema.safeParse(rawJson);
        setErrorMessage(
          parsedErr.success
            ? parsedErr.data.message
            : `Assistant failed with status ${res.status}.`
        );
        return;
      }

      const parsed = AssistantResponseSchema.safeParse(rawJson);
      if (!parsed.success) {
        setErrorMessage("Received an unexpected assistant response format.");
        return;
      }

      setResponse(parsed.data);
    } catch {
      setErrorMessage("Network error while contacting Career Assistant.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Career Assistant Mode"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={panelMode === "coach"}
            onClick={() => setPanelMode("coach")}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              panelMode === "coach"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Career Coach Q&amp;A
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panelMode === "interview"}
            onClick={() => setPanelMode("interview")}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              panelMode === "interview"
                ? "bg-white text-indigo-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Live Mock Interview (3 Rounds)
          </button>
        </div>

        {panelMode === "interview" ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setVoiceEnabled((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                voiceEnabled
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {voiceEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>{voiceEnabled ? "Voice On" : "Voice Off"}</span>
            </button>
            {interviewTurns.length > 0 ? (
              <button
                type="button"
                onClick={resetInterview}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restart</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {panelMode === "interview" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#172033]">
                Role-Specific Mock Interview
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Practice 3 stateful rounds tailored to a real company&apos;s verified GitHub stack, your matched skills, and skill gaps. Ends with a graded rubric scorecard.
              </p>
            </div>

            {availableRoles.length > 0 ? (
              <div>
                <label
                  htmlFor="interview-role-select"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Target Role
                </label>
                <select
                  id="interview-role-select"
                  value={selectedRoleId || availableRoles[0]?.id || ""}
                  onChange={(e) => {
                    setSelectedRoleId(e.target.value);
                    resetInterview();
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                >
                  {availableRoles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.company} — {role.roleTitle}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Run a role search on <strong>Discover &amp; Outreach</strong> first so we can ground interview questions in a real discovered company.
              </p>
            )}

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Current Round</span>
                <span className="font-semibold text-slate-900">
                  {interviewCompleted
                    ? "Completed"
                    : `${interviewRound} / ${interviewMaxRounds}`}
                </span>
              </div>
              {interviewFocus ? (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Focus Area</span>
                  <span className="font-medium text-indigo-700 text-right">
                    {interviewFocus}
                  </span>
                </div>
              ) : null}
            </div>

            {interviewTurns.length === 0 ? (
              <button
                type="button"
                disabled={isInterviewBusy || availableRoles.length === 0}
                onClick={() => void runInterviewStep()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white"
              >
                {isInterviewBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>Start Round 1 Interview</span>
              </button>
            ) : null}
          </section>

          <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            {interviewError ? (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <p>{interviewError}</p>
              </div>
            ) : null}

            {interviewTurns.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <BookOpenCheck className="h-8 w-8 text-slate-400 mx-auto" />
                <h3 className="text-base font-semibold text-slate-900">
                  Ready for a realistic engineering interview?
                </h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Select a discovered company on the left and click <strong>Start Round 1 Interview</strong>. You can type or dictate answers with the microphone button.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {interviewTurns.map((turn, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl p-3.5 text-xs sm:text-sm leading-relaxed ${
                      turn.role === "interviewer"
                        ? "border border-slate-200 bg-slate-50 text-slate-800"
                        : "border border-indigo-200 bg-indigo-50 text-indigo-950 ml-4 sm:ml-10"
                    }`}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wide mb-1 opacity-70">
                      {turn.role === "interviewer"
                        ? `Interviewer • Round ${turn.round}`
                        : `Your Answer • Round ${turn.round}`}
                    </p>
                    <p className="whitespace-pre-wrap">{turn.content}</p>
                  </div>
                ))}
                {isInterviewBusy ? (
                  <div className="flex items-center gap-2 text-xs text-slate-500 px-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Interviewer is evaluating your response...</span>
                  </div>
                ) : null}
              </div>
            )}

            {interviewRubric ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/55 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                      Final Rubric Scorecard
                    </p>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5">
                      {interviewRubric.verdict}
                    </p>
                  </div>
                  <span className="rounded-lg bg-white border border-emerald-200 px-3 py-1 text-base font-bold text-emerald-800 tabular-nums">
                    {interviewRubric.overallScore}/100
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-white border border-slate-200 p-2">
                    <p className="text-slate-500 text-[10px] uppercase font-semibold">Technical</p>
                    <p className="font-bold text-slate-900 mt-0.5">{interviewRubric.technicalDepth}/10</p>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-200 p-2">
                    <p className="text-slate-500 text-[10px] uppercase font-semibold">Stack Fit</p>
                    <p className="font-bold text-slate-900 mt-0.5">{interviewRubric.stackAlignment}/10</p>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-200 p-2">
                    <p className="text-slate-500 text-[10px] uppercase font-semibold">Clarity</p>
                    <p className="font-bold text-slate-900 mt-0.5">{interviewRubric.communicationClarity}/10</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-emerald-900 mb-1">Strengths</p>
                    <ul className="space-y-1 list-disc pl-4 text-slate-700">
                      {interviewRubric.strengths.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-amber-900 mb-1">Focus Next</p>
                    <ul className="space-y-1 list-disc pl-4 text-slate-700">
                      {interviewRubric.improvements.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-800 pt-1">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Restart anytime to practice with another discovered role.</span>
                </div>
              </div>
            ) : null}

            {interviewTurns.length > 0 && !interviewCompleted ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (answerDraft.trim().length < 5) {
                    setInterviewError("Please enter a brief answer before submitting.");
                    return;
                  }
                  void runInterviewStep(answerDraft.trim());
                }}
                className="space-y-2.5 pt-2 border-t border-slate-100"
              >
                <textarea
                  rows={3}
                  value={answerDraft}
                  onChange={(e) => setAnswerDraft(e.target.value)}
                  placeholder="Type your response or click the mic button to dictate..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 resize-y"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={toggleMicListening}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                      isListening
                        ? "border-rose-300 bg-rose-50 text-rose-700"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {isListening ? (
                      <MicOff className="h-3.5 w-3.5" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" />
                    )}
                    <span>{isListening ? "Stop Dictation" : "Voice Answer"}</span>
                  </button>
                  <button
                    type="submit"
                    disabled={isInterviewBusy}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Submit Answer</span>
                  </button>
                </div>
              </form>
            ) : null}
          </section>
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Ask Form */}
      <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-start gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-[#0B1530] text-white flex items-center justify-center shrink-0">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#172033]">
              AI Career Coach
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Grounded in your saved profile, skills, and selected discovered opening.
            </p>
          </div>
        </div>

        {availableRoles.length > 0 ? (
          <div>
            <label
              htmlFor="assistant-role-context"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Role Context (Optional)
            </label>
            <select
              id="assistant-role-context"
              value={selectedRoleId}
              onChange={(event) => setSelectedRoleId(event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">General Career Advice (Profile Only)</option>
              {availableRoles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.company} — {role.roleTitle} (Fit {role.fitScore}/100)
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div>
          <p className="text-xs font-medium text-slate-600 mb-2">
            Quick Coaching Actions
          </p>
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((chip) => (
              <button
                key={chip.id}
                type="button"
                disabled={isLoading}
                onClick={() => {
                  setQuestion(chip.question);
                  setTaskType(chip.taskType);
                  void submitAssistantQuery(chip.question, chip.taskType);
                }}
                className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 transition-colors"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submitAssistantQuery(question, taskType);
          }}
          className="space-y-3"
        >
          <div>
            <label
              htmlFor="assistant-question-input"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Ask a Career, Skill, or Interview Question
            </label>
            <textarea
              id="assistant-question-input"
              rows={4}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="e.g., How should I bridge my missing skills for this backend internship in 2 weeks?"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 resize-y"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                <span>Generating Guidance...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Ask Career Assistant</span>
              </>
            )}
          </button>
        </form>
      </section>

      {/* Right: Response Output */}
      <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" aria-hidden="true" />
            <p>{errorMessage}</p>
          </div>
        ) : null}

        {response ? (
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-semibold text-[#172033]">
                Personalized Coaching Guidance
              </h3>
              <p className="text-sm text-slate-700 mt-2 whitespace-pre-wrap leading-relaxed">
                {response.answer}
              </p>
            </div>

            {response.actionableSteps.length > 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Actionable Next Steps
                </h4>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-800 list-disc pl-4">
                  {response.actionableSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {response.learningPriorities.length > 0 ? (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Learning Priorities
                </h4>
                <div className="flex flex-wrap gap-2">
                  {response.learningPriorities.map((topic) => (
                    <span
                      key={topic}
                      className="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <p className="text-xs text-slate-500 pt-3 border-t border-slate-200">
              {response.disclaimer}
            </p>
          </div>
        ) : (
          <div className="py-10 text-center space-y-2.5">
            <BookOpenCheck
              className="h-8 w-8 text-slate-400 mx-auto"
              aria-hidden="true"
            />
            <h3 className="text-base font-semibold text-[#172033]">
              Ready to advise on fit scores, missing skills &amp; interviews
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              Pick a quick coaching action or type a question on the left. Guidance uses your profile skills and selected role without fabricating outcomes.
            </p>
          </div>
        )}
      </section>
    </div>
      )}
    </div>
  );
}
