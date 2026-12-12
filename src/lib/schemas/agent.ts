import { z } from "zod";

export const LanguageCodeSchema = z.enum(["en", "ta", "hi"]);
export type LanguageCode = z.infer<typeof LanguageCodeSchema>;

export const OutreachToneSchema = z.enum(["concise", "warm", "direct"]);
export type OutreachTone = z.infer<typeof OutreachToneSchema>;

export const PlanStepStatusSchema = z.enum([
  "pending",
  "running",
  "success",
  "retried",
  "failed",
  "skipped",
]);
export type PlanStepStatus = z.infer<typeof PlanStepStatusSchema>;

export const ConfidenceLevelSchema = z.enum(["high", "medium", "low"]);
export type ConfidenceLevel = z.infer<typeof ConfidenceLevelSchema>;

export const UserProfileSchema = z.object({
  name: z.string().max(100),
  role: z.string().max(100),
  skills: z.array(z.string().min(1).max(50)).max(30),
  preferredLocations: z.array(z.string().min(1).max(80)).max(10),
  language: LanguageCodeSchema,
  tone: OutreachToneSchema,
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const AgentRunRequestSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(5, "Please describe the roles you want to find.")
    .max(1000),
  profile: UserProfileSchema.optional(),
  language: LanguageCodeSchema.default("en"),
  tone: OutreachToneSchema.default("concise"),
  relaxConstraints: z.boolean().default(false),
});
export type AgentRunRequest = z.infer<typeof AgentRunRequestSchema>;

export const PlanStepSchema = z.object({
  id: z.string(),
  stepNumber: z.number().int().min(1).max(5),
  title: z.string(),
  toolName: z.string(),
  reason: z.string(),
  status: PlanStepStatusSchema,
  detail: z.string().optional(),
  durationMs: z.number().nonnegative().optional(),
});
export type PlanStep = z.infer<typeof PlanStepSchema>;

export const ScoreBreakdownSchema = z.object({
  skillScore: z.number().min(0).max(60),
  githubScore: z.number().min(0).max(25),
  locationScore: z.number().min(0).max(15),
});
export type ScoreBreakdown = z.infer<typeof ScoreBreakdownSchema>;

export const RoleResultSchema = z.object({
  id: z.string(),
  company: z.string(),
  roleTitle: z.string(),
  location: z.string(),
  sourceUrl: z.string().url(),
  summary: z.string(),
  matchedSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
  fitScore: z.number().min(0).max(100),
  scoreBreakdown: ScoreBreakdownSchema.optional(),
  sourceDomain: z.string().optional(),
  sourceBadge: z.string().optional(),
  isTrustedSource: z.boolean().optional(),
  postedLabel: z.string().optional(),
  recencyScore: z.number().min(0).max(100).optional(),
  priorityScore: z.number().min(0).max(100).optional(),
  priorityRank: z.number().int().min(1).optional(),
  githubOrg: z.string().url().nullable(),
  githubTopLanguages: z.array(z.string()),
  githubVerified: z.boolean(),
  confidence: ConfidenceLevelSchema,
  criticNote: z.string(),
});
export type RoleResult = z.infer<typeof RoleResultSchema>;

export const OutreachDraftSchema = z.object({
  id: z.string(),
  company: z.string(),
  roleTitle: z.string(),
  recipientEmail: z.string().email(),
  subject: z.string().min(1),
  body: z.string().min(1),
  language: LanguageCodeSchema,
});
export type OutreachDraft = z.infer<typeof OutreachDraftSchema>;

export const PendingActionSchema = z.object({
  actionId: z.string(),
  createdAt: z.string(),
  expiresAt: z.string(),
  drafts: z.array(OutreachDraftSchema),
  signature: z.string(),
});
export type PendingAction = z.infer<typeof PendingActionSchema>;

export const AgentRunResponseSchema = z.object({
  status: z.enum(["awaiting_confirmation", "failed_safely"]),
  providerUsed: z.enum(["gemini-key-1", "gemini-key-2", "groq"]),
  modelUsed: z.string(),
  fallbackTriggered: z.boolean(),
  plan: z.array(PlanStepSchema),
  results: z.array(RoleResultSchema),
  pendingAction: PendingActionSchema.nullable(),
  criticSummary: z.string(),
  failureReason: z.string().optional(),
  recoverySuggestion: z.string().optional(),
});
export type AgentRunResponse = z.infer<typeof AgentRunResponseSchema>;

export const ConfirmActionRequestSchema = z.object({
  pendingAction: PendingActionSchema,
  editedDrafts: z.array(OutreachDraftSchema).optional(),
});
export type ConfirmActionRequest = z.infer<typeof ConfirmActionRequestSchema>;

export const DispatchPreviewSchema = z.object({
  company: z.string(),
  recipientEmail: z.string().email(),
  previewUrl: z.string().url().nullable(),
  sandboxFallback: z.boolean(),
  subject: z.string().optional(),
  body: z.string().optional(),
  messageId: z.string().optional(),
});
export type DispatchPreview = z.infer<typeof DispatchPreviewSchema>;

export const ConfirmActionResponseSchema = z.object({
  sentCount: z.number().int().nonnegative(),
  previews: z.array(DispatchPreviewSchema),
  dispatchedAt: z.string(),
});
export type ConfirmActionResponse = z.infer<typeof ConfirmActionResponseSchema>;

export const DEFAULT_BLUEPRINT_PLAN: PlanStep[] = [
  {
    id: "step-1-planner",
    stepNumber: 1,
    title: "Parse Request & Load Profile",
    toolName: "Planner",
    reason:
      "Extract target role, location constraints, language, and candidate skill profile.",
    status: "pending",
  },
  {
    id: "step-2-tavily",
    stepNumber: 2,
    title: "Discover Live Openings",
    toolName: "Tavily Search",
    reason:
      "Query live job boards and company career pages for matching openings.",
    status: "pending",
  },
  {
    id: "step-3-github",
    stepNumber: 3,
    title: "Verify Company Tech Stacks",
    toolName: "GitHub API",
    reason:
      "Inspect public company GitHub repositories and primary engineering languages.",
    status: "pending",
  },
  {
    id: "step-4-scorer",
    stepNumber: 4,
    title: "Calculate Deterministic Fit Scores",
    toolName: "Fit Scorer",
    reason:
      "Compute transparent skill overlap, gaps, and role fit scores out of 100.",
    status: "pending",
  },
  {
    id: "step-5-critic",
    stepNumber: 5,
    title: "Audit Output & Prepare Gated Drafts",
    toolName: "Self-Check Critic",
    reason:
      "Validate grounded URLs, flag weak matches, and stage approval-gated outreach drafts.",
    status: "pending",
  },
];
