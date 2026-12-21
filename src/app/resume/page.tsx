import { Metadata } from 'next';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { ResumePageClient } from './ResumePageClient';
export const metadata: Metadata = {
  title: 'ATS Resume Builder — HireHunt',
  description: 'Build an ATS-friendly resume with live preview, keyword check against real jobs, and AI bullet improvement that never invents experience.',
};
export const dynamic = 'force-dynamic';
export default async function ResumePage() {
  const jobs = await getJobsFromDbOrMock().catch(() => []);
  const catalogJobs = jobs.filter(j => !j.isFulfilled).slice(0, 200).map(j => ({
    id: j.id, title: j.title, company: j.company, skills: j.techStack ?? [], description: (j.description ?? '').slice(0, 3000),
  }));
  return <ResumePageClient catalogJobs={catalogJobs} />;
}
