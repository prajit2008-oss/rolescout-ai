import crypto from "node:crypto";
import { isConfiguredSecret } from "@/lib/config/models";
import { ConfirmationSecurityError } from "@/lib/errors";
import {
  PendingActionSchema,
  type OutreachDraft,
  type PendingAction,
} from "@/lib/schemas/agent";

const DEV_FALLBACK_CONFIRMATION_SECRET =
  "dev-only-rolescout-confirmation-secret-key";
const CONFIRMATION_TTL_MS = 15 * 60 * 1000;
const HEX_DIGEST_REGEX = /^[0-9a-f]+$/i;

const EPHEMERAL_FALLBACK_SALT = crypto.randomBytes(32).toString("hex");
let hasWarnedMissingSecret = false;

export function getConfirmationSecret(): string {
  const rawSecret = process.env.CONFIRMATION_SECRET;
  const trimmed = rawSecret?.trim() ?? "";

  if (isConfiguredSecret(rawSecret) && trimmed.length >= 16) {
    return trimmed;
  }

  if (process.env.NODE_ENV !== "production") {
    return DEV_FALLBACK_CONFIRMATION_SECRET;
  }

  // Derive a deterministic 64-char server-only key from configured server secrets
  // so stateless production deployments stay functional and protected across cold starts.
  const serverEntropy = [
    process.env.TAVILY_API_KEY?.trim(),
    process.env.GEMINI_API_KEY_1?.trim(),
    process.env.GROQ_API_KEY?.trim(),
    process.env.DATABASE_URL?.trim(),
  ]
    .filter((v): v is string => Boolean(v && isConfiguredSecret(v)))
    .join(":");

  if (!hasWarnedMissingSecret) {
    hasWarnedMissingSecret = true;
    console.warn(
      "[Security] CONFIRMATION_SECRET is not set; using derived server signing key. Set CONFIRMATION_SECRET (>= 32 chars) in production."
    );
  }

  if (serverEntropy.length > 0) {
    return crypto
      .createHash("sha256")
      .update(`rolescout-prod-derived:${serverEntropy}`)
      .digest("hex");
  }

  return EPHEMERAL_FALLBACK_SALT;
}

export interface SignableConfirmationPayload {
  actionId: string;
  actionType?: "sandbox_outreach_dispatch";
  sessionId?: string;
  createdAt: string;
  expiresAt: string;
  drafts: OutreachDraft[];
}

export function computeSignature(payload: SignableConfirmationPayload): string {
  const canonicalPayload = {
    actionId: payload.actionId,
    ...(payload.actionType ? { actionType: payload.actionType } : {}),
    ...(payload.sessionId ? { sessionId: payload.sessionId } : {}),
    createdAt: payload.createdAt,
    expiresAt: payload.expiresAt,
    drafts: payload.drafts.map((draft) => ({
      id: draft.id,
      company: draft.company,
      roleTitle: draft.roleTitle,
      recipientEmail: draft.recipientEmail,
      subject: draft.subject,
      body: draft.body,
      language: draft.language,
    })),
  };

  return crypto
    .createHmac("sha256", getConfirmationSecret())
    .update(JSON.stringify(canonicalPayload))
    .digest("hex");
}

export function signPendingAction(
  drafts: OutreachDraft[],
  sessionId?: string
): PendingAction {
  const actionId = crypto.randomUUID();
  const actionType = "sandbox_outreach_dispatch" as const;
  const nowMs = Date.now();
  const createdAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + CONFIRMATION_TTL_MS).toISOString();

  const signature = computeSignature({
    actionId,
    actionType,
    sessionId,
    createdAt,
    expiresAt,
    drafts,
  });

  return PendingActionSchema.parse({
    actionId,
    actionType,
    ...(sessionId ? { sessionId } : {}),
    createdAt,
    expiresAt,
    drafts,
    signature,
  });
}

export function verifyPendingAction(
  pendingAction: PendingAction,
  expectedSessionId?: string
): void {
  if (
    expectedSessionId &&
    pendingAction.sessionId &&
    pendingAction.sessionId !== expectedSessionId
  ) {
    throw new ConfirmationSecurityError(
      "Confirmation token belongs to another workspace session.",
      "Confirmation Lock",
      403
    );
  }

  const expiresAtMs = Date.parse(pendingAction.expiresAt);
  if (Number.isNaN(expiresAtMs) || Date.now() > expiresAtMs) {
    throw new ConfirmationSecurityError(
      "Confirmation token has expired. Please re-run the agent.",
      "Confirmation Lock",
      403
    );
  }

  const providedHex = pendingAction.signature.trim();
  if (
    providedHex.length === 0 ||
    providedHex.length % 2 !== 0 ||
    !HEX_DIGEST_REGEX.test(providedHex)
  ) {
    throw new ConfirmationSecurityError(
      "Invalid or tampered confirmation signature.",
      "Confirmation Lock",
      403
    );
  }

  const expectedHex = computeSignature({
    actionId: pendingAction.actionId,
    actionType: pendingAction.actionType,
    sessionId: pendingAction.sessionId,
    createdAt: pendingAction.createdAt,
    expiresAt: pendingAction.expiresAt,
    drafts: pendingAction.drafts,
  });

  const expectedBuffer = Buffer.from(expectedHex, "hex");
  const providedBuffer = Buffer.from(providedHex, "hex");

  if (
    expectedBuffer.length !== providedBuffer.length ||
    !crypto.timingSafeEqual(expectedBuffer, providedBuffer)
  ) {
    throw new ConfirmationSecurityError(
      "Invalid or tampered confirmation signature.",
      "Confirmation Lock",
      403
    );
  }
}

export function validateApprovedDrafts(
  originalDrafts: OutreachDraft[],
  editedDrafts?: OutreachDraft[]
): OutreachDraft[] {
  if (editedDrafts === undefined) {
    return originalDrafts;
  }

  if (
    editedDrafts.length === 0 ||
    editedDrafts.length > originalDrafts.length
  ) {
    throw new ConfirmationSecurityError(
      "Approved drafts count does not match the signed confirmation payload."
    );
  }

  const originalById = new Map<string, OutreachDraft>();
  for (const draft of originalDrafts) {
    originalById.set(draft.id, draft);
  }

  const seenIds = new Set<string>();
  for (const edited of editedDrafts) {
    if (seenIds.has(edited.id)) {
      throw new ConfirmationSecurityError(
        "Duplicate draft ID detected in confirmation payload."
      );
    }
    seenIds.add(edited.id);

    const original = originalById.get(edited.id);
    if (!original) {
      throw new ConfirmationSecurityError(
        `Unrecognized draft ID detected: ${edited.id}`
      );
    }

    if (
      edited.company !== original.company ||
      edited.roleTitle !== original.roleTitle ||
      edited.recipientEmail !== original.recipientEmail ||
      edited.language !== original.language
    ) {
      throw new ConfirmationSecurityError(
        "Approved drafts cannot alter signed company, role, language, or recipient email addresses."
      );
    }

    if (edited.subject.trim().length === 0 || edited.body.trim().length === 0) {
      throw new ConfirmationSecurityError(
        `Draft for ${edited.company} must include a non-empty subject and body.`
      );
    }
  }

  return editedDrafts;
}
