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
    if (intent.detectedLanguage === "ta") {
      switch (step.stepNumber) {
        case 1:
          return {
            ...step,
            title: "கோரிக்கை & சுயவிவர பகுப்பாய்வு",
            reason: `பதவி (${intent.targetRole}), இடம் (${intent.location}) மற்றும் உங்கள் திறன்களைப் புரிந்துகொள்கிறது.`,
          };
        case 2:
          return {
            ...step,
            title: "நேரலை வாய்ப்புகளைத் தேடு",
            reason: `${intent.location} பகுதியில் உள்ள ${intent.targetRole} வாய்ப்புகளைத் தேடுகிறது.`,
          };
        case 3:
          return {
            ...step,
            title: "நிறுவன தொழில்நுட்ப சரிபார்ப்பு",
            reason: `${intent.targetRole} நிறுவனங்களின் பொது தொழில்நுட்பத் தளத்தைச் சரிபார்க்கிறது.`,
          };
        case 4:
          return {
            ...step,
            title: "பொருத்த மதிப்பெண் கணக்கீடு",
            reason: `உங்கள் திறன்கள் மற்றும் ${intent.location} இடப் பொருத்தத்தைக் கணக்கிடுகிறது.`,
          };
        case 5:
          return {
            ...step,
            title: "தர தணிக்கை & மின்னஞ்சல் வரைவு",
            reason:
              "சரிபார்க்கப்பட்ட வாய்ப்புகளுக்கு மின்னஞ்சல் வரைவுகளை ஒப்புதலுக்காகத் தயார் செய்கிறது.",
          };
        default:
          return { ...step };
      }
    }

    if (intent.detectedLanguage === "hi") {
      switch (step.stepNumber) {
        case 1:
          return {
            ...step,
            title: "अनुरोध और प्रोफ़ाइल विश्लेषण",
            reason: `भूमिका (${intent.targetRole}), स्थान (${intent.location}) और आपके कौशल का विश्लेषण।`,
          };
        case 2:
          return {
            ...step,
            title: "लाइव अवसर खोजें",
            reason: `${intent.location} में ${intent.targetRole} अवसरों की खोज की जा रही है।`,
          };
        case 3:
          return {
            ...step,
            title: "कंपनी तकनीकी सत्यापन",
            reason: `${intent.targetRole} कंपनियों के सार्वजनिक तकनीकी स्टैक की जांच।`,
          };
        case 4:
          return {
            ...step,
            title: "फ़िट स्कोर गणना",
            reason: `आपके कौशल और ${intent.location} स्थान के आधार पर स्कोर की गणना।`,
          };
        case 5:
          return {
            ...step,
            title: "गुणवत्ता जांच और ड्राफ्ट तैयारी",
            reason:
              "सत्यापित अवसरों के लिए आपकी स्वीकृति हेतु ईमेल ड्राफ्ट तैयार कर रहा है।",
          };
        default:
          return { ...step };
      }
    }

    switch (step.stepNumber) {
      case 1:
        return {
          ...step,
          reason: `Understand target role (${intent.targetRole}), location (${intent.location}), and your saved skills.`,
        };
      case 2:
        return {
          ...step,
          reason: `Search active ${intent.targetRole} openings in ${intent.location}.`,
        };
      case 3:
        return {
          ...step,
          reason: `Check public engineering profiles for discovered ${intent.targetRole} employers.`,
        };
      case 4:
        return {
          ...step,
          reason: `Compute skill overlap, tech stack alignment, and ${intent.location} match scores.`,
        };
      case 5:
        return {
          ...step,
          reason:
            "Verify every listing link and stage outreach drafts for your approval.",
        };
      default:
        return { ...step };
    }
  });
}
