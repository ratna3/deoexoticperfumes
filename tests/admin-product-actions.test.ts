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

import { archiveProductAction, saveProductAction } from '@/app/admin/actions';
import { UnauthorizedAdminError } from '@/src/lib/admin-auth';
import { bulkProductActionSchema, productUpsertSchema } from '@/src/lib/validation/product';

const productId = 'c70e3207-fb53-4af4-9ed1-f2de9f2bac57';

describe('admin product actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdminSession.mockResolvedValue({ email: 'admin@example.com', name: 'Admin' });
    mocks.checkRateLimit.mockResolvedValue({ allowed: true });
    mocks.headers.mockResolvedValue(new Headers());
  });

  it('defaults the optional composition pyramid to hidden for new products', () => {
    const result = productUpsertSchema.safeParse({
      title: 'Test Fragrance',
      slug: 'test-fragrance',
      basePrice: '1599.00',
      category: 'Attar',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.showCompositionPyramid).toBe(false);
    }
  });

  it('archives products without deleting their record or related data', async () => {
    const selectLimit = vi.fn().mockResolvedValue([
      { id: productId, slug: 'test-fragrance', title: 'Test Fragrance' },
    ]);
    const selectWhere = vi.fn(() => ({ limit: selectLimit }));
    const selectFrom = vi.fn(() => ({ where: selectWhere }));
    const updateWhere = vi.fn().mockResolvedValue([]);
    const updateSet = vi.fn(() => ({ where: updateWhere }));
    const insertedValues: Record<string, unknown>[] = [];
    const insert = vi.fn(() => ({
      values: vi.fn((values: Record<string, unknown>) => {
        insertedValues.push(values);
        return { values };
      }),
    }));
    const batch = vi.fn().mockResolvedValue([]);
    mocks.getDb.mockReturnValue({
      select: vi.fn(() => ({ from: selectFrom })),
      update: vi.fn(() => ({ set: updateSet })),
      insert,
      batch,
    });

    const result = await archiveProductAction(productId);

    expect(result).toEqual({ ok: true, data: undefined });
    expect(updateSet).toHaveBeenCalledWith(expect.objectContaining({ status: 'archived' }));
    expect(insertedValues).toContainEqual(expect.objectContaining({ action: 'archive' }));
    expect(batch).toHaveBeenCalledOnce();
    expect(batch.mock.calls[0][0]).toHaveLength(2);
  });

  it('creates a product with its variants and audit log in a supported Neon batch', async () => {
    const selectLimit = vi.fn().mockResolvedValue([]);
    const insertedValues: Record<string, unknown>[] = [];
    const insert = vi.fn(() => ({
      values: vi.fn((values: Record<string, unknown>) => {
        insertedValues.push(values);
        return { values };
      }),
    }));
    const batch = vi.fn().mockResolvedValue([]);
    mocks.getDb.mockReturnValue({
      select: vi.fn(() => ({
        from: vi.fn(() => ({
          where: vi.fn(() => ({ limit: selectLimit })),
        })),
      })),
      insert,
      batch,
    });

    const result = await saveProductAction({
      title: 'Test Fragrance',
      subtitle: '',
      slug: 'test-fragrance',
      descriptionHtml: '',
      applicationText: 'Apply to pulse points.',
      careText: 'Store away from direct light.',
      notesTop: 'Bergamot',
      notesHeart: 'Rose',
      notesBase: 'Sandalwood',
      distillation: 'Copper still',
      longevity: 'Long wear',
      sillage: 'Moderate',
      origin: 'Kannauj',
      purity: 'Alcohol-free oil',
      basePrice: '1599.00',
      currency: 'INR',
      status: 'draft',
      category: 'Attar',
      badge: null,
      featured: false,
      showCompositionPyramid: true,
      images: [],
      variants: [
        {
          name: 'Size',
          value: '12ml',
          sku: '',
          price: '999.00',
          compareAtPrice: null,
          stock: 25,
          position: 0,
        },
      ],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toMatchObject({ slug: 'test-fragrance' });
    expect(result.data.id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(batch).toHaveBeenCalledOnce();
    expect(batch.mock.calls[0][0]).toHaveLength(3);
    expect(insertedValues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: result.data.id,
          slug: 'test-fragrance',
          notesTop: 'Bergamot',
          notesHeart: 'Rose',
          notesBase: 'Sandalwood',
          showCompositionPyramid: true,
          applicationText: 'Apply to pulse points.',
          careText: 'Store away from direct light.',
        }),
        expect.arrayContaining([
          expect.objectContaining({ productId: result.data.id, value: '12ml' }),
        ]),
        expect.objectContaining({ action: 'create', entityId: result.data.id }),
      ])
    );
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
