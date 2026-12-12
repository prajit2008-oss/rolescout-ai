import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { UnauthorizedError } from "@/lib/errors";
import { resolveWorkspaceSession } from "@/lib/security/session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClientForRequest } from "@/lib/supabase/server";

export interface AuthenticatedContext {
  authProvider: "supabase" | "legacy-session";
  userId: string;
  isAnonymous: boolean;
  email: string | null;
  displayName: string | null;
  supabase: SupabaseClient | null;
  setCookieHeaders: string[];
}

export async function resolveAuthenticatedContext(
  req: Request
): Promise<AuthenticatedContext> {
  if (isSupabaseConfigured()) {
    const clientHandle = await createSupabaseServerClientForRequest(req);
    if (!clientHandle) {
      throw new UnauthorizedError(
        "Supabase authentication service could not be initialized."
      );
    }

    const { supabase, getSetCookieHeaders } = clientHandle;
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      throw new UnauthorizedError(
        "Your session has expired or you are not signed in. Please sign in or click Continue as Guest / Judge."
      );
    }

    const metaName =
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : null;

    return {
      authProvider: "supabase",
      userId: user.id,
      isAnonymous: Boolean(user.is_anonymous),
      email: user.is_anonymous ? null : (user.email ?? null),
      displayName: user.is_anonymous ? null : metaName,
      supabase,
      setCookieHeaders: getSetCookieHeaders(),
    };
  }

  // Fallback for local unit/API tests or unconfigured local workspace when Supabase env vars are omitted
  const legacySession = resolveWorkspaceSession(req);
  return {
    authProvider: "legacy-session",
    userId: legacySession.sessionId,
    isAnonymous: true,
    email: null,
    displayName: null,
    supabase: null,
    setCookieHeaders: legacySession.setCookieHeader
      ? [legacySession.setCookieHeader]
      : [],
  };
}

export function attachAuthCookies(
  response: NextResponse,
  setCookieHeaders: ReadonlyArray<string>
): NextResponse {
  for (const header of setCookieHeaders) {
    response.headers.append("Set-Cookie", header);
  }
  return response;
}
