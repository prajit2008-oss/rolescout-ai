import crypto from "node:crypto";
import { isConfiguredSecret } from "@/lib/config/models";
import { ConfirmationSecurityError, MissingConfigError } from "@/lib/errors";
import {
  PendingActionSchema,
  type OutreachDraft,
  type PendingAction,
} from "@/lib/schemas/agent";

const DEV_FALLBACK_CONFIRMATION_SECRET =
  "dev-only-rolescout-confirmation-secret-key";
const CONFIRMATION_TTL_MS = 15 * 60 * 1000;
const HEX_DIGEST_REGEX = /^[0-9a-f]+$/i;

export function getConfirmationSecret(): string {
  const rawSecret = process.env.CONFIRMATION_SECRET;
  const trimmed = rawSecret?.trim() ?? "";

  if (!isConfiguredSecret(rawSecret) || trimmed.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new MissingConfigError(
        "CONFIRMATION_SECRET must be configured in production"
      );
    }
    return DEV_FALLBACK_CONFIRMATION_SECRET;
  }

  return trimmed;
}

export interface SignableConfirmationPayload {
  actionId: string;
  createdAt: string;
  expiresAt: string;
  drafts: OutreachDraft[];
}

export function computeSignature(payload: SignableConfirmationPayload): string {
  const canonicalPayload = {
    actionId: payload.actionId,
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

export function signPendingAction(drafts: OutreachDraft[]): PendingAction {
  const actionId = crypto.randomUUID();
  const nowMs = Date.now();
  const createdAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + CONFIRMATION_TTL_MS).toISOString();

  const signature = computeSignature({
    actionId,
    createdAt,
    expiresAt,
    drafts,
  });

  return PendingActionSchema.parse({
    actionId,
    createdAt,
    expiresAt,
    drafts,
    signature,
  });
}

export function verifyPendingAction(pendingAction: PendingAction): void {
  const expiresAtMs = Date.parse(pendingAction.expiresAt);
  if (Number.isNaN(expiresAtMs) || Date.now() > expiresAtMs) {
    throw new ConfirmationSecurityError(
      "Confirmation token has expired. Please re-run the agent."
    );
  }

  const providedHex = pendingAction.signature.trim();
  if (
    providedHex.length === 0 ||
    providedHex.length % 2 !== 0 ||
    !HEX_DIGEST_REGEX.test(providedHex)
  ) {
    throw new ConfirmationSecurityError(
      "Invalid or tampered confirmation signature."
    );
  }

  const expectedHex = computeSignature({
    actionId: pendingAction.actionId,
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
      "Invalid or tampered confirmation signature."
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
