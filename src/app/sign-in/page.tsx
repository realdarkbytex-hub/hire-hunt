import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { safeCallbackUrl } from '@/lib/auth-errors';
import { SignInClient } from './SignInClient';

export const dynamic = 'force-dynamic';

export default async function SignInRoutePage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const [{ callbackUrl }, session] = await Promise.all([searchParams, auth()]);
  if (session?.user) {
    redirect(safeCallbackUrl(callbackUrl));
  }

  const oauthEnabled = {
    google: Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
    github: Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET),
  };

  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--color-bg)]" />}>
      <SignInClient oauthEnabled={oauthEnabled} />
    </Suspense>
  );
}
