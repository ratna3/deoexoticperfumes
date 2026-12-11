import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireAdminSession: vi.fn(),
  getDb: vi.fn(),
  checkRateLimit: vi.fn(),
  revalidatePath: vi.fn(),
  headers: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock('next/headers', () => ({ headers: mocks.headers }));
vi.mock('@/src/lib/admin-auth', () => ({
  requireAdminSession: mocks.requireAdminSession,
  UnauthorizedAdminError: class UnauthorizedAdminError extends Error {},
}));
vi.mock('@/src/db', () => ({ getDb: mocks.getDb }));
vi.mock('@/src/lib/rate-limit', () => ({
  checkRateLimit: mocks.checkRateLimit,
}));

import { archiveProductAction } from '@/app/admin/actions';
import { UnauthorizedAdminError } from '@/src/lib/admin-auth';
import { bulkProductActionSchema } from '@/src/lib/validation/product';

const productId = 'c70e3207-fb53-4af4-9ed1-f2de9f2bac57';

describe('admin product actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdminSession.mockResolvedValue({ email: 'admin@example.com', name: 'Admin' });
    mocks.checkRateLimit.mockResolvedValue({ allowed: true });
    mocks.headers.mockResolvedValue(new Headers());
  });

  it('archives products without deleting their record or related data', async () => {
    const selectLimit = vi.fn().mockResolvedValue([
      { id: productId, slug: 'test-fragrance', title: 'Test Fragrance' },
    ]);
    const selectWhere = vi.fn(() => ({ limit: selectLimit }));
    const selectFrom = vi.fn(() => ({ where: selectWhere }));
    const updateWhere = vi.fn().mockResolvedValue([]);
    const updateSet = vi.fn(() => ({ where: updateWhere }));
    const insertValues = vi.fn().mockResolvedValue([]);
    const tx = {
      select: vi.fn(() => ({ from: selectFrom })),
      update: vi.fn(() => ({ set: updateSet })),
      insert: vi.fn(() => ({ values: insertValues })),
    };
    mocks.getDb.mockReturnValue({
      transaction: (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx),
    });

    const result = await archiveProductAction(productId);

    expect(result).toEqual({ ok: true, data: undefined });
    expect(updateSet).toHaveBeenCalledWith(expect.objectContaining({ status: 'archived' }));
    expect(insertValues).toHaveBeenCalledWith(expect.objectContaining({ action: 'archive' }));
    expect(tx).not.toHaveProperty('delete');
  });

  it('blocks non-admin archive requests before opening the database', async () => {
    mocks.requireAdminSession.mockRejectedValue(
      new UnauthorizedAdminError('Forbidden: admin access required')
    );

    const result = await archiveProductAction(productId);

    expect(result).toEqual({ ok: false, error: 'Forbidden: admin access required' });
    expect(mocks.getDb).not.toHaveBeenCalled();
  });

  it('does not accept permanent deletion through bulk product actions', () => {
    expect(
      bulkProductActionSchema.safeParse({
        ids: [productId],
        action: 'delete',
      }).success
    ).toBe(false);
  });
});
