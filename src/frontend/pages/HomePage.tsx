"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Droplets } from "lucide-react";
import type { AuthUserSession } from "@/backend/services/authService";
import { AquaWiseApp } from "@/frontend/components/AquaWiseApp";
import { LoginView } from "@/frontend/components/LoginView";

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

/**
 * Primary AquaWise frontend page wrapper rendered by the Next.js App Router.
 * Checks `/api/auth/session` on client mount and gates access behind Login & OTP.
 */
export function HomePage() {
  const isClient = useIsClient();
  const [user, setUser] = useState<AuthUserSession | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    if (!isClient) return;
    let active = true;
    fetch("/api/auth/session")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data?.authenticated && data?.user) {
          setUser(data.user as AuthUserSession);
        } else {
          setUser(null);
        }
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, [isClient]);

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  };

  if (!isClient || checkingSession) {
    return (
      <div className="hydro-canvas-bg flex h-dvh flex-col overflow-hidden">
        <div className="border-b border-cyan-900/10 bg-white/85 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="mx-auto flex max-w-[1600px] items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B3C49] to-[#00B4D8] text-white">
              <Droplets className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-lg font-bold text-[#0B3C49]">
                AquaWise
              </p>
              <p className="text-xs text-slate-600">
                Intelligent Water Conservation Assistant
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex items-center gap-2.5 rounded-2xl border border-cyan-900/10 bg-white/80 px-5 py-3 text-sm font-medium text-[#0B3C49] shadow-sm">
            <Droplets className="h-4 w-4 animate-pulse text-[#00B4D8]" />
            <span>Loading AquaWise workspace...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView onAuthenticated={(verified) => setUser(verified)} />;
  }

  return <AquaWiseApp user={user} onSignOut={handleSignOut} />;
}
