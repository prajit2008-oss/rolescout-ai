import { NextResponse } from "next/server";
import { z } from "zod";
import { syncSupabaseIdentityStatus } from "@/lib/db/supabaseRepository";
import { ValidationError, toSafeErrorPayload } from "@/lib/errors";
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

const SyncProfileBodySchema = z
  .object({
    displayName: z.string().trim().max(100).optional(),
  })
  .optional();

export async function POST(req: Request): Promise<NextResponse> {
  let setCookieHeaders: string[] = [];

  try {
    const auth = await resolveAuthenticatedContext(req);
    setCookieHeaders = auth.setCookieHeaders;
    enforceRateLimit(req, "auth-sync", auth.userId, 20, 60 * 1000);

    let requestedDisplayName: string | undefined;
    const contentLength = req.headers.get("content-length");
    if (contentLength !== "0") {
      try {
        const raw = await readBoundedJsonBody(req, 8 * 1024);
        const parsed = SyncProfileBodySchema.safeParse(raw);
        if (!parsed.success) {
          throw new ValidationError("Invalid identity sync payload.");
        }
        requestedDisplayName = parsed.data?.displayName;
      } catch (err: unknown) {
        if (err instanceof ValidationError) {
          // Empty body is valid; malformed JSON should still error unless empty
          const message = err.message.toLowerCase();
          if (!message.includes("json")) {
            throw err;
          }
        } else {
          throw err;
        }
      }
    }

    const safeDisplayName = auth.isAnonymous
      ? ""
      : (auth.displayName || requestedDisplayName || "").trim();

    if (auth.supabase) {
      await syncSupabaseIdentityStatus(
        auth.supabase,
        auth.userId,
        auth.isAnonymous,
        safeDisplayName
      );
    }

    const res = NextResponse.json(
      {
        synced: true,
        userId: auth.userId,
        isAnonymous: auth.isAnonymous,
        displayName: safeDisplayName,
      },
      { status: 200 }
    );
    return attachAuthCookies(res, setCookieHeaders);
  } catch (err: unknown) {
    const payload = toSafeErrorPayload(err);
    const res = NextResponse.json(payload, { status: payload.statusCode });
    return attachAuthCookies(res, setCookieHeaders);
  }
}
