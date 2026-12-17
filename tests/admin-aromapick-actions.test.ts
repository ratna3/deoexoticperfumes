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

import {
  deleteAromaPickFragranceAction,
  saveAromaPickFragranceAction,
} from '@/app/admin/actions';
import { UnauthorizedAdminError } from '@/src/lib/admin-auth';
import { aromaPickFragranceSchema } from '@/src/lib/validation/aromapick';

function createFormData(values: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    formData.set(key, value);
  }
  return formData;
}

describe('admin AromaPick fragrance actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdminSession.mockResolvedValue({
      email: 'admin@example.com',
      name: 'Admin',
    });
    mocks.checkRateLimit.mockResolvedValue({ allowed: true });
    mocks.headers.mockResolvedValue(new Headers());
  });

  it('requires a fragrance name and notes but accepts an empty similar-to value', () => {
    expect(
      aromaPickFragranceSchema.safeParse({
        name: '  Amber No. 4  ',
        similarTo: '',
        notes: '  Warm amber, rose, and sandalwood.  ',
        noteTags: ['Amber', 'Rose'],
        audienceCategories: ['unisex'],
        price: '500',
      })
    ).toMatchObject({
      success: true,
      data: {
        name: 'Amber No. 4',
        similarTo: null,
        notes: 'Warm amber, rose, and sandalwood.',
        noteTags: ['amber', 'rose'],
        audienceCategories: ['unisex'],
        price: 500,
      },
    });

    expect(
      aromaPickFragranceSchema.safeParse({
        name: ' ',
        similarTo: '',
        notes: '',
        noteTags: [],
        audienceCategories: [],
        price: '0',
      }).success
    ).toBe(false);
  });

  it('saves the public fragrance fields and an audit record together', async () => {
    const insertedValues: Record<string, unknown>[] = [];
    const insert = vi.fn(() => ({
      values: vi.fn((values: Record<string, unknown>) => {
        insertedValues.push(values);
        return { values };
      }),
    }));
    const batch = vi.fn().mockResolvedValue([]);
    mocks.getDb.mockReturnValue({ insert, batch });

    const result = await saveAromaPickFragranceAction(
      { ok: false, error: '' },
      createFormData({
        name: 'Amber No. 4',
        similarTo: '',
        notes: 'Warm amber, rose, and sandalwood.',
        noteTags: 'amber',
        audienceCategories: 'unisex',
        price: '500',
      })
    );

    expect(result).toMatchObject({
      ok: true,
      data: { name: 'Amber No. 4' },
    });
    expect(insertedValues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Amber No. 4',
          similarTo: null,
          notes: 'Warm amber, rose, and sandalwood.',
          noteTags: ['amber'],
          audienceCategories: ['unisex'],
          price: '500',
        }),
        expect.objectContaining({
          action: 'create',
          entity: 'aromapick_fragrance',
          diff: expect.objectContaining({ price: 500, noteTags: ['amber'] }),
        }),
      ])
    );
    expect(batch).toHaveBeenCalledOnce();
    expect(batch.mock.calls[0][0]).toHaveLength(2);
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/aromapick');
  });

  it('updates an existing AromaPick fragrance and audits the edit', async () => {
    const fragranceId = 'c70e3207-fb53-4af4-9ed1-f2de9f2bac57';
    const updateWhere = vi.fn(() => ({}));
    const updateSet = vi.fn(() => ({ where: updateWhere }));
    const insertedValues: Record<string, unknown>[] = [];
    const insert = vi.fn(() => ({
      values: vi.fn((values: Record<string, unknown>) => {
        insertedValues.push(values);
        return { values };
      }),
    }));
    const selectLimit = vi.fn().mockResolvedValue([{ id: fragranceId }]);
    const selectWhere = vi.fn(() => ({ limit: selectLimit }));
    const selectFrom = vi.fn(() => ({ where: selectWhere }));
    const batch = vi.fn().mockResolvedValue([]);
    mocks.getDb.mockReturnValue({
      select: vi.fn(() => ({ from: selectFrom })),
      update: vi.fn(() => ({ set: updateSet })),
      insert,
      batch,
    });

    const result = await saveAromaPickFragranceAction(
      { ok: false, error: '' },
      createFormData({
        id: fragranceId,
        name: 'Updated Amber',
        similarTo: '',
        notes: 'Warm amber.',
        noteTags: 'amber',
        audienceCategories: 'unisex',
        price: '650',
      })
    );

    expect(result).toEqual({ ok: true, data: { id: fragranceId, name: 'Updated Amber' } });
    expect(updateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Updated Amber',
        audienceCategories: ['unisex'],
        price: '650',
      })
    );
    expect(insertedValues).toContainEqual(
      expect.objectContaining({ action: 'update', entity: 'aromapick_fragrance' })
    );
    expect(batch).toHaveBeenCalledOnce();
  });

  it('deletes an AromaPick fragrance and records the deletion', async () => {
    const fragranceId = 'c70e3207-fb53-4af4-9ed1-f2de9f2bac57';
    const selectLimit = vi.fn().mockResolvedValue([{ id: fragranceId, name: 'Amber No. 4' }]);
    const selectWhere = vi.fn(() => ({ limit: selectLimit }));
    const selectFrom = vi.fn(() => ({ where: selectWhere }));
    const deleteWhere = vi.fn(() => ({}));
    const deleteQuery = vi.fn(() => ({ where: deleteWhere }));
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
      delete: deleteQuery,
      insert,
      batch,
    });

    const result = await deleteAromaPickFragranceAction(fragranceId);

    expect(result).toEqual({ ok: true, data: undefined });
    expect(deleteWhere).toHaveBeenCalledOnce();
    expect(insertedValues).toContainEqual(
      expect.objectContaining({
        action: 'delete',
        entity: 'aromapick_fragrance',
        diff: { name: 'Amber No. 4' },
      })
    );
    expect(batch).toHaveBeenCalledOnce();
  });

  it('rejects unauthenticated writes before accessing the database', async () => {
    mocks.requireAdminSession.mockRejectedValue(
      new UnauthorizedAdminError('Forbidden: admin access required')
    );

    const result = await saveAromaPickFragranceAction(
      { ok: false, error: '' },
      createFormData({
        name: 'Amber No. 4',
        similarTo: '',
        notes: 'Warm amber.',
        noteTags: 'amber',
        audienceCategories: 'unisex',
        price: '500',
      })
    );

    expect(result).toEqual({
      ok: false,
      error: 'Forbidden: admin access required',
    });
    expect(mocks.getDb).not.toHaveBeenCalled();
  });
});
