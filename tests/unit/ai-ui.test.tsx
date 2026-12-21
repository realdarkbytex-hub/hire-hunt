import { describe, it, expect, beforeEach, vi } from 'vitest';
import React from 'react';

vi.mock('motion/react', () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: { div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div> },
  useReducedMotion: () => true,
}));
import { render, screen } from '@testing-library/react';
import { AiPanel } from '@/components/jobs/AiPanel';
import { AiJobAssistant } from '@/components/jobs/AiJobAssistant';
import type { Job } from '@/types/job';

const job: Job = {
  id: 'j1', slug: 'sales-exec', title: 'Sales Executive', company: 'Acme',
  companyType: 'startup', location: 'Remote, India', workMode: 'remote',
  experienceLevel: 'fresher', specialization: [], techStack: ['Communication', 'CRM'],
  postedAt: new Date().toISOString(), freshnessTag: '24h', ghostRiskScore: 0,
  ghostRiskLevel: 'verified', sourceBoard: 'adzuna', applyUrl: 'https://example.com/apply',
  description: 'Communication and CRM role', requirements: [], highlights: [],
  salaryRange: { min: 300000, max: 450000, currency: 'INR' }, category: 'Sales',
};

describe('AI UI redesign', () => {
  beforeEach(() => {
    localStorage.setItem('hirehunt_user_skills', JSON.stringify(['Communication']));
  });

  it('renders fit card, assistant and roadmap without purple theme', async () => {
    const { container } = render(<AiPanel jobs={[job]} />);
    expect(screen.getByText('Your AI Fit Score')).toBeTruthy();
    expect(screen.getByText('HireHunt AI')).toBeTruthy();
    expect(screen.getByText('Skill-Gap Roadmap')).toBeTruthy();
    expect(await screen.findByText('Missing skills')).toBeTruthy();
    expect(container.innerHTML).not.toMatch(/#5A3B8C|#161129|#8B7CC7/i);
  });

  it('assistant reply shows compact job card with Apply and source badge', () => {
    render(<AiJobAssistant turns={[
      { id: 'u', role: 'user', content: 'remote sales jobs' },
      { id: 'a', role: 'assistant', content: 'Here is a match', source: 'ai', jobs: [job], reasons: { j1: 'Matches Communication' } },
    ]} onTurnsChange={() => {}} />);
    expect(screen.getAllByText('AI · NVIDIA').length).toBeGreaterThan(0);
    expect(screen.getByText('Sales Executive')).toBeTruthy();
    expect(screen.getByText('Matches Communication')).toBeTruthy();
    const apply = screen.getByText('Apply').closest('a');
    expect(apply?.getAttribute('href')).toBe('https://example.com/apply');
  });
});
