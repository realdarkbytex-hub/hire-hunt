import { describe, expect, it, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  FORGOT_PASSWORD_GENERIC_MESSAGE,
  PASSWORD_RESET_TTL_MS,
  buildResetUrl,
  emailDeliveryConfigured,
  generateResetToken,
  hashResetToken,
  isResetTokenUsable,
  resetTokenExpiry,
  sendPasswordResetEmail,
} from '@/lib/password-reset';
import { forgotPasswordSchema, resetPasswordSchema } from '@/lib/validations';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('password reset tokens', () => {
  it('generates unique high-entropy url-safe tokens, stores only sha256 hash', () => {
    const a = generateResetToken();
    const b = generateResetToken();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]{40,}$/);
    expect(hashResetToken(a)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashResetToken(a)).toBe(hashResetToken(a));
    expect(hashResetToken(a)).not.toContain(a);
  });

  it('expires in exactly 1 hour; used/expired/missing tokens unusable', () => {
    const now = new Date('2026-12-22T12:00:00Z');
    expect(PASSWORD_RESET_TTL_MS).toBe(3_600_000);
    expect(resetTokenExpiry(now).getTime() - now.getTime()).toBe(3_600_000);
    expect(isResetTokenUsable({ expiresAt: resetTokenExpiry(now), usedAt: null }, now)).toBe(true);
    expect(isResetTokenUsable({ expiresAt: resetTokenExpiry(now), usedAt: now }, now)).toBe(false);
    expect(isResetTokenUsable({ expiresAt: now, usedAt: null }, now)).toBe(false);
    expect(isResetTokenUsable(null, now)).toBe(false);
    expect(isResetTokenUsable(undefined, now)).toBe(false);
  });

  it('generic message never claims an email was sent', () => {
    expect(FORGOT_PASSWORD_GENERIC_MESSAGE).toContain('If an account');
    expect(FORGOT_PASSWORD_GENERIC_MESSAGE).toContain('email delivery is configured');
    expect(FORGOT_PASSWORD_GENERIC_MESSAGE.toLowerCase()).not.toContain('sent you');
    expect(FORGOT_PASSWORD_GENERIC_MESSAGE.toLowerCase()).not.toContain('we sent');
  });

  it('reset URL prefers configured APP_URL over request origin', () => {
    vi.stubEnv('APP_URL', 'https://hirehunt.example');
    expect(buildResetUrl('https://evil.example/api/auth/forgot-password', 'tok en'))
      .toBe('https://hirehunt.example/reset-password?token=tok%20en');
    vi.stubEnv('APP_URL', '');
    vi.stubEnv('AUTH_URL', '');
    vi.stubEnv('NEXTAUTH_URL', '');
    expect(buildResetUrl('http://localhost:3000/api/auth/forgot-password', 'abc'))
      .toBe('http://localhost:3000/reset-password?token=abc');
  });

  it('no provider in production: honest no-op, nothing logged with the link', async () => {
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('EMAIL_FROM', '');
    vi.stubEnv('NODE_ENV', 'production');
    const log = vi.spyOn(console, 'info').mockImplementation(() => {});
    expect(emailDeliveryConfigured()).toBe(false);
    await expect(sendPasswordResetEmail('a@example.com', 'https://x/reset-password?token=secret'))
      .resolves.toEqual({ delivered: false, provider: 'none' });
    expect(log).not.toHaveBeenCalled();
  });

  it('no provider in development: dev-log only, delivered=false', async () => {
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('EMAIL_FROM', '');
    vi.stubEnv('NODE_ENV', 'development');
    vi.spyOn(console, 'info').mockImplementation(() => {});
    await expect(sendPasswordResetEmail('a@example.com', 'http://localhost:3000/reset-password?token=t'))
      .resolves.toEqual({ delivered: false, provider: 'dev-log' });
  });

  it('configured provider: posts to Resend, reports delivered only on ok', async () => {
    vi.stubEnv('RESEND_API_KEY', 'test-key');
    vi.stubEnv('EMAIL_FROM', 'HireHunt <no-reply@example.com>');
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(sendPasswordResetEmail('a@example.com', 'https://x/reset-password?token=t'))
      .resolves.toEqual({ delivered: true, provider: 'resend' });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.resend.com/emails',
      expect.objectContaining({ method: 'POST' }),
    );
    vi.stubGlobal('fetch', vi.fn(async () => new Response('no', { status: 500 })));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(sendPasswordResetEmail('a@example.com', 'https://x/reset-password?token=t'))
      .resolves.toEqual({ delivered: false, provider: 'resend' });
  });

  it('schemas normalise email and enforce password/token rules', () => {
    expect(forgotPasswordSchema.parse({ email: '  A@Example.COM ' }).email).toBe('a@example.com');
    expect(forgotPasswordSchema.safeParse({ email: 'nope' }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ token: 'x'.repeat(43), password: 'longenough' }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ token: 'short', password: 'longenough' }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ token: 'x'.repeat(43), password: 'short' }).success).toBe(false);
  });

  it('routes are rate-limited, hashed, single-use and anti-enumeration in source', () => {
    const forgot = readFileSync('src/app/api/auth/forgot-password/route.ts', 'utf8');
    expect(forgot).toContain('rateLimit');
    expect(forgot).toContain('hashResetToken(token)');
    expect(forgot).not.toContain('tokenHash: token');
    expect(forgot).toContain('FORGOT_PASSWORD_GENERIC_MESSAGE');
    expect(forgot).not.toMatch(/email sent/i);
    const reset = readFileSync('src/app/api/auth/reset-password/route.ts', 'utf8');
    expect(reset).toContain('rateLimit');
    expect(reset).toContain('usedAt: null');
    expect(reset).toContain('bcrypt.hash(password, 12)');
    const schema = readFileSync('prisma/schema.prisma', 'utf8');
    expect(schema).toContain('model PasswordResetToken');
    expect(schema).toContain('tokenHash String    @unique');
    expect(readFileSync('src/app/sign-in/SignInClient.tsx', 'utf8')).toContain('/forgot-password');
  });
});
