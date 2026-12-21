import { redirect } from 'next/navigation';
import Link from 'next/link';
import { auth } from '@/auth';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SignOutButton } from './SignOutButton';
import { User, Briefcase, ArrowRight } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/sign-in?callbackUrl=/profile');
  }

  const [applicationCount, profile] = await Promise.all([
    prisma.application.count({ where: { userId: session.user.id } }),
    prisma.userProfile.findUnique({ where: { userId: session.user.id } }),
  ]);

  return (
    <div className="container-hh py-12 max-w-3xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-heading-xl text-text-parchment">Your Workspace</h1>
          <p className="text-body-sm text-muted-sage mt-1">
            Authenticated account &amp; synced placement tracker
          </p>
        </div>
        <SignOutButton />
      </div>

      <Card variant="default" padding="lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-accent-moss" />
            {session.user.name || 'HireHunt Member'}
          </CardTitle>
          <CardDescription>{session.user.email}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {profile?.headline && (
            <p className="text-body-sm text-text-parchment/90">{profile.headline}</p>
          )}
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-accent-moss/20">
            <div className="flex items-center gap-2 text-body-sm text-muted-sage">
              <Briefcase className="h-4 w-4 text-accent-moss" />
              <span>
                <strong className="text-text-parchment font-mono">{applicationCount}</strong>{' '}
                tracked applications in PostgreSQL
              </span>
            </div>
            <Link href="/tracker" className="ml-auto">
              <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Open Tracker
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
