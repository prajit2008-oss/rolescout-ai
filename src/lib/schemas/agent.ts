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

export const ExperiencePreferenceSchema = z.enum([
  "student",
  "fresher",
  "junior",
  "any",
]);
export type ExperiencePreference = z.infer<typeof ExperiencePreferenceSchema>;

export const WorkArrangementSchema = z.enum([
  "any",
  "remote",
  "hybrid",
  "onsite",
]);
export type WorkArrangement = z.infer<typeof WorkArrangementSchema>;

export const RoleWorkArrangementSchema = z.enum([
  "remote",
  "hybrid",
  "onsite",
  "unspecified",
]);
export type RoleWorkArrangement = z.infer<typeof RoleWorkArrangementSchema>;

export const ApplicationStatusSchema = z.enum([
  "saved",
  "interested",
  "applied",
  "assessment",
  "interview",
  "offer",
  "rejected",
]);
export type ApplicationStatus = z.infer<typeof ApplicationStatusSchema>;

export const UserProfileSchema = z.object({
  name: z.string().max(100),
  role: z.string().max(100),
  education: z.string().max(120).optional().default(""),
  course: z.string().max(120).optional().default(""),
  experienceLevel: ExperiencePreferenceSchema.optional().default("student"),
  skills: z.array(z.string().min(1).max(50)).max(30),
  preferredLocations: z.array(z.string().min(1).max(80)).max(10),
  preferredRoles: z.array(z.string().min(1).max(80)).max(10).optional().default([]),
  remotePreference: WorkArrangementSchema.optional().default("any"),
  interests: z.array(z.string().min(1).max(80)).max(15).optional().default([]),
  language: LanguageCodeSchema,
  tone: OutreachToneSchema,
});
export type UserProfile = z.infer<typeof UserProfileSchema>;
export type UserProfileInput = z.input<typeof UserProfileSchema>;

export const AgentRunRequestSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(5, "Please describe the roles you want to find.")
    .max(1000),
  profile: UserProfileSchema.optional(),
  language: LanguageCodeSchema.default("en"),
  tone: OutreachToneSchema.default("concise"),
  workArrangement: WorkArrangementSchema.optional().default("any"),
  experienceLevel: z
    .enum(["any", "internship", "entry_level"])
    .optional()
    .default("any"),
  relaxConstraints: z.boolean().default(false),
});
export type AgentRunRequest = z.infer<typeof AgentRunRequestSchema>;
export type AgentRunRequestInput = z.input<typeof AgentRunRequestSchema>;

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

export const GithubRepoSignalSchema = z.object({
  name: z.string(),
  url: z.string().url(),
  description: z.string().nullable().optional(),
  language: z.string().nullable().optional(),
  stars: z.number().int().nonnegative().optional().default(0),
  openIssuesCount: z.number().int().nonnegative().optional().default(0),
  pushedAt: z.string().nullable().optional(),
});
export type GithubRepoSignal = z.infer<typeof GithubRepoSignalSchema>;

export const GithubIssueSignalSchema = z.object({
  title: z.string(),
  url: z.string().url(),
  labels: z.array(z.string()).default([]),
  repoName: z.string(),
});
export type GithubIssueSignal = z.infer<typeof GithubIssueSignalSchema>;

export const LegitimacyAssessmentSchema = z.object({
  riskLevel: z.enum(["low", "caution", "high"]),
  label: z.string(),
  score: z.number().min(0).max(100),
  signals: z.array(z.string()).max(6),
});
export type LegitimacyAssessment = z.infer<typeof LegitimacyAssessmentSchema>;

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
  workArrangement: RoleWorkArrangementSchema.optional().default("unspecified"),
  experienceRequired: z.string().optional(),
  applicationUrl: z.string().url().optional(),
  discoveredAt: z.string().optional(),
  verificationStatus: z
    .enum(["verified_listing", "unverified"])
    .optional()
    .default("verified_listing"),
  verificationEvidence: z.string().optional(),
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
  githubOrgName: z.string().optional(),
  githubRepoCount: z.number().int().nonnegative().optional(),
  githubActivitySummary: z.string().optional(),
  githubVerificationEvidence: z.string().optional(),
  githubTopRepos: z.array(GithubRepoSignalSchema).max(4).optional(),
  githubOpenIssues: z.array(GithubIssueSignalSchema).max(4).optional(),
  legitimacy: LegitimacyAssessmentSchema.optional(),
  tailoredBullets: z.array(z.string()).max(3).optional(),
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
  actionType: z.literal("sandbox_outreach_dispatch").optional(),
  sessionId: z.string().optional(),
  createdAt: z.string(),
  expiresAt: z.string(),
  drafts: z.array(OutreachDraftSchema),
  signature: z.string(),
});
export type PendingAction = z.infer<typeof PendingActionSchema>;

export const AgentRunResponseSchema = z.object({
  status: z.enum([
    "awaiting_confirmation",
    "needs_clarification",
    "failed_safely",
  ]),
  providerUsed: z.enum(["gemini-key-1", "gemini-key-2", "groq"]),
  modelUsed: z.string(),
  fallbackTriggered: z.boolean(),
  plan: z.array(PlanStepSchema),
  results: z.array(RoleResultSchema),
  pendingAction: PendingActionSchema.nullable(),
  criticSummary: z.string(),
  clarificationQuestion: z.string().optional(),
  suggestedRefinements: z.array(z.string()).optional(),
  failureReason: z.string().optional(),
  recoverySuggestion: z.string().optional(),
});
export type AgentRunResponse = z.infer<typeof AgentRunResponseSchema>;

export const ApplicationHistoryEntrySchema = z.object({
  timestamp: z.string(),
  status: ApplicationStatusSchema,
  note: z.string().optional(),
});
export type ApplicationHistoryEntry = z.infer<
  typeof ApplicationHistoryEntrySchema
>;

export const TrackedApplicationSchema = z.object({
  id: z.string(),
  roleId: z.string(),
  company: z.string().min(1).max(120),
  roleTitle: z.string().min(1).max(160),
  location: z.string().max(120),
  workArrangement: RoleWorkArrangementSchema.default("unspecified"),
  sourceUrl: z.string().url(),
  sourceBadge: z.string().optional(),
  postedLabel: z.string().optional(),
  fitScore: z.number().min(0).max(100),
  githubOrg: z.string().url().nullable().optional().default(null),
  githubVerified: z.boolean().default(false),
  matchedSkills: z.array(z.string()).default([]),
  missingSkills: z.array(z.string()).default([]),
  status: ApplicationStatusSchema,
  notes: z.string().max(2000).default(""),
  followUpDate: z.string().nullable().default(null),
  createdAt: z.string(),
  updatedAt: z.string(),
  history: z.array(ApplicationHistoryEntrySchema).default([]),
});
export type TrackedApplication = z.infer<typeof TrackedApplicationSchema>;

export const CreateApplicationInputSchema = z.object({
  roleId: z.string().min(1),
  company: z.string().min(1).max(120),
  roleTitle: z.string().min(1).max(160),
  location: z.string().max(120),
  workArrangement: RoleWorkArrangementSchema.optional().default("unspecified"),
  sourceUrl: z.string().url(),
  sourceBadge: z.string().optional(),
  postedLabel: z.string().optional(),
  fitScore: z.number().min(0).max(100),
  githubOrg: z.string().url().nullable().optional().default(null),
  githubVerified: z.boolean().optional().default(false),
  matchedSkills: z.array(z.string()).optional().default([]),
  missingSkills: z.array(z.string()).optional().default([]),
  status: ApplicationStatusSchema.optional().default("saved"),
  notes: z.string().max(2000).optional().default(""),
  followUpDate: z.string().nullable().optional().default(null),
});
export type CreateApplicationInput = z.infer<
  typeof CreateApplicationInputSchema
>;

export const UpdateApplicationInputSchema = z.object({
  status: ApplicationStatusSchema.optional(),
  notes: z.string().max(2000).optional(),
  followUpDate: z.string().nullable().optional(),
});
export type UpdateApplicationInput = z.infer<
  typeof UpdateApplicationInputSchema
>;

export const AuditTrailEntrySchema = z.object({
  id: z.string(),
  actionId: z.string(),
  actionType: z.literal("sandbox_outreach_dispatch"),
  targetCount: z.number().int().nonnegative(),
  recipients: z.array(z.string()),
  status: z.enum([
    "executed",
    "blocked_replay",
    "blocked_expired",
    "blocked_security",
  ]),
  detail: z.string(),
  createdAt: z.string(),
});
export type AuditTrailEntry = z.infer<typeof AuditTrailEntrySchema>;

export const AssistantTaskTypeSchema = z.enum([
  "explain_fit",
  "learning_plan",
  "interview_prep",
  "improve_draft",
  "career_qa",
]);
export type AssistantTaskType = z.infer<typeof AssistantTaskTypeSchema>;

export const AssistantRequestSchema = z.object({
  question: z.string().trim().min(3).max(1000),
  taskType: AssistantTaskTypeSchema.optional().default("career_qa"),
  language: LanguageCodeSchema.default("en"),
  roleContext: RoleResultSchema.optional(),
  draftContext: z
    .object({
      company: z.string(),
      roleTitle: z.string(),
      subject: z.string(),
      body: z.string(),
    })
    .optional(),
});
export type AssistantRequest = z.infer<typeof AssistantRequestSchema>;

export const AssistantResponseSchema = z.object({
  answer: z.string(),
  actionableSteps: z.array(z.string()),
  learningPriorities: z.array(z.string()),
  disclaimer: z.string(),
  providerUsed: z.enum(["gemini-key-1", "gemini-key-2", "groq"]),
  modelUsed: z.string(),
});
export type AssistantResponse = z.infer<typeof AssistantResponseSchema>;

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

export const ProofOfWorkRequestSchema = z.object({
  role: RoleResultSchema,
  userSkills: z.array(z.string().max(60)).max(30).default([]),
  language: LanguageCodeSchema.default("en"),
});
export type ProofOfWorkRequest = z.infer<typeof ProofOfWorkRequestSchema>;

export const ProofOfWorkResponseSchema = z.object({
  projectTitle: z.string(),
  summary: z.string(),
  targetRepoUrl: z.string().url().nullable(),
  targetIssueUrl: z.string().url().nullable(),
  hoursEstimate: z.number().min(4).max(72),
  deliverables: z.array(z.string()).min(2).max(6),
  steps48h: z
    .array(
      z.object({
        window: z.string(),
        task: z.string(),
      })
    )
    .min(2)
    .max(6),
  linkedInNote: z.string().max(300),
  coldEmailAngle: z.string(),
  groundedSource: z.string(),
  providerUsed: z.enum(["gemini-key-1", "gemini-key-2", "groq"]),
  modelUsed: z.string(),
});
export type ProofOfWorkResponse = z.infer<typeof ProofOfWorkResponseSchema>;

export const ResumeBulletDiffSchema = z.object({
  original: z.string(),
  rewritten: z.string(),
  rationale: z.string(),
  matchedKeywords: z.array(z.string()).default([]),
  flaggedRemovedTerms: z.array(z.string()).default([]),
});
export type ResumeBulletDiff = z.infer<typeof ResumeBulletDiffSchema>;

export const ResumeTailorRequestSchema = z.object({
  resumeText: z.string().trim().min(40).max(12000),
  role: RoleResultSchema,
  userSkills: z.array(z.string().max(60)).max(30).default([]),
  language: LanguageCodeSchema.default("en"),
});
export type ResumeTailorRequest = z.infer<typeof ResumeTailorRequestSchema>;

export const ResumeTailorResponseSchema = z.object({
  tailoredSummary: z.string(),
  diffs: z.array(ResumeBulletDiffSchema).min(1).max(6),
  emphasizedSkills: z.array(z.string()).max(12),
  truthAuditPassed: z.boolean(),
  truthAuditNote: z.string(),
  sanitizedClaimsCount: z.number().int().nonnegative(),
  providerUsed: z.enum(["gemini-key-1", "gemini-key-2", "groq"]),
  modelUsed: z.string(),
});
export type ResumeTailorResponse = z.infer<typeof ResumeTailorResponseSchema>;

export const InterviewTurnSchema = z.object({
  role: z.enum(["interviewer", "candidate"]),
  content: z.string().min(1).max(3000),
  round: z.number().int().min(1).max(4),
});
export type InterviewTurn = z.infer<typeof InterviewTurnSchema>;

export const InterviewRubricSchema = z.object({
  overallScore: z.number().min(0).max(100),
  technicalDepth: z.number().min(0).max(10),
  stackAlignment: z.number().min(0).max(10),
  communicationClarity: z.number().min(0).max(10),
  verdict: z.string(),
  strengths: z.array(z.string()).max(5),
  improvements: z.array(z.string()).max(5),
});
export type InterviewRubric = z.infer<typeof InterviewRubricSchema>;

export const MockInterviewRequestSchema = z.object({
  role: RoleResultSchema,
  userSkills: z.array(z.string().max(60)).max(30).default([]),
  language: LanguageCodeSchema.default("en"),
  history: z.array(InterviewTurnSchema).max(12).default([]),
  candidateAnswer: z.string().trim().max(2500).optional(),
  maxRounds: z.number().int().min(3).max(4).default(3),
});
export type MockInterviewRequest = z.infer<typeof MockInterviewRequestSchema>;

export const MockInterviewResponseSchema = z.object({
  round: z.number().int().min(1).max(4),
  maxRounds: z.number().int().min(3).max(4),
  completed: z.boolean(),
  interviewerMessage: z.string(),
  focusArea: z.string(),
  rubric: InterviewRubricSchema.nullable(),
  providerUsed: z.enum(["gemini-key-1", "gemini-key-2", "groq"]),
  modelUsed: z.string(),
});
export type MockInterviewResponse = z.infer<typeof MockInterviewResponseSchema>;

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
