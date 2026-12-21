import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FooterView } from '@/components/layout/Footer';
import { JobDetailDrawer } from '@/components/jobs/JobDetailDrawer';
import type { Job } from '@/types/job';

vi.mock('next/navigation', () => ({
  usePathname: () => '/tracker',
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('next-auth/react', () => ({
  useSession: () => ({ data: null, status: 'unauthenticated' }),
  signOut: vi.fn(),
}));

describe('React key uniqueness & Footer link integrity', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('renders Footer with zero duplicate key errors and no # placeholder links', () => {
    const { container } = render(<FooterView realJobs={751} lastUpdated={new Date().toISOString()} />);

    const duplicateKeyErrors = consoleErrorSpy.mock.calls.filter((args: unknown[]) =>
      String(args[0]).includes('same key')
    );
    expect(duplicateKeyErrors).toHaveLength(0);

    const links = Array.from(container.querySelectorAll('a'));
    expect(links.length).toBeGreaterThan(0);
    const hashLinks = links.filter((a) => a.getAttribute('href') === '#');
    expect(hashLinks).toHaveLength(0);
  });

  it('renders JobDetailDrawer with duplicate techStack entries without duplicate key errors', () => {
    const jobWithDuplicateTech: Job = {
      id: 'job-dup-test',
      slug: 'devops-engineer-test-0001',
      title: 'DevOps Engineer',
      company: 'TestCorp',
      companyType: 'product',
      location: 'Bengaluru',
      workMode: 'remote',
      experienceLevel: 'junior',
      specialization: ['devops-cloud', 'devops-cloud'],
      techStack: ['AWS', 'Docker', 'Kubernetes', 'Docker', 'Git'],
      postedAt: new Date().toISOString(),
      freshnessTag: '24h',
      ghostRiskScore: 10,
      ghostRiskLevel: 'verified',
      sourceBoard: 'Company Career Page',
      applyUrl: 'https://example.com/careers/devops',
      description: 'Cloud infrastructure engineering.',
      requirements: ['Docker', 'Kubernetes'],
      highlights: ['Remote flexibility'],
    };

    render(
      <JobDetailDrawer
        job={jobWithDuplicateTech}
        isOpen={true}
        onClose={() => {}}
      />
    );

    expect(screen.getByText('DevOps Engineer')).toBeInTheDocument();
    const duplicateKeyErrors = consoleErrorSpy.mock.calls.filter((args: unknown[]) =>
      String(args[0]).includes('same key')
    );
    expect(duplicateKeyErrors).toHaveLength(0);
  });
});
