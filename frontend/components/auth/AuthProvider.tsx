"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authService, type AuthSession } from "@/services/authService";

interface AuthContextValue {
  session: AuthSession | null;
  loading: boolean;
  refreshSession: () => Promise<void>;
  setSession: React.Dispatch<React.SetStateAction<AuthSession | null>>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isPublicRoute(pathname: string): boolean {
  return (
    pathname === "/login" ||
    pathname.startsWith("/form/") ||
    pathname.startsWith("/p/")
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(!isPublicRoute(pathname));
  const sessionRef = useRef<AuthSession | null>(null);
  sessionRef.current = session;

  const publicRoute = isPublicRoute(pathname);

  const refreshSession = useCallback(async () => {
    try {
      const me = await authService.me();
      setSession(me);
    } catch {
      setSession(null);
      if (!isPublicRoute(window.location.pathname)) {
        router.replace("/login");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (publicRoute) {
      setLoading(false);
      return;
    }
    if (sessionRef.current) {
      setLoading(false);
      return;
    }
    void refreshSession();
  }, [publicRoute, refreshSession]);

  const logout = useCallback(async () => {
    await authService.logout();
    setSession(null);
    router.push("/login");
  }, [router]);

  if (!publicRoute && loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F6]">
        <div className="flex items-center gap-2 text-sm text-[#5E5E5E]">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Checking session...</span>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{ session, loading, refreshSession, setSession, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    return {
      session: null,
      loading: false,
      refreshSession: async () => {},
      setSession: () => {},
      logout: async () => {},
    };
  }
  return ctx;
}
