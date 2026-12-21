import type { Metadata } from 'next';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { professionCounts } from '@/lib/jobs/enrich';
import { seoMetadata } from '@/lib/phase5';
import { PageShell } from '@/components/phase5/JobMiniList';
import { InterviewClient } from '@/components/phase5/InterviewClient';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = seoMetadata('Interview Prep', 'Common interview questions by profession for Indian freshers, with AI-generated practice sets and a progress checklist.', '/interview');

export default async function InterviewPage() {
  const jobs = (await getJobsFromDbOrMock()).filter((j) => !isJobFulfilled(j));
  const professions = professionCounts(jobs, Infinity).map((p) => p.label).filter((p) => p !== 'Other');
  return (
    <PageShell title="Interview prep" sub="Pick your profession, practise out loud, tick questions off. Generate a fresh set with AI anytime.">
      <InterviewClient professions={professions.length ? professions : ['Software', 'Sales', 'Healthcare']} />
    </PageShell>
  );
}
