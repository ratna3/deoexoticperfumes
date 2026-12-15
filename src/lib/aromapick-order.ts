import { z } from 'zod';
import { AROMAPICK_AUDIENCE_VALUES, AROMAPICK_PACKAGING } from '@/src/lib/aromapick-constants';

const aromaPickCartItemSchema = z.object({
  isAromaPickBundle: z.literal(true),
  quantity: z.literal(1),
  aromaPickFragranceIds: z.array(z.string().uuid()).min(1).max(10),
  aromaPickAudience: z.enum(AROMAPICK_AUDIENCE_VALUES),
  aromaPickNoteTags: z.array(z.string().trim().min(1).max(40)).min(1).max(30),
  aromaPickPackaging: z.enum([
    AROMAPICK_PACKAGING.standard.id,
    ...AROMAPICK_PACKAGING.boxes.map((box) => box.id),
  ]),
});

export type AromaPickOrderFragrance = {
  id: string;
  name: string;
  similarTo: string | null;
  notes: string;
  noteTags: string[];
  audienceCategories: string[];
  price: string;
};

export type AromaPickBundleItem = {
  id: string;
  name: string;
  price: number;
  quantity: 1;
  isAromaPickBundle: true;
  aromaPickAudience: string;
  aromaPickNoteTags: string[];
  packagingTier: string;
  curatedProducts: string[];
};

type BundleValidation =
  | { success: true; item: AromaPickBundleItem }
  | { success: false; message: string };

export function validateAromaPickBundle(
  rawItem: unknown,
  catalog: AromaPickOrderFragrance[]
): BundleValidation {
  const parsed = aromaPickCartItemSchema.safeParse(rawItem);
  if (!parsed.success) {
    return { success: false, message: 'One or more AromaPick selections are invalid.' };
  }

  const input = parsed.data;
  const selectedIds = new Set(input.aromaPickFragranceIds);
  if (selectedIds.size !== input.aromaPickFragranceIds.length) {
    return { success: false, message: 'Choose each fragrance only once.' };
  }

  const selectedFragrances = input.aromaPickFragranceIds.map((id) =>
    catalog.find((fragrance) => fragrance.id === id)
  );
  if (
    selectedFragrances.some(
      (fragrance) =>
        !fragrance ||
        !fragrance.audienceCategories.includes(input.aromaPickAudience) ||
        !fragrance.noteTags.some((tag) => input.aromaPickNoteTags.includes(tag))
    )
  ) {
    return {
      success: false,
      message: 'One or more selected fragrances no longer match your choices.',
    };
  }

  const availableTags = new Set(
    catalog
      .filter((fragrance) => fragrance.audienceCategories.includes(input.aromaPickAudience))
      .flatMap((fragrance) => fragrance.noteTags)
  );
  if (input.aromaPickNoteTags.some((tag) => !availableTags.has(tag))) {
    return { success: false, message: 'One or more selected fragrance notes are unavailable.' };
  }

  const packaging =
    input.aromaPickPackaging === AROMAPICK_PACKAGING.standard.id
      ? AROMAPICK_PACKAGING.standard
      : AROMAPICK_PACKAGING.boxes.find((box) => box.id === input.aromaPickPackaging);
  if (!packaging) {
    return { success: false, message: 'Choose a valid packaging option.' };
  }
  if ('capacity' in packaging && selectedFragrances.length !== packaging.capacity) {
    return {
      success: false,
      message: `Choose exactly ${packaging.capacity} fragrances for this box.`,
    };
  }

  const validFragrances = selectedFragrances.filter(
    (fragrance): fragrance is AromaPickOrderFragrance => fragrance !== undefined
  );
  const fragranceTotal = validFragrances.reduce((total, fragrance) => {
    const price = Number(fragrance.price);
    if (!Number.isSafeInteger(price) || price <= 0) return Number.NaN;
    return total + price;
  }, 0);
  const total = fragranceTotal + packaging.price;
  if (!Number.isSafeInteger(total) || total <= 0) {
    return { success: false, message: 'One or more selected fragrances are unavailable.' };
  }

  return {
    success: true,
    item: {
      id: `aromapick-${input.aromaPickFragranceIds.join('-')}`,
      name: `AromaPick Set (${validFragrances.length} fragrances)`,
      price: total,
      quantity: 1,
      isAromaPickBundle: true,
      aromaPickAudience: input.aromaPickAudience,
      aromaPickNoteTags: input.aromaPickNoteTags,
      packagingTier: packaging.name,
      curatedProducts: validFragrances.map((fragrance) => fragrance.name),
    },
  };
}
