import { NextResponse } from "next/server";
import { z } from "zod";
import { ValidationError, toSafeErrorPayload } from "@/lib/errors";
import { generateStructuredJson } from "@/lib/llm/client";
import {
  InterviewRubricSchema,
  MockInterviewRequestSchema,
  MockInterviewResponseSchema,
} from "@/lib/schemas/agent";
import {
  attachAuthCookies,
  resolveAuthenticatedContext,
} from "@/lib/security/authContext";
import {
  enforceRateLimit,
  readBoundedJsonBody,
} from "@/lib/security/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MockInterviewLlmSchema = z.object({
  interviewerMessage: z.string().min(15).max(1600),
  focusArea: z.string().min(3).max(80),
  rubric: InterviewRubricSchema.nullable().optional().default(null),
});

export async function POST(req: Request): Promise<NextResponse> {
  let setCookieHeaders: string[] = [];

  try {
    const auth = await resolveAuthenticatedContext(req);
    setCookieHeaders = auth.setCookieHeaders;
    const limit = auth.isAnonymous ? 15 : 30;
    enforceRateLimit(req, "mock-interview", auth.userId, limit, 60 * 1000);

    const rawBody = await readBoundedJsonBody(req, 40 * 1024);
    const parsed = MockInterviewRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0]?.message ?? "Invalid mock interview request."
      );
    }

    const { role, userSkills, language, history, candidateAnswer, maxRounds } =
      parsed.data;

    const answeredTurns =
      history.filter((turn) => turn.role === "candidate").length +
      (candidateAnswer && candidateAnswer.trim().length > 0 ? 1 : 0);

    const isCompleting = answeredTurns >= maxRounds;
    const currentRound = Math.min(maxRounds, answeredTurns + 1);

    const languageName =
      language === "ta"
        ? "Tamil (தமிழ்)"
        : language === "hi"
          ? "Hindi (हिंदी)"
          : "English";

    const roundGuidance =
      currentRound === 1
        ? "Ask Round 1: a realistic, specific question probing one of the candidate's matched skills applied to the company's role."
        : currentRound === 2
          ? "Ask Round 2: a practical debugging, API design, or code-architecture scenario grounded in the company's GitHub tech stack or role summary."
          : "Ask Round 3: a thoughtful question addressing one missing skill / learning agility scenario (how they would ramp up fast in week 1).";

    const systemPrompt = isCompleting
      ? `You are a Staff Engineer concluding a ${maxRounds}-round mock technical interview for ${role.company} (${role.roleTitle}).
Respond in ${languageName}. Return ONLY valid JSON:
{
  "interviewerMessage": string (concise, constructive wrap-up referencing the candidate's actual answers),
  "focusArea": "Final Evaluation",
  "rubric": {
    "overallScore": number (0-100 honest score based on the candidate's answers),
    "technicalDepth": number (0-10),
    "stackAlignment": number (0-10),
    "communicationClarity": number (0-10),
    "verdict": string (e.g., "Strong Intern Signal", "Solid Potential — Strengthen Fundamentals", "Needs Deeper Preparation"),
    "strengths": string[] (2-3 concrete strengths from their responses),
    "improvements": string[] (2-3 concrete practice topics)
  }
}
Be fair, grounded strictly in the transcript, and never flatter weak/empty answers.`
      : `You are a Staff Engineer conducting Round ${currentRound} of ${maxRounds} of a live technical mock interview for ${role.company} (${role.roleTitle}).
Respond in ${languageName}. Return ONLY valid JSON:
{
  "interviewerMessage": string (1 brief sentence acknowledging their previous answer if any, followed by ONE sharp, practical interview question),
  "focusArea": string (2-4 words, e.g., "API Design & Reliability", "Core Stack Depth", "Skill-Gap Ramp-Up"),
  "rubric": null
}
Guidance: ${roundGuidance}
Keep the question concise and answerable in 3-5 sentences.`;

    const fullTranscript = [
      ...history,
      ...(candidateAnswer
        ? [
            {
              role: "candidate" as const,
              content: candidateAnswer,
              round: Math.max(1, answeredTurns),
            },
          ]
        : []),
    ];

    const userPrompt = JSON.stringify({
      company: role.company,
      roleTitle: role.roleTitle,
      summary: role.summary,
      matchedSkills: role.matchedSkills,
      missingSkills: role.missingSkills,
      githubTopLanguages: role.githubTopLanguages,
      githubTopRepos: role.githubTopRepos?.map((r) => r.name) ?? [],
      candidateSkills: userSkills,
      transcript: fullTranscript,
    });

    const llm = await generateStructuredJson({
      systemPrompt,
      userPrompt,
      schema: MockInterviewLlmSchema,
    });

    const fallbackRubric = isCompleting
      ? llm.data.rubric ?? {
          overallScore: 68,
          technicalDepth: 7,
          stackAlignment: 7,
          communicationClarity: 7,
          verdict: "Interview Complete — Review Detailed Feedback",
          strengths: [
            "Engaged across all interview rounds with clear intent.",
          ],
          improvements: role.missingSkills.slice(0, 3),
        }
      : null;

    const payload = MockInterviewResponseSchema.parse({
      round: isCompleting ? maxRounds : currentRound,
      maxRounds,
      completed: isCompleting,
      interviewerMessage: llm.data.interviewerMessage,
      focusArea: llm.data.focusArea,
      rubric: fallbackRubric,
      providerUsed: llm.providerUsed,
      modelUsed: llm.modelUsed,
    });

    const res = NextResponse.json(payload, { status: 200 });
    return attachAuthCookies(res, setCookieHeaders);
  } catch (err: unknown) {
    const payload = toSafeErrorPayload(err);
    const res = NextResponse.json(payload, { status: payload.statusCode });
    return attachAuthCookies(res, setCookieHeaders);
  }
}
