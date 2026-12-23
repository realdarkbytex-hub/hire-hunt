import type { Metadata } from 'next';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { seoMetadata } from '@/lib/phase5';
import { PageShell } from '@/components/phase5/JobMiniList';
import { ChannelFollow } from '@/components/channels/ChannelFollow';
import { Tr } from '@/components/providers/AppPrefs';
import { ShareTodayClient } from './ShareTodayClient';

export const dynamic = 'force-dynamic';
// Tool page for generating the daily channel post — not a landing page.
export const metadata: Metadata = {
  ...seoMetadata('Share Today’s Jobs', 'Generate today’s WhatsApp/Telegram post from the freshest real HireHunt jobs.', '/share-today'),
  robots: { index: false, follow: false },
};

export default async function ShareTodayPage() {
  const jobs = (await getJobsFromDbOrMock().catch(() => []))
    .filter((j) => !j.isSample && !isJobFulfilled(j));
  const dateLabel = new Date().toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
  });
  return (
    <PageShell
      title={<Tr k="shareToday" />}
      sub="Ready-to-post WhatsApp/Telegram text from the freshest real jobs — copy in one click."
    >
      <ShareTodayClient jobs={jobs} dateLabel={dateLabel} />
      <div className="mt-6">
        <ChannelFollow />
      </div>
    </PageShell>
  );
}
