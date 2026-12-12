import { NextResponse } from "next/server";
import { attachAuthCookies } from "@/lib/security/authContext";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClientForRequest } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function resolveSafeNextPath(rawNext: string | null): string {
  if (!rawNext) {
    return "/";
  }
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/";
  }
  return trimmed;
}

export async function GET(req: Request): Promise<NextResponse> {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const nextPath = resolveSafeNextPath(url.searchParams.get("next"));

  if (!isSupabaseConfigured() || !code) {
    return NextResponse.redirect(
      new URL("/?auth_error=invalid_callback", url.origin)
    );
  }

  const clientResult = await createSupabaseServerClientForRequest(req);
  if (!clientResult) {
    return NextResponse.redirect(
      new URL("/?auth_error=invalid_callback", url.origin)
    );
  }
  const { supabase, getSetCookieHeaders } = clientResult;
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    const failRes = NextResponse.redirect(
      new URL("/?auth_error=callback_failed", url.origin)
    );
    return attachAuthCookies(failRes, getSetCookieHeaders());
  }

  const okRes = NextResponse.redirect(new URL(nextPath, url.origin));
  return attachAuthCookies(okRes, getSetCookieHeaders());
}
