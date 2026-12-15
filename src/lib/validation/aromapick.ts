import { z } from 'zod';

export const aromaPickFragranceSchema = z.object({
  name: z.string().trim().min(1, 'Enter a fragrance name.').max(120, 'Use 120 characters or fewer.'),
  similarTo: z
    .string()
    .trim()
    .max(120, 'Use 120 characters or fewer.')
    .transform((value) => value || null),
  notes: z.string().trim().min(1, 'Enter fragrance notes.').max(2000, 'Use 2,000 characters or fewer.'),
});
