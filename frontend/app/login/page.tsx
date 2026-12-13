"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { GlassPanel } from "@/components/common/GlassPanel";
import { useToast } from "@/components/common/ToastProvider";
import { extractErrorMessage } from "@/lib/api";
import { authService } from "@/services/authService";

type AuthViewMode =
  | "login"
  | "register"
  | "forgot_email"
  | "forgot_otp"
  | "forgot_reset";

function getPasswordStrength(pw: string): {
  score: number;
  label: string;
  color: string;
} {
  if (!pw) return { score: 0, label: "", color: "bg-white/15" };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: "Weak", color: "bg-rose-500" };
  if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-400" };
  if (score === 3) return { score: 3, label: "Good", color: "bg-[#38BDF8]" };
  return { score: 4, label: "Strong", color: "bg-emerald-400" };
}

export default function LoginPage() {
  const router = useRouter();
  const { setSession } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthViewMode>("login");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [otp, setOtp] = useState("");
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<string | null>(null);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);
  const [expiresCountdown, setExpiresCountdown] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (expiresCountdown <= 0) return;
    const t = setInterval(() => {
      setExpiresCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [expiresCountdown]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const switchMode = (next: AuthViewMode) => {
    setMode(next);
    setError(null);
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
  };

  const handleLoginOrRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);
      if (mode === "register" && password !== confirmPassword) {
        setError("Passwords do not match.");
        setSubmitting(false);
        return;
      }
      const sess =
        mode === "login"
          ? await authService.login(email.trim(), password)
          : await authService.register({
              email: email.trim(),
              name: name.trim(),
              password,
              workspace_name: workspaceName.trim() || undefined,
            });
      setSession(sess);
      showToast(
        mode === "login" ? "Welcome back!" : "Workspace ready",
        "success"
      );
      router.push("/dashboard");
    } catch (err) {
      setError(extractErrorMessage(err, "Authentication failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!email.trim()) {
      setError("Please enter your account email address.");
      return;
    }
    try {
      setSubmitting(true);
      setError(null);
      const res = await authService.forgotPassword(email.trim());
      setDeliveryMode(res.delivery_mode);
      setDevOtpPreview(res.dev_otp ?? null);
      setOtpMessage(res.message);
      setExpiresCountdown(res.expires_in_seconds || 600);
      setOtp("");
      setMode("forgot_otp");
      showToast("Verification code generated", "info");
    } catch (err) {
      setError(extractErrorMessage(err, "Could not send verification code"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);
      await authService.verifyOtp(email.trim(), otp.trim());
      setMode("forgot_reset");
      showToast("Code verified. Choose a new password.", "success");
    } catch (err) {
      setError(extractErrorMessage(err, "Invalid or expired OTP"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    try {
      setSubmitting(true);
      setError(null);
      const sess = await authService.resetPassword({
        email: email.trim(),
        otp: otp.trim(),
        new_password: password,
      });
      setSession(sess);
      showToast("Password reset & signed in", "success");
      router.push("/dashboard");
    } catch (err) {
      setError(extractErrorMessage(err, "Could not reset password"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoFill = async () => {
    try {
      setSubmitting(true);
      setError(null);
      const sess = await authService.login(
        "creator@formflow.local",
        "formflow123"
      );
      setSession(sess);
      showToast("Signed in as Creator Admin", "success");
      router.push("/dashboard");
    } catch (err) {
      setError(extractErrorMessage(err, "Demo sign in failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const strength = getPasswordStrength(password);

  return (
    <div className="grid min-h-screen bg-cosmos text-[#F8FAFC] lg:grid-cols-12">
      {/* Left Cosmic Showcase */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/[0.08] bg-[#060711] p-12 text-white lg:col-span-5 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-12 h-80 w-80 rounded-full bg-[#7C3AED]/25 blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-[#38BDF8]/20 blur-[110px]"
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-[#7C3AED] to-[#3B82F6] text-white shadow-[0_0_24px_-4px_rgba(124,58,237,0.75)]">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-semibold tracking-tight">
                FormFlow
              </span>
              <p className="text-xs text-[#94A3B8]">
                3D Conversational Studio
              </p>
            </div>
          </Link>
          <Link
            href="/"
            className="text-xs font-medium text-[#94A3B8] transition hover:text-white"
          >
            Back to Universe
          </Link>
        </div>

        <div className="relative z-10 my-10">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#38BDF8]">
            Respondent Experience
          </p>
          <GlassPanel glow tone="violet" className="p-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#C4B5FD]">
              <span>1</span>
              <ArrowRight className="h-3 w-3" />
              <span>Customer Pulse</span>
            </div>
            <h2 className="mt-2.5 text-xl font-medium leading-snug text-white">
              How effortless was setting up your workflow today?
            </h2>
            <div className="mt-4 space-y-2">
              {[
                "Effortless — shipped in minutes",
                "Smooth with minor tweaks",
              ].map((choice, i) => (
                <div
                  key={choice}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2 text-xs ${
                    i === 0
                      ? "border-[#8B5CF6]/60 bg-[#8B5CF6]/20 text-white"
                      : "border-white/10 bg-white/[0.03] text-[#CBD5E1]"
                  }`}
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded border border-white/25 text-[10px] font-bold">
                    {i === 0 ? "A" : "B"}
                  </span>
                  <span>{choice}</span>
                </div>
              ))}
            </div>
          </GlassPanel>
        </div>

        <div className="relative z-10 space-y-2 text-xs text-[#94A3B8]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>Multi-page conversational builder with live logic jumps</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span>Isolated workspaces with role-based permissions &amp; OTP recovery</span>
          </div>
        </div>
      </div>

      {/* Right Interactive Auth Surface */}
      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <GlassPanel glow className="w-full max-w-md p-7 sm:p-8">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#3B82F6] text-white">
                <Layers className="h-4 w-4" />
              </div>
              <span className="text-base font-semibold tracking-tight text-white">
                FormFlow
              </span>
            </Link>
            <Link href="/" className="text-xs text-[#94A3B8] hover:text-white">
              3D Home
            </Link>
          </div>

          {(mode === "login" || mode === "register") && (
            <>
              <div className="mb-6 grid grid-cols-2 rounded-xl border border-white/[0.08] bg-white/[0.04] p-1">
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    mode === "login"
                      ? "bg-[#8B5CF6]/25 text-white ring-1 ring-[#8B5CF6]/45"
                      : "text-[#94A3B8] hover:text-white"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => switchMode("register")}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    mode === "register"
                      ? "bg-[#8B5CF6]/25 text-white ring-1 ring-[#8B5CF6]/45"
                      : "text-[#94A3B8] hover:text-white"
                  }`}
                >
                  Create account
                </button>
              </div>

              <div className="mb-5">
                <h1 className="text-xl font-semibold tracking-tight text-white">
                  {mode === "login"
                    ? "Sign in to your studio"
                    : "Create your workspace"}
                </h1>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  {mode === "login"
                    ? "Access your forms, response analytics, contacts, and automations."
                    : "Register a private workspace or auto-join a team invitation."}
                </p>
              </div>

              <form onSubmit={handleLoginOrRegister} className="space-y-4">
                {mode === "register" && (
                  <>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                        Full name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Morgan"
                        className="w-full rounded-xl border border-white/[0.12] bg-[#080A16] px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-[#64748B] focus:border-[#8B5CF6]"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                        Workspace name{" "}
                        <span className="font-normal text-[#64748B]">
                          (optional if invited)
                        </span>
                      </label>
                      <input
                        type="text"
                        value={workspaceName}
                        onChange={(e) => setWorkspaceName(e.target.value)}
                        placeholder="Acme Research"
                        className="w-full rounded-xl border border-white/[0.12] bg-[#080A16] px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-[#64748B] focus:border-[#8B5CF6]"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                    Email address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-xl border border-white/[0.12] bg-[#080A16] px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-[#64748B] focus:border-[#8B5CF6]"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-medium text-[#CBD5E1]">
                      Password *
                    </label>
                    {mode === "login" && (
                      <button
                        type="button"
                        onClick={() => switchMode("forgot_email")}
                        className="text-xs font-medium text-[#38BDF8] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={mode === "register" ? 6 : 1}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-white/[0.12] bg-[#080A16] px-3.5 py-2.5 pr-10 text-sm text-white outline-none transition placeholder:text-[#64748B] focus:border-[#8B5CF6]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {mode === "register" && password && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex flex-1 gap-1">
                        {[1, 2, 3, 4].map((lvl) => (
                          <div
                            key={lvl}
                            className={`h-1 flex-1 rounded-full ${
                              strength.score >= lvl
                                ? strength.color
                                : "bg-white/10"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-medium text-[#CBD5E1]">
                        {strength.label}
                      </span>
                    </div>
                  )}
                </div>

                {mode === "register" && (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                      Confirm password *
                    </label>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-white/[0.12] bg-[#080A16] px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-[#64748B] focus:border-[#8B5CF6]"
                    />
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-500/35 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_28px_-6px_rgba(124,58,237,0.55)] transition hover:brightness-110 disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {mode === "login" ? "Sign in" : "Create workspace"}
                  </span>
                </button>
              </form>

              {mode === "login" && (
                <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">
                      Seeded Demo Account
                    </p>
                    <p className="truncate text-[11px] text-[#94A3B8]">
                      Explore pre-loaded forms &amp; submissions
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDemoFill()}
                    disabled={submitting}
                    className="shrink-0 rounded-lg border border-white/15 bg-white/[0.08] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/[0.15]"
                  >
                    Use Demo
                  </button>
                </div>
              )}
            </>
          )}

          {mode === "forgot_email" && (
            <div>
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to sign in</span>
              </button>
              <div className="mb-5">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] ring-1 ring-[#38BDF8]/30">
                  <Mail className="h-5 w-5" />
                </div>
                <h1 className="text-xl font-semibold tracking-tight text-white">
                  Forgot your password?
                </h1>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  Enter your account email and we will generate a 6-digit one-time verification code (OTP).
                </p>
              </div>

              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                    Account email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-xl border border-white/[0.12] bg-[#080A16] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#8B5CF6]"
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-500/35 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Send OTP code</span>
                </button>
              </form>
            </div>
          )}

          {mode === "forgot_otp" && (
            <div>
              <button
                type="button"
                onClick={() => switchMode("forgot_email")}
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Change email</span>
              </button>
              <div className="mb-4">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] ring-1 ring-[#38BDF8]/30">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h1 className="text-xl font-semibold tracking-tight text-white">
                  Enter verification code
                </h1>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  {otpMessage || `Enter the 6-digit code for ${email}.`}
                </p>
              </div>

              {deliveryMode === "dev_preview" && devOtpPreview && (
                <div className="mb-4 rounded-xl border border-amber-400/30 bg-amber-500/15 p-3 text-xs text-amber-200">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Local Dev OTP Preview:</span>
                      <code className="rounded bg-[#080A16] px-2 py-0.5 font-mono text-sm font-bold tracking-widest text-white ring-1 ring-amber-400/40">
                        {devOtpPreview}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOtp(devOtpPreview)}
                      className="rounded-lg bg-amber-500/30 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-500/45"
                    >
                      Fill code
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#CBD5E1]">
                      6-digit OTP *
                    </span>
                    <span className="tabular-nums text-[#94A3B8]">
                      {expiresCountdown > 0
                        ? `Expires in ${formatTimer(expiresCountdown)}`
                        : "Code expired"}
                    </span>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="000000"
                    aria-label="6-digit OTP"
                    className="w-full rounded-xl border border-white/[0.12] bg-[#080A16] px-3.5 py-3 text-center font-mono text-xl font-semibold tracking-[0.45em] text-white outline-none focus:border-[#8B5CF6]"
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-500/35 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || otp.length !== 6}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Verify code</span>
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSendOtp()}
                    className="text-xs font-medium text-[#38BDF8] hover:underline disabled:opacity-50"
                  >
                    Resend verification code
                  </button>
                </div>
              </form>
            </div>
          )}

          {mode === "forgot_reset" && (
            <div>
              <div className="mb-5">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30">
                  <KeyRound className="h-5 w-5" />
                </div>
                <h1 className="text-xl font-semibold tracking-tight text-white">
                  Set a new password
                </h1>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  Choose a strong password for <strong className="text-white">{email}</strong>. Previous sessions will be signed out.
                </p>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                    New password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full rounded-xl border border-white/[0.12] bg-[#080A16] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#8B5CF6]"
                  />
                  {password && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex flex-1 gap-1">
                        {[1, 2, 3, 4].map((lvl) => (
                          <div
                            key={lvl}
                            className={`h-1 flex-1 rounded-full ${
                              strength.score >= lvl
                                ? strength.color
                                : "bg-white/10"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-medium text-[#CBD5E1]">
                        {strength.label}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                    Confirm new password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full rounded-xl border border-white/[0.12] bg-[#080A16] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#8B5CF6]"
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-500/35 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Reset password &amp; sign in</span>
                </button>
              </form>
            </div>
          )}
        </GlassPanel>
      </div>
    </div>
  );
}
