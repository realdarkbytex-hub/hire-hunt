import { describe, it, expect } from 'vitest';
import {
  signInSchema,
  registerSchema,
  createApplicationSchema,
  updateApplicationSchema,
  syncApplicationsSchema,
} from '@/lib/validations';

describe('Auth & Application Zod schemas', () => {
  it('validates and normalizes sign-in credentials', () => {
    const res = signInSchema.safeParse({
      email: '  Demo@HireHunt.Dev ',
      password: 'HireHuntDemo123!',
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.email).toBe('demo@hirehunt.dev');
    }
  });

  it('rejects short passwords during registration', () => {
    const res = registerSchema.safeParse({
      name: 'Aarav',
      email: 'aarav@example.com',
      password: 'short',
    });

    expect(res.success).toBe(false);
  });

  it('applies defaults on application creation', () => {
    const res = createApplicationSchema.safeParse({
      jobId: 'job-1',
      jobSlug: 'frontend-engineer-zerodha-0',
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.status).toBe('saved');
      expect(res.data.notes).toBe('');
    }
  });

  it('validates application updates and sync batch limits', () => {
    expect(updateApplicationSchema.safeParse({ status: 'interview', notes: 'Round 1' }).success).toBe(true);
    expect(updateApplicationSchema.safeParse({ status: 'invalid-status' }).success).toBe(false);

    const syncRes = syncApplicationsSchema.safeParse({
      applications: [
        { jobId: 'job-1', jobSlug: 'slug-1', status: 'applied', notes: 'Applied via portal' },
      ],
    });
    expect(syncRes.success).toBe(true);
  });
});
