import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockAuth = vi.fn();
const mockFindMany = vi.fn();
const mockFindFirst = vi.fn();
const mockCreate = vi.fn();
const mockDeleteMany = vi.fn();

vi.mock('@/auth', () => ({ auth: () => mockAuth() }));
vi.mock('@/lib/db', () => ({
  prisma: {
    savedSearch: {
      findMany: (...args: unknown[]) => mockFindMany(...args),
      findFirst: (...args: unknown[]) => mockFindFirst(...args),
      create: (...args: unknown[]) => mockCreate(...args),
      deleteMany: (...args: unknown[]) => mockDeleteMany(...args),
    },
  },
}));

import { DELETE, POST } from '@/app/api/saved-searches/route';

function request(method: string, body: unknown) {
  return new Request('http://localhost/api/saved-searches', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('/api/saved-searches alerts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: 'user-1' } });
  });

  it('POST dedupes on city + level, not just category', async () => {
    mockFindFirst.mockResolvedValue(null);
    mockCreate.mockImplementation(({ data }: { data: object }) => ({ id: 'srv1', ...data }));
    const res = await POST(request('POST', { category: 'Sales', location: 'Pune', level: 'fresher' }));
    expect(res.status).toBe(201);
    expect(mockFindFirst).toHaveBeenCalledWith({
      where: expect.objectContaining({ location: 'Pune', level: 'fresher', category: 'Sales' }),
    });
    expect(mockCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ location: 'Pune', level: 'fresher' }),
    });
  });

  it('POST returns the existing row as duplicate instead of creating another', async () => {
    mockFindFirst.mockResolvedValue({ id: 'srv1', category: 'Sales', location: 'Pune', level: 'fresher' });
    const res = await POST(request('POST', { category: 'Sales', location: 'Pune', level: 'fresher' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ duplicate: true });
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('POST rejects an unknown level', async () => {
    const res = await POST(request('POST', { category: 'Sales', level: 'senior' }));
    expect(res.status).toBe(400);
  });

  it('DELETE removes only the owner row', async () => {
    mockDeleteMany.mockResolvedValue({ count: 1 });
    const res = await DELETE(request('DELETE', { id: 'srv1' }));
    expect(res.status).toBe(200);
    expect(mockDeleteMany).toHaveBeenCalledWith({ where: { id: 'srv1', userId: 'user-1' } });
  });

  it('DELETE 404s for a row that is not the user’s, 401 when signed out', async () => {
    mockDeleteMany.mockResolvedValue({ count: 0 });
    expect((await DELETE(request('DELETE', { id: 'other' }))).status).toBe(404);
    mockAuth.mockResolvedValue(null);
    expect((await DELETE(request('DELETE', { id: 'srv1' }))).status).toBe(401);
  });
});
