import { z } from 'zod';

export const productListQuerySchema = z
  .object({
    q: z
      .string()
      .transform((s) => s.trim())
      .pipe(z.string().max(100))
      .optional()
      .default(''),
    status: z.enum(['all', 'draft', 'published', 'archived']).default('all'),
    sort: z.enum(['newest', 'oldest', 'title_asc', 'price_asc', 'price_desc']).default('newest'),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const auditListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(25),
    entity: z.enum(['all', 'product', 'product_image', 'product_variant']).default('all'),
  })
  .strict();
