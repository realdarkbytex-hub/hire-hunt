import { Metadata } from 'next';
import {
  fetchIndustryPulse,
  CAREER_ROADMAPS,
  PUBLIC_API_CATALOG,
  computeSkillDemand,
} from '@/lib/jobs/public-apis';
import { MOCK_JOBS } from '@/lib/jobs/mock-data';
import { IndustryPageClient } from './IndustryPageClient';

export const metadata: Metadata = {
  title: 'Job Industry & Career Growth',
  description:
    'Tech industry news, hiring trends, skill demand rankings, career progression roadmaps, and public job API integrations for Indian tech talent.',
  openGraph: {
    title: 'Hire Hunt — Job Industry & Career Growth',
    description:
      'Tech industry discussions, career growth roadmaps, and public job API feeds.',
    type: 'website',
  },
};

export default async function IndustryPage() {
  const [articles] = await Promise.all([fetchIndustryPulse()]);
  const skillDemand = computeSkillDemand(MOCK_JOBS);

  return (
    <IndustryPageClient
      initialArticles={articles}
      roadmaps={CAREER_ROADMAPS}
      apis={PUBLIC_API_CATALOG}
      skillDemand={skillDemand}
    />
  );
}
