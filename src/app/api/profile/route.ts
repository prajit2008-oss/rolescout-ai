import { NextResponse } from "next/server";
import { saveWorkspaceProfile } from "@/lib/db/repository";
import { ValidationError, toSafeErrorPayload } from "@/lib/errors";
import { UserProfileSchema } from "@/lib/schemas/agent";
import {
  attachAuthCookies,
  resolveAuthenticatedContext,
} from "@/lib/security/authContext";
import {
  enforceRateLimit,
  readBoundedJsonBody,
} from "@/lib/security/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PUT(req: Request): Promise<NextResponse> {
  let setCookieHeaders: string[] = [];

  try {
    const auth = await resolveAuthenticatedContext(req);
    setCookieHeaders = auth.setCookieHeaders;
    enforceRateLimit(req, "profile-save", auth.userId, 30, 60 * 1000);
    const rawBody = await readBoundedJsonBody(req, 32 * 1024);
    const parsed = UserProfileSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0]?.message ?? "Invalid profile parameters."
      );
    }

    const saved = await saveWorkspaceProfile(auth.userId, parsed.data, {
      supabase: auth.supabase,
      isAnonymous: auth.isAnonymous,
    });
    const res = NextResponse.json({ profile: saved }, { status: 200 });
    return attachAuthCookies(res, setCookieHeaders);
  } catch (err: unknown) {
    const payload = toSafeErrorPayload(err);
    const res = NextResponse.json(payload, { status: payload.statusCode });
    return attachAuthCookies(res, setCookieHeaders);
  }
}
