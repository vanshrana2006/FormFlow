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
    if (publicRoute) {
      setLoading(false);
      // On homepage, check session passively if user already has a token
      if (pathname === "/" && !sessionRef.current) {
        try {
          const hasStoredToken = Boolean(
            typeof window !== "undefined" &&
              window.localStorage.getItem("ff_auth_token")
          );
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
    await authService.logout();
    setSession(null);
    router.push("/login");
  }, [router]);

  if (!publicRoute && loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#05050A]">
        <div className="flex items-center gap-2.5 rounded-full border border-white/[0.1] bg-[#0D1020]/90 px-4 py-2 text-sm text-[#CBD5E1] shadow-[0_0_32px_-8px_rgba(139,92,246,0.45)] backdrop-blur-xl">
          <Loader2 className="h-4 w-4 animate-spin text-[#A78BFA]" />
          <span>Synchronizing workspace...</span>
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
