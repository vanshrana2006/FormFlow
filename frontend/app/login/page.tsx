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
  if (score <= 1) return { score: 1, label: "Weak", color: "bg-[#FF3D00]" };
  if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-400" };
  if (score === 3) return { score: 3, label: "Good", color: "bg-[#2B59FF]" };
  return { score: 4, label: "Strong", color: "bg-[#00C47D]" };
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
    <div className="grid min-h-screen bg-[#08080A] text-[#F4F3EE] lg:grid-cols-12">
      {/* Left Architectural Studio Showcase */}
      <div className="bg-studio-dots relative hidden flex-col justify-between overflow-hidden border-r border-white/[0.09] bg-[#08080A] p-12 text-[#F4F3EE] lg:col-span-5 lg:flex">
        <div className="relative z-10 flex items-center justify-between border-b border-white/[0.08] pb-6">
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-white/20 bg-[#F4F3EE] text-[#08080A] transition group-hover:border-[#D4FF00] group-hover:bg-[#D4FF00]">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <span className="font-display text-lg font-semibold tracking-[-0.02em]">
                FormFlow
              </span>
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#7A7B86]">
                STUDIO // AUTH_GATE
              </p>
            </div>
          </Link>
          <Link
            href="/"
            className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#8E9099] transition hover:text-[#D4FF00]"
          >
            &larr; Atlas
          </Link>
        </div>

        <div className="relative z-10 my-10">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.2em] text-[#D4FF00]">
              [01] CONVERSATIONAL INSTRUMENT
            </p>
            <span className="font-mono-tech text-[10px] text-[#64656F]">
              FF-PREVIEW
            </span>
          </div>
          <div className="rounded-[6px] border border-white/[0.14] bg-[#0F0F13] p-6 shadow-[8px_8px_0_rgba(43,89,255,0.22)]">
            <div className="font-mono-tech flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[#2B59FF]">
              <span>01</span>
              <ArrowRight className="h-3 w-3" />
              <span>Customer Pulse</span>
            </div>
            <h2 className="font-display mt-3 text-xl font-medium leading-snug tracking-[-0.02em] text-[#F4F3EE]">
              How effortless was setting up your workflow today?
            </h2>
            <div className="mt-5 space-y-2">
              {[
                "Effortless — shipped in minutes",
                "Smooth with minor tweaks",
              ].map((choice, i) => (
                <div
                  key={choice}
                  className={`flex items-center gap-3 rounded-[4px] border px-3 py-2.5 text-xs transition ${
                    i === 0
                      ? "border-[#D4FF00]/65 bg-[#D4FF00]/10 text-[#F4F3EE]"
                      : "border-white/10 bg-[#08080A] text-[#A4A6B0]"
                  }`}
                >
                  <span
                    className={`font-mono-tech flex h-5 w-5 items-center justify-center rounded-[2px] border text-[10px] font-bold ${
                      i === 0
                        ? "border-[#D4FF00] bg-[#D4FF00] text-[#08080A]"
                        : "border-white/25 text-[#8E9099]"
                    }`}
                  >
                    {i === 0 ? "A" : "B"}
                  </span>
                  <span>{choice}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-2.5 border-t border-white/[0.08] pt-6 text-xs text-[#8E9099]">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#00C47D]" />
            <span>Multi-page conversational builder with live logic jumps</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#2B59FF]" />
            <span>Isolated workspaces with role-based permissions &amp; OTP recovery</span>
          </div>
        </div>
      </div>

      {/* Right Interactive Auth Surface */}
      <div className="bg-cosmos flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <GlassPanel glow className="w-full max-w-md border-white/[0.14] bg-[#0F0F13] p-7 sm:p-8">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-white/20 bg-[#F4F3EE] text-[#08080A]">
                <Layers className="h-4 w-4" />
              </div>
              <span className="font-display text-base font-semibold tracking-tight text-[#F4F3EE]">
                FormFlow
              </span>
            </Link>
            <Link
              href="/"
              className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#8E9099] hover:text-[#D4FF00]"
            >
              Atlas
            </Link>
          </div>

          {(mode === "login" || mode === "register") && (
            <>
              <div className="mb-6 grid grid-cols-2 rounded-[4px] border border-white/[0.1] bg-[#08080A] p-1">
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className={`rounded-[3px] py-2 text-xs font-semibold transition ${
                    mode === "login"
                      ? "bg-[#F4F3EE] text-[#08080A]"
                      : "text-[#8E9099] hover:text-[#F4F3EE]"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => switchMode("register")}
                  className={`rounded-[3px] py-2 text-xs font-semibold transition ${
                    mode === "register"
                      ? "bg-[#F4F3EE] text-[#08080A]"
                      : "text-[#8E9099] hover:text-[#F4F3EE]"
                  }`}
                >
                  Create account
                </button>
              </div>

              <div className="mb-5">
                <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#F4F3EE]">
                  {mode === "login"
                    ? "Sign in to your studio"
                    : "Create your workspace"}
                </h1>
                <p className="mt-1 text-xs text-[#8E9099]">
                  {mode === "login"
                    ? "Access your forms, response analytics, contacts, and automations."
                    : "Register a private workspace or auto-join a team invitation."}
                </p>
              </div>

              <form onSubmit={handleLoginOrRegister} className="space-y-4">
                {mode === "register" && (
                  <>
                    <div>
                      <label className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-[#A4A6B0]">
                        Full name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Morgan"
                        className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3.5 py-2.5 text-sm text-[#F4F3EE] outline-none transition placeholder:text-[#64656F] focus:border-[#D4FF00]"
                      />
                    </div>
                    <div>
                      <label className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-[#A4A6B0]">
                        Workspace name{" "}
                        <span className="font-normal lowercase text-[#64656F]">
                          (optional if invited)
                        </span>
                      </label>
                      <input
                        type="text"
                        value={workspaceName}
                        onChange={(e) => setWorkspaceName(e.target.value)}
                        placeholder="Acme Research"
                        className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3.5 py-2.5 text-sm text-[#F4F3EE] outline-none transition placeholder:text-[#64656F] focus:border-[#D4FF00]"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-[#A4A6B0]">
                    Email address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3.5 py-2.5 text-sm text-[#F4F3EE] outline-none transition placeholder:text-[#64656F] focus:border-[#D4FF00]"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.14em] text-[#A4A6B0]">
                      Password *
                    </label>
                    {mode === "login" && (
                      <button
                        type="button"
                        onClick={() => switchMode("forgot_email")}
                        className="text-xs font-medium text-[#2B59FF] hover:text-[#D4FF00]"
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
                      className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3.5 py-2.5 pr-10 text-sm text-[#F4F3EE] outline-none transition placeholder:text-[#64656F] focus:border-[#D4FF00]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E9099] hover:text-[#F4F3EE]"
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
                            className={`h-1 flex-1 rounded-[1px] ${
                              strength.score >= lvl
                                ? strength.color
                                : "bg-white/10"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-mono-tech text-[10px] font-medium uppercase text-[#CBD5E1]">
                        {strength.label}
                      </span>
                    </div>
                  )}
                </div>

                {mode === "register" && (
                  <div>
                    <label className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-[#A4A6B0]">
                      Confirm password *
                    </label>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3.5 py-2.5 text-sm text-[#F4F3EE] outline-none transition placeholder:text-[#64656F] focus:border-[#D4FF00]"
                    />
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="rounded-[4px] border border-[#FF3D00]/45 bg-[#FF3D00]/12 px-3.5 py-2.5 text-xs font-medium text-[#FFB4A0]"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-[4px] bg-[#F4F3EE] px-4 py-2.5 text-sm font-semibold text-[#08080A] transition hover:bg-[#D4FF00] disabled:opacity-50"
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
                <div className="mt-6 flex items-center justify-between gap-3 rounded-[4px] border border-white/[0.1] bg-[#08080A] px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F4F3EE]">
                      Seeded Demo Account
                    </p>
                    <p className="truncate text-[11px] text-[#8E9099]">
                      Explore pre-loaded forms &amp; submissions
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDemoFill()}
                    disabled={submitting}
                    className="shrink-0 rounded-[4px] border border-white/15 bg-[#15151B] px-3 py-1.5 text-xs font-semibold text-[#F4F3EE] transition hover:border-[#D4FF00] hover:text-[#D4FF00]"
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
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#8E9099] hover:text-[#F4F3EE]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to sign in</span>
              </button>
              <div className="mb-5">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[4px] border border-[#2B59FF]/40 bg-[#2B59FF]/15 text-[#2B59FF]">
                  <Mail className="h-5 w-5" />
                </div>
                <h1 className="font-display text-xl font-semibold tracking-tight text-[#F4F3EE]">
                  Forgot your password?
                </h1>
                <p className="mt-1 text-xs text-[#8E9099]">
                  Enter your account email and we will generate a 6-digit one-time verification code (OTP).
                </p>
              </div>

              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-[#A4A6B0]">
                    Account email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3.5 py-2.5 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-[4px] border border-[#FF3D00]/45 bg-[#FF3D00]/12 px-3.5 py-2.5 text-xs font-medium text-[#FFB4A0]"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-[4px] bg-[#F4F3EE] px-4 py-2.5 text-sm font-semibold text-[#08080A] transition hover:bg-[#D4FF00] disabled:opacity-50"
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
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#8E9099] hover:text-[#F4F3EE]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Change email</span>
              </button>
              <div className="mb-4">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[4px] border border-[#2B59FF]/40 bg-[#2B59FF]/15 text-[#2B59FF]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h1 className="font-display text-xl font-semibold tracking-tight text-[#F4F3EE]">
                  Enter verification code
                </h1>
                <p className="mt-1 text-xs text-[#8E9099]">
                  {otpMessage || `Enter the 6-digit code for ${email}.`}
                </p>
              </div>

              {deliveryMode === "dev_preview" && devOtpPreview && (
                <div className="mb-4 rounded-[4px] border border-[#D4FF00]/40 bg-[#D4FF00]/10 p-3 text-xs text-[#F4F3EE]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <Sparkles className="h-3.5 w-3.5 text-[#D4FF00]" />
                      <span>Local Dev OTP Preview:</span>
                      <code className="rounded-[2px] border border-[#D4FF00]/40 bg-[#08080A] px-2 py-0.5 font-mono text-sm font-bold tracking-widest text-[#D4FF00]">
                        {devOtpPreview}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOtp(devOtpPreview)}
                      className="rounded-[3px] bg-[#D4FF00] px-2.5 py-1 text-[11px] font-semibold text-[#08080A] hover:brightness-95"
                    >
                      Fill code
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.14em] text-[#A4A6B0]">
                      6-digit OTP *
                    </span>
                    <span className="font-mono-tech tabular-nums text-[11px] text-[#8E9099]">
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
                    className="w-full rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3.5 py-3 text-center font-mono text-xl font-semibold tracking-[0.45em] text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-[4px] border border-[#FF3D00]/45 bg-[#FF3D00]/12 px-3.5 py-2.5 text-xs font-medium text-[#FFB4A0]"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || otp.length !== 6}
                  className="flex w-full items-center justify-center gap-2 rounded-[4px] bg-[#F4F3EE] px-4 py-2.5 text-sm font-semibold text-[#08080A] transition hover:bg-[#D4FF00] disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Verify code</span>
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSendOtp()}
                    className="text-xs font-medium text-[#2B59FF] hover:text-[#D4FF00] disabled:opacity-50"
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
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[4px] border border-[#00C47D]/40 bg-[#00C47D]/15 text-[#00C47D]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <h1 className="font-display text-xl font-semibold tracking-tight text-[#F4F3EE]">
                  Set a new password
                </h1>
                <p className="mt-1 text-xs text-[#8E9099]">
                  Choose a strong password for <strong className="text-[#F4F3EE]">{email}</strong>. Previous sessions will be signed out.
                </p>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-[#A4A6B0]">
                    New password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3.5 py-2.5 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
                  />
                  {password && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex flex-1 gap-1">
                        {[1, 2, 3, 4].map((lvl) => (
                          <div
                            key={lvl}
                            className={`h-1 flex-1 rounded-[1px] ${
                              strength.score >= lvl
                                ? strength.color
                                : "bg-white/10"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-mono-tech text-[10px] font-medium uppercase text-[#CBD5E1]">
                        {strength.label}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-[#A4A6B0]">
                    Confirm new password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3.5 py-2.5 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-[4px] border border-[#FF3D00]/45 bg-[#FF3D00]/12 px-3.5 py-2.5 text-xs font-medium text-[#FFB4A0]"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-[4px] bg-[#F4F3EE] px-4 py-2.5 text-sm font-semibold text-[#08080A] transition hover:bg-[#D4FF00] disabled:opacity-50"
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
