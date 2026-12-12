import { NextResponse } from "next/server";
import { saveWorkspaceProfile } from "@/lib/db/repository";
import { ValidationError, toSafeErrorPayload } from "@/lib/errors";
import { UserProfileSchema } from "@/lib/schemas/agent";
import {
  enforceRateLimit,
  readBoundedJsonBody,
} from "@/lib/security/rateLimit";
import { resolveWorkspaceSession } from "@/lib/security/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PUT(req: Request): Promise<NextResponse> {
  let setCookieHeader: string | null = null;

  try {
    const session = resolveWorkspaceSession(req);
    setCookieHeader = session.setCookieHeader;
    enforceRateLimit(req, "profile-save", session.sessionId, 30, 60 * 1000);
    const rawBody = await readBoundedJsonBody(req, 32 * 1024);
    const parsed = UserProfileSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0]?.message ?? "Invalid profile parameters."
      );
    }

    const saved = await saveWorkspaceProfile(session.sessionId, parsed.data);
    const res = NextResponse.json({ profile: saved }, { status: 200 });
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
