import { z } from "zod";
import {
  generateStructuredJson,
  type LlmProviderUsed,
} from "@/lib/llm/client";
import {
  DEFAULT_BLUEPRINT_PLAN,
  LanguageCodeSchema,
  type AgentRunRequest,
  type LanguageCode,
  type PlanStep,
} from "@/lib/schemas/agent";
import { extractSkillsFromText } from "@/lib/skills/extractor";

const DOMAIN_ROLE_REGEX =
  /\b(intern|internship|engineer|developer|backend|frontend|fullstack|full-stack|software|data|science|analytics|analyst|ai|ml|machine|deep|cloud|devops|sre|security|cyber|mobile|android|ios|web|qa|test|testing|ui|ux|design|designer|product|manager|marketing|sales|finance|embedded|iot|robotics|hardware|mechanical|electrical|civil|support|associate|trainee|graduate|fresher)\b/i;

const INDIC_ROLE_REGEX =
  /(இன்டர்ன்|வேலை|வாய்ப்பு|மென்பொருள்|தரவு|இயந்திர|வடிவமைப்பு|इंटर्न|नौकरी|अवसर|सॉफ़्टवेयर|डेवलपर|डेटा|इंजीनियर)/u;

function detectPromptLanguage(
  prompt: string,
  fallback: LanguageCode
): LanguageCode {
  if (/[\u0B80-\u0BFF]/.test(prompt)) {
    return "ta";
  }
  if (/[\u0900-\u097F]/.test(prompt)) {
    return "hi";
  }
  return fallback;
}

function isObviouslyUnderspecifiedPrompt(prompt: string): boolean {
  const trimmed = prompt.trim();
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  if (trimmed.length > 60 || wordCount > 9) {
    return false;
  }
  if (extractSkillsFromText(trimmed).length > 0) {
    return false;
  }
  if (DOMAIN_ROLE_REGEX.test(trimmed) || INDIC_ROLE_REGEX.test(trimmed)) {
    return false;
  }
  return true;
}

function buildClarificationPayload(language: LanguageCode): {
  question: string;
  suggestions: string[];
} {
  if (language === "ta") {
    return {
      question:
        "உங்களுக்கு எந்த வகையான பணி/இன்டர்ன்ஷிப், நகரம் அல்லது தொழில்நுட்பத் திறன் வேண்டும் என்பதைச் சற்றுத் தெளிவாகக் கூறுங்கள்.",
      suggestions: [
        "சென்னையில் Python backend இன்டர்ன்ஷிப் வாய்ப்புகளைத் தேடு",
        "இந்தியாவில் remote React frontend இன்டர்ன்ஷிப் வாய்ப்புகள்",
        "பெங்களூருவில் AI / Data Science இன்டர்ன்ஷிப் தேடு",
      ],
    };
  }
  if (language === "hi") {
    return {
      question:
        "कृपया बताएं कि आप किस भूमिका/इंटर्नशिप, शहर या तकनीकी कौशल के लिए अवसर खोज रहे हैं।",
      suggestions: [
        "पुणे में Java या Spring Boot इंटर्नशिप ढूंढो",
        "बेंगलुरु में Python backend इंटर्नशिप खोजें",
        "भारत में remote React frontend इंटर्नशिप खोजें",
      ],
    };
  }
  return {
    question:
      "Could you specify a target role, technical skill, or preferred city so I can search verified openings accurately?",
    suggestions: [
      "Find 4 Python backend internships in Bengaluru",
      "Find 3 remote React frontend internships in India",
      "Find AI / Data Science internships in Chennai",
    ],
  };
}

export const ParsedIntentSchema = z.object({
  targetRole: z.string().min(2).max(120),
  location: z.string().min(2).max(100),
  workArrangement: z
    .enum(["any", "remote", "hybrid", "onsite"])
    .default("any"),
  experienceLevel: z
    .enum(["any", "internship", "entry_level"])
    .default("any"),
  maxResults: z.number().int().min(3).max(5).default(4),
  extractedSkills: z.array(z.string()).default([]),
  detectedLanguage: LanguageCodeSchema,
  needsClarification: z.boolean().default(false),
  clarificationQuestion: z.string().nullable().default(null),
  suggestedRefinements: z.array(z.string()).default([]),
  isImpossibleOrNonsense: z.boolean(),
  impossibleReason: z.string().nullable().default(null),
});

export type ParsedIntent = z.infer<typeof ParsedIntentSchema>;

const PLANNER_SYSTEM_PROMPT = `You are RoleScout AI's structured intent planner.
Parse the user's career search request and return a single JSON object matching this exact schema:
{
  "targetRole": string (concise role/internship title, 2-120 chars),
  "location": string (city/region or "Remote / India" if omitted, 2-100 chars),
  "workArrangement": "any" | "remote" | "hybrid" | "onsite",
  "experienceLevel": "any" | "internship" | "entry_level",
  "maxResults": integer between 3 and 5 (default 4),
  "extractedSkills": string[] (technical skills mentioned or strongly implied),
  "detectedLanguage": "en" | "ta" | "hi",
  "needsClarification": boolean,
  "clarificationQuestion": string | null,
  "suggestedRefinements": string[],
  "isImpossibleOrNonsense": boolean,
  "impossibleReason": string | null
}

Rules:
- Set "detectedLanguage" to "ta" if the request uses Tamil script or explicitly asks for Tamil, "hi" if it uses Devanagari script or explicitly asks for Hindi; otherwise use the provided preferred language.
- Extract "workArrangement" from terms like remote/work-from-home, hybrid, or onsite/in-office (else "any").
- Extract "experienceLevel" as "internship" when internship/intern/student/first-year/fresher is mentioned, "entry_level" for junior/0-1 yr graduate roles, else "any".
- If no location is stated in the prompt, use "Remote" if workArrangement is "remote", otherwise the candidate's first preferred location if provided, else "Remote / India".
- Set "needsClarification" to true ONLY when the prompt gives zero specific role, tech domain, or skill clues (for example: "find me something", "help with jobs") AND cannot be inferred. Any request naming a role, field, or skill (even brief, e.g. "Python internships" or "Frontend Intern") MUST have "needsClarification": false.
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

  // Deterministic guard for obviously vague requests (prevents LLM drift under load)
  if (isObviouslyUnderspecifiedPrompt(request.prompt)) {
    const lang = detectPromptLanguage(request.prompt, request.language);
    const clarification = buildClarificationPayload(lang);
    return {
      intent: {
        targetRole: "Software Internship",
        location: defaultLocation,
        workArrangement: request.workArrangement ?? "any",
        experienceLevel: request.experienceLevel ?? "any",
        maxResults: 4,
        extractedSkills: [],
        detectedLanguage: lang,
        needsClarification: true,
        clarificationQuestion: clarification.question,
        suggestedRefinements: clarification.suggestions,
        isImpossibleOrNonsense: false,
        impossibleReason: null,
      },
      providerUsed: "gemini-key-1",
      modelUsed: "deterministic-planner-guard",
      fallbackTriggered: false,
    };
  }

  const userPrompt = JSON.stringify({
    prompt: request.prompt,
    preferredLanguage: request.language,
    preferredWorkArrangement: request.workArrangement,
    preferredExperienceLevel: request.experienceLevel,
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
  const mergedWorkArrangement =
    request.workArrangement && request.workArrangement !== "any"
      ? request.workArrangement
      : result.data.workArrangement;
  const mergedExperience =
    request.experienceLevel && request.experienceLevel !== "any"
      ? request.experienceLevel
      : result.data.experienceLevel;

  return {
    intent: {
      ...result.data,
      maxResults: clampedMaxResults,
      workArrangement: mergedWorkArrangement,
      experienceLevel: mergedExperience,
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
