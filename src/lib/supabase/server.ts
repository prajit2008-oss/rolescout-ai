import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

interface CookieItem {
  name: string;
  value: string;
}

interface PendingCookieWrite {
  name: string;
  value: string;
  options: CookieOptions;
}

function parseRawCookieHeader(headerValue: string | null): CookieItem[] {
  if (!headerValue) {
    return [];
  }
  const list: CookieItem[] = [];
  for (const part of headerValue.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }
    const name = part.slice(0, eqIndex).trim();
    const rawVal = part.slice(eqIndex + 1).trim();
    try {
      list.push({ name, value: decodeURIComponent(rawVal) });
    } catch {
      list.push({ name, value: rawVal });
    }
  }
  return list;
}

function serializeSetCookie(
  name: string,
  value: string,
  options: CookieOptions
): string {
  const parts = [`${name}=${encodeURIComponent(value)}`];
  parts.push(`Path=${options.path ?? "/"}`);
  if (options.maxAge !== undefined) {
    parts.push(`Max-Age=${options.maxAge}`);
  }
  if (options.expires) {
    const expDate =
      options.expires instanceof Date
        ? options.expires
        : new Date(options.expires);
    parts.push(`Expires=${expDate.toUTCString()}`);
  }
  if (options.domain) {
    parts.push(`Domain=${options.domain}`);
  }
  if (options.httpOnly) {
    parts.push("HttpOnly");
  }
  if (options.secure) {
    parts.push("Secure");
  }
  if (options.sameSite) {
    const s =
      options.sameSite === true
        ? "Strict"
        : String(options.sameSite);
    parts.push(`SameSite=${s}`);
  }
  return parts.join("; ");
}

export async function createSupabaseServerClientForComponent(): Promise<{
  supabase: SupabaseClient;
  user: User | null;
} | null> {
  const config = getSupabasePublicConfig();
  if (!config) {
    return null;
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot mutate response headers during render; handled by client/route refresh
        }
      },
    },
  });

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return { supabase, user };
  } catch {
    return { supabase, user: null };
  }
}

export async function createSupabaseServerClientForRequest(
  req: Request
): Promise<{
  supabase: SupabaseClient;
  getSetCookieHeaders: () => string[];
} | null> {
  const config = getSupabasePublicConfig();
  if (!config) {
    return null;
  }

  let initialCookies: CookieItem[];
  try {
    const store = await cookies();
    initialCookies = store.getAll();
  } catch {
    initialCookies = parseRawCookieHeader(req.headers.get("cookie"));
  }

  const pendingWrites: PendingCookieWrite[] = [];

  const supabase = createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return initialCookies;
      },
      setAll(cookiesToSet) {
        for (const item of cookiesToSet) {
          pendingWrites.push(item);
        }
      },
    },
  });

  return {
    supabase,
    getSetCookieHeaders: () =>
      pendingWrites.map((item) =>
        serializeSetCookie(item.name, item.value, item.options)
      ),
  };
}
