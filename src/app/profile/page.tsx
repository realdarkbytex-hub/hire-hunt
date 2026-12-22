import type { Metadata } from 'next';
import Link from 'next/link';
import { User, Briefcase, ArrowRight, ShieldCheck } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@/lib/db';
import { SignOutButton } from './SignOutButton';
import { redirect } from 'next/navigation';
import { signInUrl } from '@/lib/gate';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Your Profile',
  description: 'Manage your HireHunt account and synced job applications.',
  robots: { index: false, follow: false },
};

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect(signInUrl('/profile', 'profile'));
  }

  let applicationCount = 0;
  let headline: string | null = null;
  let dbUnavailable = false;

  try {
    const [count, profile] = await Promise.all([
      prisma.application.count({ where: { userId: session.user.id } }),
      prisma.userProfile.findUnique({ where: { userId: session.user.id } }),
    ]);
    applicationCount = count;
    headline = profile?.headline ?? null;
  } catch {
    dbUnavailable = true;
  }

  return (
    <div className="min-h-[calc(100vh-16rem)] bg-[var(--color-bg)]">
      <div className="container-hh py-10 max-w-3xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-[28px] font-bold text-[var(--color-ink)]">
              Your profile
            </h1>
            <p className="text-[14px] text-[var(--color-ink-secondary)] mt-1">
              Manage your account and synced job applications.
            </p>
          </div>
          <SignOutButton />
        </div>

        <section className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-[10px] bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
              <User className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-[18px] font-semibold text-[var(--color-ink)] truncate">
                {session.user.name || 'HireHunt Member'}
              </h2>
              <p className="text-[14px] text-[var(--color-ink-secondary)] truncate">
                {session.user.email}
              </p>
              {headline && (
                <p className="text-[14px] text-[var(--color-ink)] mt-2">{headline}</p>
              )}
            </div>
          </div>

          <div className="pt-5 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 text-[14px] text-[var(--color-ink-secondary)]">
              <Briefcase className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              {dbUnavailable ? (
                <span>Application database is currently unreachable.</span>
              ) : (
                <span>
                  <strong className="font-semibold text-[var(--color-ink)] tabular-nums">
                    {applicationCount}
                  </strong>{' '}
                  {applicationCount === 1 ? 'application tracked' : 'applications tracked'}
                </span>
              )}
            </div>
            <Link
              href="/tracker"
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[10px] bg-[var(--color-primary-action)] hover:bg-[var(--color-primary-action-hover)] text-[var(--color-on-primary-action)] text-[14px] font-semibold transition-colors"
            >
              <span>Open tracker</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <div className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-4 flex items-start gap-2.5 text-[13px] text-[var(--color-ink-secondary)]">
          <ShieldCheck className="h-4 w-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Your saved roles and tracker status stay private to your account. HireHunt never sells
            candidate data or charges fees for applying.
          </p>
        </div>
      </div>
    </div>
  );
}
