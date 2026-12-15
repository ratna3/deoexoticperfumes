import { describe, expect, it } from 'vitest';
import { validateAromaPickBundle } from '@/src/lib/aromapick-order';

const roseId = 'c70e3207-fb53-4af4-9ed1-f2de9f2bac57';
const oudId = 'a33e1a58-102e-4e84-a627-7fb830234b35';

const catalog = [
  {
    id: roseId,
    name: 'Rose Attar',
    similarTo: null,
    notes: 'Soft floral notes.',
    noteTags: ['rose', 'floral'],
    audienceCategories: ['for-her', 'unisex'],
    price: '500',
  },
  {
    id: oudId,
    name: 'Oud Attar',
    similarTo: 'Smoky woods',
    notes: 'Deep woody notes.',
    noteTags: ['oud', 'woody'],
    audienceCategories: ['for-him', 'unisex'],
    price: '700',
  },
];

function bundle(overrides: Record<string, unknown> = {}) {
  return {
    isAromaPickBundle: true,
    quantity: 1,
    aromaPickFragranceIds: [roseId, oudId],
    aromaPickAudience: 'unisex',
    aromaPickNoteTags: ['rose', 'oud'],
    aromaPickPackaging: 'standard',
    ...overrides,
  };
}

describe('AromaPick order validation', () => {
  it('calculates fragrance prices plus the normal packing fee from the catalog', () => {
    const result = validateAromaPickBundle(bundle({ price: 1 }), catalog);

    expect(result).toMatchObject({
      success: true,
      item: {
        price: 1300,
        quantity: 1,
        packagingTier: 'Normal Attar Packing',
        curatedProducts: ['Rose Attar', 'Oud Attar'],
      },
    });
  });

  it('adds the box fee and requires the exact selected capacity', () => {
    const result = validateAromaPickBundle(
      bundle({ aromaPickPackaging: 'box-2' }),
      catalog
    );
    expect(result).toMatchObject({
      success: true,
      item: { price: 2199, packagingTier: 'Box it Up — 2 attars' },
    });

    expect(
      validateAromaPickBundle(
        bundle({ aromaPickPackaging: 'box-5' }),
        catalog
      )
    ).toMatchObject({
      success: false,
      message: 'Choose exactly 5 fragrances for this box.',
    });
  });

  it('rejects duplicate IDs, wrong audiences, and notes that do not match a selection', () => {
    expect(
      validateAromaPickBundle(
        bundle({ aromaPickFragranceIds: [roseId, roseId] }),
        catalog
      ).success
    ).toBe(false);
    expect(
      validateAromaPickBundle(
        bundle({ aromaPickAudience: 'for-her' }),
        catalog
      ).success
    ).toBe(false);
    expect(
      validateAromaPickBundle(
        bundle({ aromaPickNoteTags: ['citrus'] }),
        catalog
      ).success
    ).toBe(false);
  });
});
