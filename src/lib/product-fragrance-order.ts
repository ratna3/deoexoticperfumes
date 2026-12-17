import { z } from 'zod';
import { AROMAPICK_AUDIENCE_VALUES } from '@/src/lib/aromapick-constants';
import type { ProductFragranceSlot } from '@/src/db/schema';

const productFragranceSelectionSchema = z
  .object({
    fragranceAudience: z.enum(AROMAPICK_AUDIENCE_VALUES),
    bottleSelections: z
      .array(
        z
          .object({
            bottleIndex: z.number().int().min(0).max(19),
            fragranceId: z.string().uuid().optional(),
            manualFragrance: z.string().trim().min(1).max(120).optional(),
          })
          .strict()
          .superRefine((selection, ctx) => {
            if (Number(Boolean(selection.fragranceId)) + Number(Boolean(selection.manualFragrance)) !== 1) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Choose one fragrance for each bottle.',
              });
            }
          })
      )
      .max(20),
  })
  .strict();

export type ProductFragranceCatalogEntry = {
  id: string;
  name: string;
  audienceCategories: string[];
};

export type SelectedProductFragrance = {
  bottle: string;
  fragrance: string;
};

type ProductFragranceSelectionResult =
  | {
      success: true;
      audience: (typeof AROMAPICK_AUDIENCE_VALUES)[number];
      bottleSelections: SelectedProductFragrance[];
    }
  | { success: false; message: string };

export function validateProductFragranceSelection(
  slots: ProductFragranceSlot[],
  catalog: ProductFragranceCatalogEntry[],
  rawSelection: unknown
): ProductFragranceSelectionResult {
  const parsed = productFragranceSelectionSchema.safeParse(rawSelection);
  if (!parsed.success || slots.length === 0) {
    return { success: false, message: 'Choose a fragrance for every bottle.' };
  }

  const { fragranceAudience, bottleSelections } = parsed.data;
  if (bottleSelections.length !== slots.length) {
    return { success: false, message: 'Choose a fragrance for every bottle.' };
  }

  const selectionsByIndex = new Map(
    bottleSelections.map((selection) => [selection.bottleIndex, selection])
  );
  if (selectionsByIndex.size !== slots.length) {
    return { success: false, message: 'Choose a fragrance for every bottle.' };
  }

  const normalizedSelections: SelectedProductFragrance[] = [];
  for (const [bottleIndex, slot] of slots.entries()) {
    const selection = selectionsByIndex.get(bottleIndex);
    if (!selection) {
      return { success: false, message: 'Choose a fragrance for every bottle.' };
    }

    if (slot.source === 'manual') {
      if (
        !selection.manualFragrance ||
        !slot.manualOptions.includes(selection.manualFragrance) ||
        selection.fragranceId
      ) {
        return { success: false, message: 'One or more manual fragrance choices are unavailable.' };
      }
      normalizedSelections.push({
        bottle: `Attar ${bottleIndex + 1}`,
        fragrance: selection.manualFragrance,
      });
      continue;
    }

    if (!selection.fragranceId || selection.manualFragrance) {
      return { success: false, message: 'One or more AromaPick choices are invalid.' };
    }
    const fragrance = catalog.find((entry) => entry.id === selection.fragranceId);
    if (!fragrance || !fragrance.audienceCategories.includes(fragranceAudience)) {
      return { success: false, message: 'One or more AromaPick choices no longer match your audience.' };
    }
    normalizedSelections.push({
      bottle: `Attar ${bottleIndex + 1}`,
      fragrance: fragrance.name,
    });
  }

  return {
    success: true,
    audience: fragranceAudience,
    bottleSelections: normalizedSelections,
  };
}
