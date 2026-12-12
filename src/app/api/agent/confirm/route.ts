import { NextResponse } from "next/server";
import {
  validateApprovedDrafts,
  verifyPendingAction,
} from "@/lib/agent/confirmationStore";
import { ValidationError, toSafeErrorPayload } from "@/lib/errors";
import {
  ConfirmActionRequestSchema,
  ConfirmActionResponseSchema,
} from "@/lib/schemas/agent";
import { sendOutreachSandbox } from "@/lib/tools/sendOutreachSandbox";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request): Promise<NextResponse> {
  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new ValidationError("Request body must be valid JSON.");
    }

    const parsed = ConfirmActionRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0]?.message ?? "Invalid confirmation payload."
      );
    }

    verifyPendingAction(parsed.data.pendingAction);

    const approvedDrafts = validateApprovedDrafts(
      parsed.data.pendingAction.drafts,
      parsed.data.editedDrafts
    );

    const dispatchReceipt = await sendOutreachSandbox(approvedDrafts);
    const validatedReceipt = ConfirmActionResponseSchema.parse(dispatchReceipt);

    return NextResponse.json(validatedReceipt, { status: 200 });
  } catch (err: unknown) {
    const payload = toSafeErrorPayload(err);
    return NextResponse.json(payload, { status: payload.statusCode });
  }
}
