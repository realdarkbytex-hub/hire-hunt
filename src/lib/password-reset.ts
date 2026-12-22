import { createHash, randomBytes } from 'node:crypto';

/**
 * Password-reset tokens + email delivery abstraction.
 *
 * Security properties:
 * - Raw token is 32 random bytes (base64url); only its SHA-256 hash is stored,
 *   so a DB leak does not yield usable reset links.
 * - Tokens expire after 1 hour and are single-use (enforced atomically in the
 *   reset route via a conditional update on `usedAt IS NULL`).
 * - The request endpoint always returns the same generic message, whether or
 *   not the email exists / has a password / email delivery is configured, so
 *   it cannot be used to enumerate accounts. It therefore never claims an
 *   email was sent.
 */

export const PASSWORD_RESET_TTL_MS = 60 * 60_000; // 1 hour

export const FORGOT_PASSWORD_GENERIC_MESSAGE =
  'If an account with that email exists and email delivery is configured, a password reset link will be sent. ' +
  'If you signed up with Google or GitHub, sign in with that instead.';

export function generateResetToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashResetToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function resetTokenExpiry(now = new Date()): Date {
  return new Date(now.getTime() + PASSWORD_RESET_TTL_MS);
}

export function isResetTokenUsable(
  record: { expiresAt: Date; usedAt: Date | null } | null | undefined,
  now = new Date(),
): boolean {
  return Boolean(record && !record.usedAt && record.expiresAt.getTime() > now.getTime());
}

/** Base URL for reset links. Prefer explicit env so a spoofed Host header
 *  cannot poison links in outgoing email; fall back to the request origin. */
export function appBaseUrl(requestUrl: string): string {
  const configured = process.env.APP_URL || process.env.AUTH_URL || process.env.NEXTAUTH_URL;
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === 'https:' || url.hostname === 'localhost') return url.origin;
    } catch { /* fall through to request origin */ }
  }
  return new URL(requestUrl).origin;
}

export function buildResetUrl(requestUrl: string, token: string): string {
  return `${appBaseUrl(requestUrl)}/reset-password?token=${encodeURIComponent(token)}`;
}

export interface ResetEmailResult {
  /** True only when a real provider accepted the message. */
  delivered: boolean;
  provider: 'resend' | 'dev-log' | 'none';
}

export function emailDeliveryConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/**
 * Send the reset email if a provider is configured (Resend via its HTTP API,
 * no extra dependency). Without a provider this is a no-op in production —
 * callers must not tell the user an email was sent. In development the link
 * is logged so the flow can be tested locally; never log it in production.
 */
export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<ResetEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[password-reset] email not configured; dev reset link for ${to}: ${resetUrl}`);
      return { delivered: false, provider: 'dev-log' };
    }
    return { delivered: false, provider: 'none' };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        subject: 'Reset your HireHunt password',
        text:
          `We received a request to reset your HireHunt password.\n\n` +
          `Reset it here (link expires in 1 hour and can be used once):\n${resetUrl}\n\n` +
          `If you did not request this, ignore this email — your password will not change.`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`[password-reset] email provider returned ${res.status}`);
      return { delivered: false, provider: 'resend' };
    }
    return { delivered: true, provider: 'resend' };
  } catch (error) {
    console.error('[password-reset] email send failed:', error instanceof Error ? error.name : 'unknown');
    return { delivered: false, provider: 'resend' };
  }
}
