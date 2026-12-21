import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { SignInClient } from './SignInClient';

export const dynamic = 'force-dynamic';

export default async function SignInRoutePage() {
  const session = await auth();
  if (session?.user) {
    redirect('/tracker');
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
