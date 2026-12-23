"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { type AuthSessionSummary } from "@/components/AuthGate";
import { AccountUpgradeModal } from "@/components/AccountUpgradeModal";
import { LandingPage } from "@/components/LandingPage";
import { RoleScoutShell } from "@/components/RoleScoutShell";

interface AppEntryCoordinatorProps {
  supabaseConfigured: boolean;
  initialAuth: AuthSessionSummary;
  initialNotice?: string | null;
}

export function AppEntryCoordinator({
  supabaseConfigured,
  initialAuth,
  initialNotice = null,
}: AppEntryCoordinatorProps) {
  const [authSession, setAuthSession] =
    useState<AuthSessionSummary>(initialAuth);
  const [gateNotice, setGateNotice] = useState<string | null>(initialNotice);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

  useEffect(() => {
    if (!supabaseConfigured) {
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return;
    }

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!session?.user) {
          setAuthSession((prev) => {
            if (prev.isAuthenticated && event !== "SIGNED_OUT") {
              setGateNotice(
                "Your previous session expired. Sign in again or start a fresh Guest / Judge session."
              );
            }
            return {
              isAuthenticated: false,
              isAnonymous: false,
              userId: null,
              email: null,
              displayName: "",
            };
          });
          setIsUpgradeModalOpen(false);
          return;
        }

        const user = session.user;
        const isAnon = Boolean(user.is_anonymous);
        const fullName =
          typeof user.user_metadata?.full_name === "string"
            ? user.user_metadata.full_name
            : "";

        setAuthSession({
          isAuthenticated: true,
          isAnonymous: isAnon,
          userId: user.id,
          email: isAnon ? null : (user.email ?? null),
          displayName: isAnon ? "Guest Explorer" : fullName,
        });
      }
    );

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [supabaseConfigured]);

  const handleSignOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    setIsUpgradeModalOpen(false);
    setGateNotice(null);
    if (supabase) {
      await Promise.race([
        supabase.auth.signOut().catch(() => undefined),
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    }
    setAuthSession({
      isAuthenticated: false,
      isAnonymous: false,
      userId: null,
      email: null,
      displayName: "",
    });
  }, []);

  const handleSessionExpired = useCallback(() => {
    setGateNotice(
      "Your workspace session expired. Please sign in or click Continue as Guest / Judge to reconnect."
    );
    setIsUpgradeModalOpen(false);
    setAuthSession({
      isAuthenticated: false,
      isAnonymous: false,
      userId: null,
      email: null,
      displayName: "",
    });
  }, []);

  if (!authSession.isAuthenticated) {
    return (
      <LandingPage
        supabaseConfigured={supabaseConfigured}
        initialNotice={gateNotice}
        onAuthenticated={(nextSession) => {
          setGateNotice(null);
          setAuthSession(nextSession);
        }}
      />
    );
  }

  return (
    <div className="rs-workspace min-h-screen bg-[#FAF9F6] text-[#171715]">
      <RoleScoutShell
        key={authSession.userId ?? "workspace"}
        authSession={authSession}
        onSignOut={handleSignOut}
        onOpenUpgradeAccount={() => setIsUpgradeModalOpen(true)}
        onSessionExpired={handleSessionExpired}
      />
      <AccountUpgradeModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        onUpgraded={(upgraded) => {
          setAuthSession(upgraded);
          setIsUpgradeModalOpen(false);
        }}
      />
    </div>
  );
}
