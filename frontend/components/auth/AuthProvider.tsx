"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getStoredAccessToken, setLoggingOut } from "@/lib/api";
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
    pathname === "/" ||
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
    if (pathname === "/login") {
      setLoggingOut(false);
    }
    if (publicRoute) {
      setLoading(false);
      if (pathname === "/" && !sessionRef.current) {
        try {
          const hasStoredToken = Boolean(getStoredAccessToken());
          if (hasStoredToken) {
            void authService
              .me()
              .then(setSession)
              .catch(() => setSession(null));
          }
        } catch {
          // ignore storage unavailability
        }
      }
      return;
    }
    if (sessionRef.current) {
      setLoading(false);
      return;
    }
    void refreshSession();
  }, [pathname, publicRoute, refreshSession]);

  const logout = useCallback(async () => {
    setLoggingOut(true);
    await authService.logout();
    setSession(null);
    router.replace("/login");
  }, [router]);

  if (!publicRoute && loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08080A]">
        <div className="flex items-center gap-2.5 border border-white/[0.14] bg-[#0F0F13] px-4 py-2 font-mono-tech text-xs uppercase tracking-[0.12em] text-[#F4F3EE]">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4FF00]" />
          <span>Verifying session</span>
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
