import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { forgotPasswordSchema } from '@/lib/validations';
import { clientIp, rateLimit } from '@/lib/security';
import {
  FORGOT_PASSWORD_GENERIC_MESSAGE,
  buildResetUrl,
  generateResetToken,
  hashResetToken,
  resetTokenExpiry,
  sendPasswordResetEmail,
} from '@/lib/password-reset';

/**
 * Request a password reset. Anti-enumeration: every well-formed request gets
 * the same generic 200 response — unknown email, OAuth-only account (no
 * password), and unconfigured email delivery are indistinguishable, and the
 * response never claims an email was sent. Rate limits are applied before
 * the account lookup, keyed on IP and on the submitted email either way.
 */
export async function POST(request: Request) {
  const generic = NextResponse.json({ message: FORGOT_PASSWORD_GENERIC_MESSAGE });
  if (!rateLimit(`forgot-password:ip:${clientIp(request.headers)}`, 5, 15 * 60_000)) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait and try again.' },
      { status: 429 },
    );
  }
  try {
    const body = await request.json().catch(() => null);
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Please enter a valid email address' },
        { status: 400 },
      );
    }
    const { email } = parsed.data;
    if (!rateLimit(`forgot-password:email:${email}`, 3, 15 * 60_000)) {
      return NextResponse.json(
        { error: 'Too many attempts. Please wait and try again.' },
        { status: 429 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, passwordHash: true },
    });
    // Only credential accounts can reset; OAuth-only users get the same
    // generic response (which points them at Google/GitHub sign-in).
    if (user?.passwordHash) {
      const token = generateResetToken();
      await prisma.$transaction([
        // A fresh request invalidates earlier unused links for this user.
        prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } }),
        prisma.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash: hashResetToken(token),
            expiresAt: resetTokenExpiry(),
          },
        }),
      ]);
      // Delivery outcome is deliberately not reflected in the response.
      await sendPasswordResetEmail(user.email, buildResetUrl(request.url, token));
    }
    return generic;
  } catch (error) {
    console.error('Forgot password error:', error);
    // Still generic: a 500 here would distinguish existing accounts.
    return generic;
  }
}
