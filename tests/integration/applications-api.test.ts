import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockAuth = vi.fn();
const mockFindMany = vi.fn();
const mockFindFirst = vi.fn();
const mockUpsert = vi.fn();

vi.mock('@/auth', () => ({
  auth: () => mockAuth(),
}));

vi.mock('@/lib/db', () => ({
  prisma: {
    application: {
      findMany: (...args: unknown[]) => mockFindMany(...args),
      upsert: (...args: unknown[]) => mockUpsert(...args),
    },
    job: {
      findFirst: (...args: unknown[]) => mockFindFirst(...args),
      findMany: (...args: unknown[]) => mockFindMany(...args),
    },
  },
}));

import { GET, POST } from '@/app/api/applications/route';

describe('/api/applications route handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 on GET when unauthenticated', async () => {
    mockAuth.mockResolvedValue(null);

    const response = await GET();
    expect(response.status).toBe(401);
  });

  it('returns serialized applications on GET when authenticated', async () => {
    mockAuth.mockResolvedValue({ user: { id: 'user-1', email: 'demo@hirehunt.dev' } });
    const now = new Date('2026-11-26T00:00:00.000Z');
    mockFindMany.mockResolvedValue([
      {
        id: 'app-1',
        jobId: 'job-1',
        jobSlug: 'frontend-zerodha-0',
        jobTitle: 'Frontend Engineer',
        company: 'Zerodha',
        status: 'applied',
        appliedAt: now,
        updatedAt: now,
        notes: 'Submitted portfolio',
        interviewDates: [],
        offerDetails: null,
      },
    ]);

    const response = await GET();
    const json = (await response.json()) as { applications: Array<{ id: string; status: string }> };

    expect(response.status).toBe(200);
    expect(json.applications).toHaveLength(1);
    expect(json.applications[0].status).toBe('applied');
  });

  it('returns 400 on POST with invalid payload', async () => {
    mockAuth.mockResolvedValue({ user: { id: 'user-1' } });

    const req = new Request('http://localhost/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId: '' }),
    });

    const response = await POST(req);
    expect(response.status).toBe(400);
  });

  it('upserts application on valid authenticated POST', async () => {
    mockAuth.mockResolvedValue({ user: { id: 'user-1' } });
    mockFindFirst.mockResolvedValue({ id: 'job-1', title: 'Frontend Engineer', company: 'Zerodha' });
    const now = new Date('2026-11-26T00:00:00.000Z');
    mockUpsert.mockResolvedValue({
      id: 'app-123',
      jobId: 'job-1',
      jobSlug: 'frontend-zerodha-0',
      jobTitle: 'Frontend Engineer',
      company: 'Zerodha',
      status: 'saved',
      appliedAt: now,
      updatedAt: now,
      notes: 'Interesting role',
      interviewDates: [],
      offerDetails: null,
    });

    const req = new Request('http://localhost/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobId: 'job-1',
        jobSlug: 'frontend-zerodha-0',
        status: 'saved',
        notes: 'Interesting role',
      }),
    });

    const response = await POST(req);
    const json = (await response.json()) as { application: { id: string } };
    expect(response.status).toBe(201);
    expect(json.application.id).toBe('app-123');
  });
});
