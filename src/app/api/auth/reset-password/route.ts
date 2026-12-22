import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { resetPasswordSchema } from '@/lib/validations';
import { clientIp, rateLimit } from '@/lib/security';
import { hashResetToken, isResetTokenUsable } from '@/lib/password-reset';

const INVALID = 'This reset link is invalid or has expired. Request a new one.';

/**
 * Consume a reset token and set a new password. Single-use is enforced by an
 * atomic conditional update (usedAt IS NULL AND not expired): two concurrent
 * submissions of the same link cannot both succeed.
 */
export async function POST(request: Request) {
  if (!rateLimit(`reset-password:${clientIp(request.headers)}`, 10, 15 * 60_000)) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait and try again.' },
      { status: 429 },
    );
  }
  try {
    const body = await request.json().catch(() => null);
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json(
        { error: issue?.path[0] === 'password' ? issue.message : INVALID },
        { status: 400 },
      );
    }
    const { token, password } = parsed.data;
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashResetToken(token) },
      select: { id: true, userId: true, expiresAt: true, usedAt: true },
    });
    if (!isResetTokenUsable(record)) {
      return NextResponse.json({ error: INVALID }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const now = new Date();
    const claimed = await prisma.$transaction(async (tx) => {
      const claim = await tx.passwordResetToken.updateMany({
        where: { id: record!.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (claim.count === 0) return false;
      await tx.user.update({ where: { id: record!.userId }, data: { passwordHash } });
      // Invalidate any other outstanding links and DB sessions for the user.
      // (Auth.js sessions here are JWTs, which cannot be revoked server-side;
      // they expire on their own — see auth.config.ts.)
      await tx.passwordResetToken.deleteMany({
        where: { userId: record!.userId, usedAt: null },
      });
      await tx.session.deleteMany({ where: { userId: record!.userId } });
      return true;
    });
    if (!claimed) {
      return NextResponse.json({ error: INVALID }, { status: 400 });
    }
    return NextResponse.json({
      message: 'Password updated. Sign in with your new password.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json(
      { error: 'Unable to reset your password right now. Please try again.' },
      { status: 500 },
    );
  }
}
