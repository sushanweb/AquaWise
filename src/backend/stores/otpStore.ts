/**
 * In-memory HMR-safe OTP challenge store for local/single-instance AquaWise servers.
 * Stores only HMAC-hashed OTPs alongside expiry and rate-limit metadata.
 */

export type AuthChannel = "email";

export interface OtpChallengeRecord {
  key: string;
  channel: AuthChannel;
  normalizedIdentifier: string;
  otpHash: string;
  expiresAt: number;
  attempts: number;
  maxAttempts: number;
  lastSentAt: number;
  sendCount: number;
  windowStart: number;
}

declare global {
  var __aquawiseOtpStore: Map<string, OtpChallengeRecord> | undefined;
}

function getStore(): Map<string, OtpChallengeRecord> {
  if (!globalThis.__aquawiseOtpStore) {
    globalThis.__aquawiseOtpStore = new Map<string, OtpChallengeRecord>();
  }
  return globalThis.__aquawiseOtpStore;
}

export function getOtpRecord(key: string): OtpChallengeRecord | undefined {
  const store = getStore();
  const record = store.get(key);
  if (!record) return undefined;
  if (Date.now() > record.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return record;
}

export function setOtpRecord(record: OtpChallengeRecord): void {
  const store = getStore();
  // Prune expired entries opportunistically
  const now = Date.now();
  for (const [k, v] of store.entries()) {
    if (now > v.expiresAt) {
      store.delete(k);
    }
  }
  store.set(record.key, record);
}

export function deleteOtpRecord(key: string): void {
  getStore().delete(key);
}
