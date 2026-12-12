import { NextResponse } from "next/server";
import {
  validateApprovedDrafts,
  verifyPendingAction,
} from "@/lib/agent/confirmationStore";
import {
  appendAuditTrail,
  tryConsumeConfirmationNonce,
} from "@/lib/db/repository";
import {
  ConfirmationSecurityError,
  ValidationError,
  toSafeErrorPayload,
} from "@/lib/errors";
import {
  ConfirmActionRequestSchema,
  ConfirmActionResponseSchema,
} from "@/lib/schemas/agent";
import {
  enforceRateLimit,
  readBoundedJsonBody,
} from "@/lib/security/rateLimit";
import { resolveWorkspaceSession } from "@/lib/security/session";
import { sendOutreachSandbox } from "@/lib/tools/sendOutreachSandbox";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_CONFIRM_BODY_BYTES = 64 * 1024;
const CONFIRM_RATE_LIMIT_MAX = 20;
const CONFIRM_RATE_LIMIT_WINDOW_MS = 60 * 1000;

export async function POST(req: Request): Promise<NextResponse> {
  let setCookieHeader: string | null = null;

  try {
    const session = resolveWorkspaceSession(req);
    setCookieHeader = session.setCookieHeader;
    enforceRateLimit(
      req,
      "agent-confirm",
      session.sessionId,
      CONFIRM_RATE_LIMIT_MAX,
      CONFIRM_RATE_LIMIT_WINDOW_MS
    );

    const rawBody = await readBoundedJsonBody(req, MAX_CONFIRM_BODY_BYTES);
    const parsed = ConfirmActionRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0]?.message ?? "Invalid confirmation payload."
      );
    }

    const { pendingAction, editedDrafts } = parsed.data;

    try {
      verifyPendingAction(pendingAction, session.sessionId);
    } catch (verifyErr: unknown) {
      const msg =
        verifyErr instanceof Error ? verifyErr.message : "Verification failed";
      const auditStatus = msg.toLowerCase().includes("expired")
        ? "blocked_expired"
        : "blocked_security";
      await appendAuditTrail(session.sessionId, {
        actionId: pendingAction.actionId,
        actionType: "sandbox_outreach_dispatch",
        targetCount: pendingAction.drafts.length,
        recipients: pendingAction.drafts.map((d) => d.recipientEmail),
        status: auditStatus,
        detail: msg,
      }).catch(() => undefined);
      throw verifyErr;
    }

    const approvedDrafts = validateApprovedDrafts(
      pendingAction.drafts,
      editedDrafts
    );

    const consumed = await tryConsumeConfirmationNonce(
      pendingAction.actionId,
      session.sessionId,
      pendingAction.expiresAt
    );

    if (!consumed) {
      await appendAuditTrail(session.sessionId, {
        actionId: pendingAction.actionId,
        actionType: "sandbox_outreach_dispatch",
        targetCount: approvedDrafts.length,
        recipients: approvedDrafts.map((d) => d.recipientEmail),
        status: "blocked_replay",
        detail: "Blocked duplicate confirmation execution (already consumed).",
      }).catch(() => undefined);

      throw new ConfirmationSecurityError(
        "This confirmation has already been used and cannot be executed twice.",
        "Confirmation Lock",
        409
      );
    }

    const dispatchReceipt = await sendOutreachSandbox(approvedDrafts);
    const validatedReceipt = ConfirmActionResponseSchema.parse(dispatchReceipt);

    await appendAuditTrail(session.sessionId, {
      actionId: pendingAction.actionId,
      actionType: "sandbox_outreach_dispatch",
      targetCount: approvedDrafts.length,
      recipients: approvedDrafts.map((d) => d.recipientEmail),
      status: "executed",
      detail: `Dispatched ${validatedReceipt.sentCount} approved outreach emails to Sandbox Inbox.`,
    }).catch(() => undefined);

    const res = NextResponse.json(validatedReceipt, { status: 200 });
    if (setCookieHeader) {
      res.headers.set("Set-Cookie", setCookieHeader);
    }
    return res;
  } catch (err: unknown) {
    const payload = toSafeErrorPayload(err);
    const res = NextResponse.json(payload, { status: payload.statusCode });
    if (setCookieHeader) {
      res.headers.set("Set-Cookie", setCookieHeader);
    }
    return res;
  }
}
