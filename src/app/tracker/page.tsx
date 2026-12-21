import { Metadata } from 'next';
import { MOCK_JOBS } from '@/lib/jobs/mock-data';
import { TrackerPageClient } from './TrackerPageClient';

export const metadata: Metadata = {
  title: 'Placement Toolkit — Skill Matcher & Application Tracker',
  description: 'Match your skills to job descriptions, identify gaps, generate tailored resume bullets, and track your applications from saved to offer.',
  openGraph: {
    title: 'Placement Toolkit | Hire Hunt',
    description: 'Match your skills to job descriptions, identify gaps, generate tailored resume bullets, and track your applications.',
    type: 'website',
  },
};

export default function TrackerPage() {
  return (
    <TrackerPageClient allJobs={MOCK_JOBS} />
  );
}