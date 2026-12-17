import { describe, expect, it } from 'vitest';
import { validateProductFragranceSelection } from '@/src/lib/product-fragrance-order';
import { productUpsertSchema } from '@/src/lib/validation/product';

const fragranceId = 'c70e3207-fb53-4af4-9ed1-f2de9f2bac57';
const productBase = {
  title: 'Attar Duo',
  slug: 'attar-duo',
  basePrice: '1500',
  category: 'Attar',
};

const slots = [
  { source: 'aromapick' as const, manualOptions: [] },
  { source: 'manual' as const, manualOptions: ['Rose Attar'] },
];

const catalog = [
  {
    id: fragranceId,
    name: 'Sandalwood',
    audienceCategories: ['for-him', 'unisex'],
  },
];

describe('product fragrance configuration', () => {
  it('accepts AromaPick and manual bottle choices in the product schema', () => {
    const result = productUpsertSchema.safeParse({
      ...productBase,
      fragranceSlots: slots,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.fragranceSlots).toEqual(slots);
    }
  });

  it('rejects empty or duplicate manual options and manual options on AromaPick slots', () => {
    const emptyManual = productUpsertSchema.safeParse({
      ...productBase,
      fragranceSlots: [{ source: 'manual', manualOptions: [] }],
    });
    const duplicateManual = productUpsertSchema.safeParse({
      ...productBase,
      fragranceSlots: [{ source: 'manual', manualOptions: ['Rose', ' rose '] }],
    });
    const mixedSources = productUpsertSchema.safeParse({
      ...productBase,
      fragranceSlots: [{ source: 'aromapick', manualOptions: ['Rose'] }],
    });

    expect(emptyManual.success).toBe(false);
    expect(duplicateManual.success).toBe(false);
    expect(mixedSources.success).toBe(false);
  });
});

describe('product fragrance order validation', () => {
  it('normalizes each selected fragrance against its bottle source and audience', () => {
    const result = validateProductFragranceSelection(slots, catalog, {
      fragranceAudience: 'unisex',
      bottleSelections: [
        { bottleIndex: 0, fragranceId },
        { bottleIndex: 1, manualFragrance: 'Rose Attar' },
      ],
    });

    expect(result).toEqual({
      success: true,
      audience: 'unisex',
      bottleSelections: [
        { bottle: 'Attar 1', fragrance: 'Sandalwood' },
        { bottle: 'Attar 2', fragrance: 'Rose Attar' },
      ],
    });
  });

  it('rejects missing bottles, mismatched audiences and unconfigured manual values', () => {
    expect(
      validateProductFragranceSelection(slots, catalog, {
        fragranceAudience: 'unisex',
        bottleSelections: [{ bottleIndex: 0, fragranceId }],
      }).success
    ).toBe(false);

    expect(
      validateProductFragranceSelection(slots, catalog, {
        fragranceAudience: 'for-her',
        bottleSelections: [
          { bottleIndex: 0, fragranceId },
          { bottleIndex: 1, manualFragrance: 'Rose Attar' },
        ],
      }).success
    ).toBe(false);

    expect(
      validateProductFragranceSelection(slots, catalog, {
        fragranceAudience: 'unisex',
        bottleSelections: [
          { bottleIndex: 0, fragranceId },
          { bottleIndex: 1, manualFragrance: 'Other fragrance' },
        ],
      }).success
    ).toBe(false);
  });
});
