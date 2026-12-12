"use client";

import { useState } from "react";
import { z } from "zod";
import {
  AlertCircle,
  BookOpenCheck,
  Loader2,
  Send,
  Sparkles,
} from "lucide-react";
import {
  AssistantResponseSchema,
  type AssistantResponse,
  type AssistantTaskType,
  type LanguageCode,
  type RoleResult,
} from "@/lib/schemas/agent";

interface CareerAssistantPanelProps {
  language: LanguageCode;
  availableRoles: RoleResult[];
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
  initialSelectedRoleId = null,
  onSessionExpired,
}: CareerAssistantPanelProps) {
  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    () => initialSelectedRoleId ?? availableRoles[0]?.id ?? ""
  );
  const [taskType, setTaskType] = useState<AssistantTaskType>("career_qa");
  const [question, setQuestion] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [response, setResponse] = useState<AssistantResponse | null>(null);

  const selectedRole =
    availableRoles.find((role) => role.id === selectedRoleId) ?? undefined;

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
  );
}
