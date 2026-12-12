import { AppEntryCoordinator } from "@/components/AppEntryCoordinator";
import type { AuthSessionSummary } from "@/components/AuthGate";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClientForComponent } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams?: Promise<{ auth_error?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const supabaseConfigured = isSupabaseConfigured();
  const params = searchParams ? await searchParams : {};

  let initialAuth: AuthSessionSummary = {
    isAuthenticated: false,
    isAnonymous: false,
    userId: null,
    email: null,
    displayName: "",
  };

  if (supabaseConfigured) {
    try {
      const serverClient = await createSupabaseServerClientForComponent();
      const user = serverClient?.user ?? null;
      if (user) {
        const isAnon = Boolean(user.is_anonymous);
        const fullName =
          typeof user.user_metadata?.full_name === "string"
            ? user.user_metadata.full_name
            : "";

        initialAuth = {
          isAuthenticated: true,
          isAnonymous: isAnon,
          userId: user.id,
          email: isAnon ? null : (user.email ?? null),
          displayName: isAnon ? "Guest Explorer" : fullName,
        };
      }
    } catch {
      // Unauthenticated or invalid session -> render AuthGate cleanly
    }
  }

  const initialNotice =
    params.auth_error === "callback_failed"
      ? "Email verification or password recovery link expired or was invalid. Please request a fresh link."
      : params.auth_error === "invalid_callback"
        ? "Invalid authentication callback parameters."
        : null;

  return (
    <AppEntryCoordinator
      supabaseConfigured={supabaseConfigured}
      initialAuth={initialAuth}
      initialNotice={initialNotice}
    />
  );
}
