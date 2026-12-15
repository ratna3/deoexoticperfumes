import { z } from 'zod';
import { AROMAPICK_AUDIENCE_VALUES } from '@/src/lib/aromapick-constants';

export const aromaPickFragranceSchema = z.object({
  name: z.string().trim().min(1, 'Enter a fragrance name.').max(120, 'Use 120 characters or fewer.'),
  similarTo: z
    .string()
    .trim()
    .max(120, 'Use 120 characters or fewer.')
    .transform((value) => value || null),
  notes: z.string().trim().max(2000, 'Use 2,000 characters or fewer.').default(''),
  noteTags: z
    .array(z.string().trim().min(1).max(40, 'Use 40 characters or fewer per note.'))
    .min(1, 'Add at least one fragrance note.')
    .max(30, 'Add no more than 30 fragrance notes.')
    .transform((tags) => [...new Set(tags.map((tag) => tag.toLowerCase()))]),
  audienceCategories: z
    .array(z.enum(AROMAPICK_AUDIENCE_VALUES))
    .min(1, 'Choose at least one audience category.')
    .transform((values) => [...new Set(values)]),
  price: z.coerce.number().int().positive('Enter a price greater than ₹0.').max(1000000),
});
