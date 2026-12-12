"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Droplets,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import type { AuthUserSession } from "@/backend/services/authService";

interface LoginViewProps {
  onAuthenticated: (user: AuthUserSession) => void;
}

export function LoginView({ onAuthenticated }: LoginViewProps) {
  const [emailInput, setEmailInput] = useState("");
  const [step, setStep] = useState<"request" | "verify">("request");
  const [normalizedEmail, setNormalizedEmail] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");

  const [otpDigits, setOtpDigits] = useState<string[]>([
    "",
    "",
    "",
    "",
    "",
    "",
  ]);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (step === "verify") {
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    }
  }, [step]);

  const validateEmailBeforeSend = ():
    | { ok: true; email: string }
    | { ok: false; error: string } => {
    const cleaned = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      return {
        ok: false,
        error:
          "Please enter a valid Gmail or email address (e.g. name@gmail.com).",
      };
    }
    return { ok: true, email: cleaned };
  };

  const requestOtp = async (emailToSend: string) => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: "email",
          identifier: emailToSend,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (typeof data?.retryAfterSeconds === "number") {
          setCooldownSeconds(data.retryAfterSeconds);
        }
        setErrorMessage(
          data?.message || "Unable to send OTP. Please check your email."
        );
        return;
      }

      setNormalizedEmail(emailToSend);
      setMaskedEmail(
        data.maskedTarget || data.maskedIdentifier || emailToSend
      );
      setOtpDigits(["", "", "", "", "", ""]);
      setCooldownSeconds(data.resendCooldownSeconds ?? 30);
      setStep("verify");
    } catch {
      setErrorMessage("Network error while requesting OTP. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateEmailBeforeSend();
    if (!validation.ok) {
      setErrorMessage(validation.error);
      return;
    }
    await requestOtp(validation.email);
  };

  const handleResendOtp = async () => {
    if (cooldownSeconds > 0 || isSubmitting) return;
    await requestOtp(normalizedEmail);
  };

  const handleOtpDigitChange = (index: number, rawVal: string) => {
    const cleaned = rawVal.replace(/\D/g, "");
    setErrorMessage(null);

    if (!cleaned) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split("");
      setOtpDigits((prev) => {
        const next = [...prev];
        chars.forEach((ch, offset) => {
          if (index + offset < 6) next[index + offset] = ch;
        });
        return next;
      });
      const focusIdx = Math.min(5, index + chars.length);
      otpRefs.current[focusIdx]?.focus();
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });

    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    setErrorMessage(null);
    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((digit, idx) => {
      next[idx] = digit;
    });
    setOtpDigits(next);
    const focusIdx = Math.min(5, pasted.length - 1);
    otpRefs.current[Math.max(0, focusIdx)]?.focus();
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const otpCode = otpDigits.join("");
    if (!/^\d{6}$/.test(otpCode)) {
      setErrorMessage("Please enter all 6 digits of your verification code.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: "email",
          identifier: normalizedEmail,
          otp: otpCode,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.user) {
        setErrorMessage(
          data?.message || "Invalid or expired OTP. Please try again."
        );
        return;
      }

      onAuthenticated(data.user as AuthUserSession);
    } catch {
      setErrorMessage("Network error while verifying OTP. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangeEmail = () => {
    setStep("request");
    setOtpDigits(["", "", "", "", "", ""]);
    setErrorMessage(null);
  };

  return (
    <div className="hydro-canvas-bg relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-10">
      {/* Subtle Ambient Wave Backdrop */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-56 overflow-hidden opacity-55"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="animate-wave-drift h-full w-[112%] -ml-[6%]"
        >
          <defs>
            <linearGradient id="login-wave-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#00B4D8" stopOpacity="0.16" />
              <stop offset="50%" stopColor="#10B981" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#0B3C49" stopOpacity="0.14" />
            </linearGradient>
          </defs>
          <path
            d="M0,84 C260,136 520,28 760,84 C1000,140 1240,36 1440,84 L1440,0 L0,0 Z"
            fill="url(#login-wave-grad)"
          />
        </svg>
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="overflow-hidden rounded-3xl border border-cyan-900/15 bg-white/90 shadow-xl shadow-cyan-950/5 backdrop-blur-md">
          {/* Card Header */}
          <div className="border-b border-cyan-900/10 bg-gradient-to-r from-[#0B3C49] via-[#0F5E6E] to-[#0077B6] px-6 py-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
                <Droplets className="h-6 w-6 text-[#67E8F9]" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold tracking-tight">
                  AquaWise
                </h1>
                <p className="text-xs text-cyan-100">
                  Sign in with Gmail / Email OTP
                </p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {step === "request" ? (
              <form onSubmit={handleSendSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="login-email-input"
                    className="mb-1.5 block text-xs font-semibold text-[#0B3C49]"
                  >
                    Gmail or Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="login-email-input"
                      type="email"
                      autoComplete="email"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        setErrorMessage(null);
                      }}
                      data-testid="login-email-input"
                      placeholder="you@gmail.com"
                      className="w-full rounded-xl border border-cyan-900/15 bg-[#F4F8F9] py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-[#00B4D8] focus:bg-white focus:ring-2 focus:ring-[#00B4D8]/20"
                    />
                  </div>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    data-testid="auth-error-alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  data-testid="send-otp-btn"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B3C49] to-[#0F5E6E] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Sending OTP...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4" />
                      <span>Send OTP</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifySubmit} className="space-y-5">
                {/* Masked Destination Confirmation + Change Email */}
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                    <p
                      data-testid="masked-destination"
                      className="text-xs leading-relaxed text-[#0B3C49]"
                    >
                      We sent a 6-digit verification code to{" "}
                      <strong className="tabular-nums font-bold">
                        {maskedEmail}
                      </strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleChangeEmail}
                    data-testid="change-contact-btn"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-cyan-900/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B3C49] transition hover:border-[#00B4D8]"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    <span>Change</span>
                  </button>
                </div>

                {/* 6-Digit OTP Boxes */}
                <div>
                  <label className="mb-2 block text-xs font-semibold text-[#0B3C49]">
                    Enter 6-digit OTP
                  </label>
                  <div
                    className="grid grid-cols-6 gap-2"
                    data-testid="otp-inputs-group"
                  >
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        autoComplete={idx === 0 ? "one-time-code" : "off"}
                        maxLength={6}
                        aria-label={`OTP digit ${idx + 1}`}
                        data-testid={`otp-digit-${idx}`}
                        value={digit}
                        onChange={(e) =>
                          handleOtpDigitChange(idx, e.target.value)
                        }
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        onPaste={handleOtpPaste}
                        className="tabular-nums h-12 w-full rounded-xl border border-cyan-900/20 bg-[#F4F8F9] text-center text-lg font-bold text-[#0B3C49] outline-none transition focus:border-[#00B4D8] focus:bg-white focus:ring-2 focus:ring-[#00B4D8]/25"
                      />
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">
                    Code expires in 5 minutes. Check your spam folder if it
                    doesn&apos;t appear in your inbox.
                  </p>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    data-testid="auth-error-alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || otpDigits.join("").length < 6}
                  data-testid="verify-otp-btn"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B3C49] to-[#10B981] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      <span>Verify &amp; Sign In</span>
                    </>
                  )}
                </button>

                {/* Resend Cooldown & Trigger */}
                <div className="flex items-center justify-between border-t border-cyan-900/10 pt-3 text-xs">
                  <span className="text-slate-500">Didn&apos;t receive it?</span>
                  {cooldownSeconds > 0 ? (
                    <span
                      data-testid="resend-cooldown"
                      className="tabular-nums font-semibold text-slate-500"
                    >
                      Resend OTP in {cooldownSeconds}s
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={isSubmitting}
                      data-testid="resend-otp-btn"
                      className="inline-flex items-center gap-1 font-semibold text-[#0B3C49] transition hover:text-[#00B4D8]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Resend OTP</span>
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-500">
          Secured with private inbox OTP delivery &amp; HttpOnly session cookies
        </p>
      </div>
    </div>
  );
}
