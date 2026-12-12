import { z } from "zod";
import {
  generateStructuredJson,
  type LlmProviderUsed,
} from "@/lib/llm/client";
import {
  DEFAULT_BLUEPRINT_PLAN,
  LanguageCodeSchema,
  type AgentRunRequest,
  type PlanStep,
} from "@/lib/schemas/agent";

export const ParsedIntentSchema = z.object({
  targetRole: z.string().min(2).max(120),
  location: z.string().min(2).max(100),
  maxResults: z.number().int().min(3).max(5).default(4),
  extractedSkills: z.array(z.string()).default([]),
  detectedLanguage: LanguageCodeSchema,
  isImpossibleOrNonsense: z.boolean(),
  impossibleReason: z.string().nullable().default(null),
});

export type ParsedIntent = z.infer<typeof ParsedIntentSchema>;

const PLANNER_SYSTEM_PROMPT = `You are RoleScout AI's structured intent planner.
Parse the user's career search request and return a single JSON object matching this exact schema:
{
  "targetRole": string (concise role/internship title, 2-120 chars),
  "location": string (city/region or "Remote / India" if omitted, 2-100 chars),
  "maxResults": integer between 3 and 5 (default 4),
  "extractedSkills": string[] (technical skills mentioned or strongly implied),
  "detectedLanguage": "en" | "ta" | "hi",
  "isImpossibleOrNonsense": boolean,
  "impossibleReason": string | null
}

Rules:
- Set "detectedLanguage" to "ta" if the request uses Tamil script or explicitly asks for Tamil, "hi" if it uses Devanagari script or explicitly asks for Hindi; otherwise use the provided preferred language.
- If no location is stated in the prompt, use the candidate's first preferred location if provided, otherwise "Remote / India".
- Set "isImpossibleOrNonsense" to true ONLY if the request asks for fictional/non-existent locations (e.g., Mars, Moon, Atlantis, Hogwarts, Zootopia) or physically impossible/fictional jobs (e.g., time traveler, quantum teleportation chef), and provide a concise "impossibleReason".
- Real cities, real countries, Remote, and real engineering/internship roles MUST have "isImpossibleOrNonsense": false and "impossibleReason": null.`;

export async function parseRequestIntent(request: AgentRunRequest): Promise<{
  intent: ParsedIntent;
  providerUsed: LlmProviderUsed;
  modelUsed: string;
  fallbackTriggered: boolean;
}> {
  const defaultLocation =
    request.profile?.preferredLocations[0]?.trim() || "Remote / India";

  const userPrompt = JSON.stringify({
    prompt: request.prompt,
    preferredLanguage: request.language,
    defaultLocation,
    profileRole: request.profile?.role ?? "",
    profileSkills: request.profile?.skills ?? [],
  });

  const result = await generateStructuredJson({
    systemPrompt: PLANNER_SYSTEM_PROMPT,
    userPrompt,
    schema: ParsedIntentSchema,
  });

  const clampedMaxResults = Math.min(5, Math.max(3, result.data.maxResults));

  return {
    intent: {
      ...result.data,
      maxResults: clampedMaxResults,
    },
    providerUsed: result.providerUsed,
    modelUsed: result.modelUsed,
    fallbackTriggered: result.fallbackTriggered,
  };
}

export function buildInitialPlan(intent: ParsedIntent): PlanStep[] {
  return DEFAULT_BLUEPRINT_PLAN.map((step) => {
    switch (step.stepNumber) {
      case 1:
        return {
          ...step,
          reason: `Parse target role (${intent.targetRole}), location (${intent.location}), language (${intent.detectedLanguage}), and candidate profile.`,
        };
      case 2:
        return {
          ...step,
          reason: `Discover live ${intent.targetRole} openings in ${intent.location} via Tavily Search.`,
        };
      case 3:
        return {
          ...step,
          reason: `Inspect public GitHub organizations and top languages for discovered ${intent.targetRole} employers.`,
        };
      case 4:
        return {
          ...step,
          reason: `Calculate deterministic 0–100 skill, GitHub stack, and ${intent.location} location fit scores.`,
        };
      case 5:
        return {
          ...step,
          reason: `Audit grounded matches and stage approval-gated outreach drafts (${intent.detectedLanguage}).`,
        };
      default:
        return { ...step };
    }
  });
}
