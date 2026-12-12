import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import { NextRequest, NextResponse } from "next/server";
import {
  deleteOtpRecord,
  getOtpRecord,
  setOtpRecord,
  type AuthChannel,
} from "@/backend/stores/otpStore";

export const SESSION_COOKIE_NAME = "aquawise_session";
const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_SENDS_PER_WINDOW = 6;
const MAX_VERIFY_ATTEMPTS = 5;
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AuthUserSession {
  userId: string;
  channel: AuthChannel;
  identifier: string;
  maskedIdentifier: string;
  issuedAt: number;
  exp: number;
}

declare global {
  var __aquawiseDevSessionSecret: string | undefined;
}

function getSessionSecret(): string {
  const configured = process.env.AUTH_SESSION_SECRET?.trim();
  if (configured && configured !== "replace_with_a_long_random_secret") {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SESSION_SECRET is required in production environment."
    );
  }
  if (!globalThis.__aquawiseDevSessionSecret) {
    globalThis.__aquawiseDevSessionSecret = crypto
      .randomBytes(32)
      .toString("hex");
  }
  return globalThis.__aquawiseDevSessionSecret;
}

function hashOtp(otp: string, key: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(`${key}:${otp}`)
    .digest("hex");
}

function generateNumericOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

function isConfiguredValue(val: string | undefined, placeholders: string[]): string | null {
  const trimmed = val?.trim();
  if (!trimmed) return null;
  if (placeholders.includes(trimmed)) return null;
  return trimmed;
}

function readEnvLocalOverrides(): Record<string, string> {
  const map: Record<string, string> = {};
  if (process.env.NODE_ENV === "production") return map;
  for (const filename of [".env", ".env.local"]) {
    try {
      const envPath = path.join(
        /*turbopackIgnore: true*/ process.cwd(),
        filename
      );
      if (!fs.existsSync(envPath)) continue;
      const raw = fs.readFileSync(envPath, "utf8");
      for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eqIdx = trimmed.indexOf("=");
        if (eqIdx <= 0) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        let value = trimmed.slice(eqIdx + 1).trim();
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }
        map[key] = value;
      }
    } catch {
      // Ignore file-read errors and rely on process.env
    }
  }
  return map;
}

function getEnvSetting(
  key: string,
  placeholders: string[] = [],
  liveOverrides?: Record<string, string>
): string | null {
  const fromLive = liveOverrides
    ? isConfiguredValue(liveOverrides[key], placeholders)
    : null;
  if (fromLive) return fromLive;
  return isConfiguredValue(process.env[key], placeholders);
}

export function normalizeAndValidateIdentifier(
  channel: AuthChannel,
  rawIdentifier: string
): { ok: true; normalized: string } | { ok: false; error: string } {
  void channel;
  const email = rawIdentifier.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(email)) {
    return {
      ok: false,
      error: "Please enter a valid Gmail or email address (e.g. name@gmail.com).",
    };
  }
  return { ok: true, normalized: email };
}

export function maskIdentifier(
  channel: AuthChannel,
  normalized: string
): string {
  void channel;
  const [local, domain] = normalized.split("@");
  if (!domain) return normalized;
  if (local.length <= 2) {
    return `${local[0] ?? "*"}***@${domain}`;
  }
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

function buildOtpEmailContent(otp: string): {
  subject: string;
  text: string;
  html: string;
} {
  const subject = "Your AquaWise Verification Code";
  const text = [
    `Your AquaWise verification code is: ${otp}`,
    "",
    "This code expires in 5 minutes.",
    "If you did not request this code, please ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background-color: #f4f8f9; border-radius: 16px; border: 1px solid #d5e6eb;">
      <div style="background: linear-gradient(135deg, #0b3c49, #0077b6); padding: 18px 20px; border-radius: 12px; color: #ffffff;">
        <h1 style="margin: 0; font-size: 18px; font-weight: 700;">AquaWise Security</h1>
        <p style="margin: 4px 0 0; font-size: 12px; color: #cffafe;">One-Time Verification Code</p>
      </div>
      <div style="background-color: #ffffff; padding: 22px 20px; border-radius: 12px; margin-top: 16px; border: 1px solid #e2e8f0;">
        <p style="margin: 0 0 12px; font-size: 14px; color: #1e293b;">
          Use the 6-digit verification code below to sign in to your AquaWise account:
        </p>
        <div style="text-align: center; margin: 18px 0; padding: 14px; background-color: #ecfeff; border: 1px dashed #00b4d8; border-radius: 10px;">
          <span style="font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #0b3c49; font-family: monospace;">${otp}</span>
        </div>
        <p style="margin: 0 0 8px; font-size: 13px; color: #334155;">
          This code will expire in <strong>5 minutes</strong>.
        </p>
        <p style="margin: 0; font-size: 12px; color: #64748b;">
          If you did not request this verification code, you can safely ignore this email.
        </p>
      </div>
    </div>
  `.trim();

  return { subject, text, html };
}

async function dispatchEmailOtp(
  recipientEmail: string,
  otp: string
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const liveEnv = readEnvLocalOverrides();
  const fromName =
    getEnvSetting("OTP_FROM_NAME", [], liveEnv) || "AquaWise Security";
  const fromEmail =
    getEnvSetting("BREVO_SENDER_EMAIL", [], liveEnv) ||
    getEnvSetting("OTP_FROM_EMAIL", [], liveEnv);
  const { subject, text, html } = buildOtpEmailContent(otp);

  // 1. Brevo Transactional Email REST API (works with single-sender Gmail verification)
  const brevoKey = getEnvSetting(
    "BREVO_API_KEY",
    ["xkeysib-your_brevo_api_key_here"],
    liveEnv
  );
  if (brevoKey) {
    if (brevoKey.startsWith("xsmtpsib-")) {
      return {
        ok: false,
        status: 502,
        error:
          "You pasted a Brevo SMTP key (xsmtpsib-...) into BREVO_API_KEY. Put it in SMTP_PASS with your Brevo SMTP login in SMTP_USER, or generate an API key (xkeysib-...) with Transactional Email permission.",
      };
    }

    const brevoSender =
      fromEmail ||
      getEnvSetting("SMTP_USER", ["your_sender_gmail@gmail.com"], liveEnv);
    if (!brevoSender) {
      return {
        ok: false,
        status: 503,
        error:
          "Brevo sender email is missing. Set OTP_FROM_EMAIL to your Brevo-verified Gmail in .env.",
      };
    }

    try {
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          "api-key": brevoKey,
        },
        body: JSON.stringify({
          sender: { name: fromName, email: brevoSender },
          to: [{ email: recipientEmail }],
          subject,
          htmlContent: html,
          textContent: text,
        }),
      });

      if (res.ok) {
        return { ok: true };
      }

      const errPayload = (await res.json().catch(() => null)) as {
        code?: string;
        message?: string;
      } | null;
      console.error("[AquaWise Auth] Brevo API returned non-OK status:", {
        status: res.status,
        code: errPayload?.code,
        message: errPayload?.message,
      });

      const isPermissionDenied =
        res.status === 403 || errPayload?.code === "permission_denied";

      return {
        ok: false,
        status: 502,
        error:
          res.status === 401
            ? "Brevo API key was rejected (401). Check BREVO_API_KEY in .env."
            : isPermissionDenied
            ? "Brevo API key lacks Transactional Email permission (403). Enable Transactional Emails in Brevo and create a key with 'transactional.email' access—or use Brevo SMTP (SMTP_USER + SMTP_PASS) instead."
            : "Unable to send verification email via Brevo. Ensure OTP_FROM_EMAIL is a verified sender in Brevo.",
      };
    } catch (err) {
      console.error("[AquaWise Auth] Brevo request failed:", {
        message: err instanceof Error ? err.message : String(err),
      });
      return {
        ok: false,
        status: 502,
        error: "Brevo email service is temporarily unreachable.",
      };
    }
  }

  // 2. SMTP via Nodemailer (supports Brevo SMTP relay & Gmail SMTP)
  const smtpUser = getEnvSetting(
    "SMTP_USER",
    ["your_sender_gmail@gmail.com"],
    liveEnv
  );
  const rawSmtpPass = getEnvSetting(
    "SMTP_PASS",
    ["your_16_char_google_app_password"],
    liveEnv
  );
  const smtpPass = rawSmtpPass ? rawSmtpPass.replace(/\s+/g, "") : null;

  if (smtpUser && smtpPass) {
    const smtpHost =
      getEnvSetting("SMTP_HOST", [], liveEnv) || "smtp.gmail.com";
    const smtpPort = Number(
      getEnvSetting("SMTP_PORT", [], liveEnv) || "465"
    );
    const smtpSender =
      fromEmail || getEnvSetting("SMTP_FROM", [], liveEnv) || smtpUser;

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number.isFinite(smtpPort) ? smtpPort : 465,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      await transporter.sendMail({
        from: `"${fromName.replace(/"/g, "")}" <${smtpSender}>`,
        to: recipientEmail,
        subject,
        text,
        html,
      });

      return { ok: true };
    } catch (err) {
      const smtpErr = err as {
        code?: string;
        responseCode?: number;
        command?: string;
        message?: string;
      };
      console.error("[AquaWise Auth] SMTP delivery failed:", {
        host: smtpHost,
        port: Number.isFinite(smtpPort) ? smtpPort : 465,
        code: smtpErr?.code,
        responseCode: smtpErr?.responseCode,
        command: smtpErr?.command,
        message: smtpErr?.message,
      });

      const isAuthFailure =
        smtpErr?.code === "EAUTH" || smtpErr?.responseCode === 535;
      const isNetworkOrTls =
        smtpErr?.code === "ECONNREFUSED" ||
        smtpErr?.code === "ETIMEDOUT" ||
        smtpErr?.code === "ESOCKET";

      return {
        ok: false,
        status: 502,
        error: isAuthFailure
          ? "SMTP authentication failed. Check SMTP_USER and SMTP_PASS in .env."
          : isNetworkOrTls
          ? "Could not connect to SMTP server. Verify SMTP_HOST and SMTP_PORT (465 or 587) in .env."
          : "Failed to deliver verification email via SMTP. Check server logs and try again.",
      };
    }
  }

  // 3. Optional: Resend API if RESEND_API_KEY is configured
  const resendKey = getEnvSetting("RESEND_API_KEY", [], liveEnv);
  if (resendKey) {
    const fromAddr =
      getEnvSetting("SMTP_FROM", [], liveEnv) ||
      `${fromName} <onboarding@resend.dev>`;
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [recipientEmail],
          subject,
          text,
          html,
        }),
      });
      if (res.ok) {
        return { ok: true };
      }
      console.error("[AquaWise Auth] Resend API returned non-OK status:", {
        status: res.status,
      });
      return {
        ok: false,
        status: 502,
        error: "Unable to send verification email via Resend right now. Please try again.",
      };
    } catch (err) {
      console.error("[AquaWise Auth] Resend request failed:", {
        message: err instanceof Error ? err.message : String(err),
      });
      return {
        ok: false,
        status: 502,
        error: "Email delivery service is temporarily unreachable.",
      };
    }
  }

  return {
    ok: false,
    status: 503,
    error:
      "Email OTP service is not configured on the server. Set BREVO_API_KEY (+ OTP_FROM_EMAIL), SMTP_USER/SMTP_PASS, or RESEND_API_KEY in .env.",
  };
}

function signSession(session: AuthUserSession): string {
  const payloadB64 = Buffer.from(JSON.stringify(session), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string): AuthUserSession | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(payloadB64)
      .digest("base64url");
    const a = Buffer.from(providedSig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as AuthUserSession;
    if (!parsed?.userId || !parsed?.exp || Date.now() > parsed.exp * 1000) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function handleSendOtpPost(req: NextRequest): Promise<NextResponse> {
  let body: { channel?: string; identifier?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  if (body.channel && body.channel !== "email") {
    return NextResponse.json(
      {
        error: "INVALID_CHANNEL",
        message: "Phone login is disabled. Please sign in with your Gmail or email address.",
      },
      { status: 400 }
    );
  }
  const channel: AuthChannel = "email";

  const validation = normalizeAndValidateIdentifier(
    channel,
    body.identifier ?? ""
  );
  if (!validation.ok) {
    return NextResponse.json(
      { error: "INVALID_IDENTIFIER", message: validation.error },
      { status: 400 }
    );
  }

  const normalized = validation.normalized;
  const key = `${channel}:${normalized}`;
  const now = Date.now();
  const existing = getOtpRecord(key);

  if (existing) {
    const elapsedSinceLast = now - existing.lastSentAt;
    if (elapsedSinceLast < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - elapsedSinceLast) / 1000);
      return NextResponse.json(
        {
          error: "RESEND_COOLDOWN",
          message: `Please wait ${waitSec}s before requesting another OTP.`,
          retryAfterSeconds: waitSec,
        },
        { status: 429 }
      );
    }

    const withinWindow = now - existing.windowStart < RATE_WINDOW_MS;
    if (withinWindow && existing.sendCount >= MAX_SENDS_PER_WINDOW) {
      return NextResponse.json(
        {
          error: "RATE_LIMITED",
          message:
            "Too many OTP requests for this contact. Please try again in 15 minutes.",
        },
        { status: 429 }
      );
    }
  }

  const otp = generateNumericOtp();
  const masked = maskIdentifier(channel, normalized);

  const delivery = await dispatchEmailOtp(normalized, otp);

  if (!delivery.ok) {
    return NextResponse.json(
      {
        error:
          delivery.status === 503
            ? "OTP_SERVICE_NOT_CONFIGURED"
            : "DELIVERY_FAILED",
        message: delivery.error,
      },
      { status: delivery.status }
    );
  }

  const withinWindow = existing && now - existing.windowStart < RATE_WINDOW_MS;
  setOtpRecord({
    key,
    channel,
    normalizedIdentifier: normalized,
    otpHash: hashOtp(otp, key),
    expiresAt: now + OTP_TTL_MS,
    attempts: 0,
    maxAttempts: MAX_VERIFY_ATTEMPTS,
    lastSentAt: now,
    sendCount: withinWindow ? existing.sendCount + 1 : 1,
    windowStart: withinWindow ? existing.windowStart : now,
  });

  // Never include the plain OTP, secrets, or unmasked identifier in the API response
  return NextResponse.json({
    success: true,
    ok: true,
    channel,
    maskedTarget: masked,
    maskedIdentifier: masked,
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    resendCooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
  });
}

export async function handleVerifyOtpPost(
  req: NextRequest
): Promise<NextResponse> {
  let body: { channel?: string; identifier?: string; otp?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  if (body.channel && body.channel !== "email") {
    return NextResponse.json(
      { error: "INVALID_CHANNEL", message: "Invalid sign-in channel." },
      { status: 400 }
    );
  }
  const channel: AuthChannel = "email";

  const validation = normalizeAndValidateIdentifier(
    channel,
    body.identifier ?? ""
  );
  if (!validation.ok) {
    return NextResponse.json(
      { error: "INVALID_IDENTIFIER", message: validation.error },
      { status: 400 }
    );
  }

  const otp = (body.otp ?? "").trim();
  if (!/^\d{6}$/.test(otp)) {
    return NextResponse.json(
      {
        error: "INVALID_OTP_FORMAT",
        message: "Please enter the complete 6-digit numeric OTP.",
      },
      { status: 400 }
    );
  }

  const normalized = validation.normalized;
  const key = `${channel}:${normalized}`;
  const record = getOtpRecord(key);

  if (!record) {
    return NextResponse.json(
      {
        error: "OTP_EXPIRED_OR_MISSING",
        message: "Your OTP has expired or was not requested. Please send a new OTP.",
      },
      { status: 400 }
    );
  }

  if (record.attempts >= record.maxAttempts) {
    deleteOtpRecord(key);
    return NextResponse.json(
      {
        error: "TOO_MANY_ATTEMPTS",
        message: "Too many incorrect attempts. Please request a fresh OTP.",
      },
      { status: 429 }
    );
  }

  const candidateHash = hashOtp(otp, key);
  const a = Buffer.from(candidateHash, "hex");
  const b = Buffer.from(record.otpHash, "hex");
  const matches = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (!matches) {
    const nextAttempts = record.attempts + 1;
    const remaining = record.maxAttempts - nextAttempts;
    if (remaining <= 0) {
      deleteOtpRecord(key);
      return NextResponse.json(
        {
          error: "TOO_MANY_ATTEMPTS",
          message: "Maximum verification attempts reached. Please request a new OTP.",
        },
        { status: 429 }
      );
    }
    setOtpRecord({ ...record, attempts: nextAttempts });
    return NextResponse.json(
      {
        error: "OTP_MISMATCH",
        message: `Incorrect OTP. ${remaining} ${
          remaining === 1 ? "attempt" : "attempts"
        } remaining.`,
      },
      { status: 401 }
    );
  }

  // Clear used OTP immediately
  deleteOtpRecord(key);

  const nowSeconds = Math.floor(Date.now() / 1000);
  const session: AuthUserSession = {
    userId: crypto
      .createHash("sha256")
      .update(key)
      .digest("hex")
      .slice(0, 16),
    channel,
    identifier: normalized,
    maskedIdentifier: maskIdentifier(channel, normalized),
    issuedAt: nowSeconds,
    exp: nowSeconds + SESSION_TTL_SECONDS,
  };

  const token = signSession(session);
  const response = NextResponse.json({
    ok: true,
    user: session,
  });

  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS,
  });

  return response;
}

export function handleSessionGet(req: NextRequest): NextResponse {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ authenticated: false, user: null });
  }
  const session = verifySessionToken(token);
  if (!session) {
    const res = NextResponse.json({ authenticated: false, user: null });
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }
  return NextResponse.json({ authenticated: true, user: session });
}

export function handleLogoutPost(): NextResponse {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
