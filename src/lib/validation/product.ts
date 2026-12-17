import { z } from 'zod';

export const PRODUCT_STATUSES = ['draft', 'published', 'archived'] as const;
export const PRODUCT_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'] as const;
export const PRODUCT_CATEGORIES = ['Attar', 'Perfume', 'Dhoop', 'Gift Sets'] as const;
export const PRODUCT_FRAGRANCE_SOURCES = ['aromapick', 'manual'] as const;

const productFragranceSlotSchema = z
  .object({
    source: z.enum(PRODUCT_FRAGRANCE_SOURCES),
    manualOptions: z
      .array(
        z
          .string()
          .transform((value) => value.trim().replace(/\s+/g, ' '))
          .pipe(z.string().min(1).max(120, 'Use 120 characters or fewer per fragrance.'))
      )
      .max(20, 'Add no more than 20 manual fragrances per bottle.')
      .default([]),
  })
  .strict()
  .superRefine((slot, ctx) => {
    if (slot.source === 'manual' && slot.manualOptions.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['manualOptions'],
        message: 'Enter at least one fragrance for this bottle.',
      });
    }
    if (slot.source === 'aromapick' && slot.manualOptions.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['manualOptions'],
        message: 'AromaPick bottles cannot include manual fragrance options.',
      });
    }
    if (new Set(slot.manualOptions.map((option) => option.toLowerCase())).size !== slot.manualOptions.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['manualOptions'],
        message: 'Remove duplicate manual fragrance options.',
      });
    }
  });

export const VERCEL_BLOB_HOST_SUFFIX = '.public.blob.vercel-storage.com';

export function isValidBlobUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return (
      parsed.hostname.endsWith(VERCEL_BLOB_HOST_SUFFIX) &&
      parsed.hostname.length > VERCEL_BLOB_HOST_SUFFIX.length
    );
  } catch {
    return false;
  }
}

export function slugifyTitle(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

const decimalStringSchema = z
  .union([z.string(), z.number()])
  .transform((val) => (typeof val === 'number' ? val.toFixed(2) : val.trim()))
  .refine((val) => /^\d{1,8}(?:\.\d{1,2})?$/.test(val), {
    message: 'Price must be a non-negative amount with up to 2 decimal places',
  })
  .transform((val) => {
    const [whole, frac = ''] = val.split('.');
    return `${whole}.${frac.padEnd(2, '0')}`;
  })
  .refine((val) => Number(val) >= 0 && Number(val) <= 10_000_000, {
    message: 'Price must be between 0 and 10,000,000',
  });

function compareDecimalStrings(a: string, b: string): number {
  const [aWhole, aFrac = '00'] = a.split('.');
  const [bWhole, bFrac = '00'] = b.split('.');
  const aPaise = BigInt(aWhole) * 100n + BigInt(aFrac.padEnd(2, '0'));
  const bPaise = BigInt(bWhole) * 100n + BigInt(bFrac.padEnd(2, '0'));
  if (aPaise < bPaise) return -1;
  if (aPaise > bPaise) return 1;
  return 0;
}

export const productImageInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    url: z
      .string()
      .trim()
      .max(1000)
      .refine(isValidBlobUrl, { message: 'Image URL must be an HTTPS Vercel Blob URL' }),
    blobPathname: z.string().trim().min(1).max(500),
    altText: z
      .string()
      .transform((s) => s.trim().replace(/\s+/g, ' '))
      .pipe(z.string().max(200))
      .default(''),
    position: z.number().int().min(0).max(11),
  })
  .strict();

export const productVariantInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z
      .string()
      .transform((s) => s.trim().replace(/\s+/g, ' '))
      .pipe(z.string().min(1).max(60)),
    value: z
      .string()
      .transform((s) => s.trim().replace(/\s+/g, ' '))
      .pipe(z.string().min(1).max(60)),
    sku: z
      .string()
      .transform((s) => s.trim().replace(/\s+/g, ''))
      .pipe(z.string().max(80))
      .default(''),
    price: decimalStringSchema,
    compareAtPrice: z
      .union([decimalStringSchema, z.null(), z.literal('')])
      .optional()
      .transform((v) => (v === '' || v === undefined ? null : v)),
    stock: z.coerce.number().int().min(0).max(1_000_000),
    position: z.number().int().min(0).max(99),
  })
  .strict()
  .superRefine((variant, ctx) => {
    if (
      variant.compareAtPrice !== null &&
      compareDecimalStrings(variant.compareAtPrice, variant.price) < 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['compareAtPrice'],
        message: 'Compare-at price must be greater than or equal to price',
      });
    }
  });

export const productUpsertSchema = z
  .object({
    id: z.string().uuid().optional(),
    title: z
      .string()
      .transform((s) => s.trim().replace(/\s+/g, ' '))
      .pipe(z.string().min(1, 'Title is required').max(120, 'Title must be 120 characters or less')),
    subtitle: z
      .string()
      .transform((s) => s.trim().replace(/\s+/g, ' '))
      .pipe(z.string().max(200))
      .default(''),
    applicationText: z.string().trim().pipe(z.string().max(5000)).default(''),
    careText: z.string().trim().pipe(z.string().max(5000)).default(''),
    notesTop: z
      .string()
      .transform((s) => s.trim().replace(/\s+/g, ' '))
      .pipe(z.string().max(300))
      .default(''),
    notesHeart: z
      .string()
      .transform((s) => s.trim().replace(/\s+/g, ' '))
      .pipe(z.string().max(300))
      .default(''),
    notesBase: z
      .string()
      .transform((s) => s.trim().replace(/\s+/g, ' '))
      .pipe(z.string().max(300))
      .default(''),
    distillation: z.string().trim().pipe(z.string().max(160)).default(''),
    longevity: z.string().trim().pipe(z.string().max(160)).default(''),
    sillage: z.string().trim().pipe(z.string().max(160)).default(''),
    origin: z.string().trim().pipe(z.string().max(160)).default(''),
    purity: z.string().trim().pipe(z.string().max(160)).default(''),
    slug: z
      .string()
      .transform((s) => s.trim().toLowerCase())
      .pipe(
        z
          .string()
          .min(1, 'Slug is required')
          .max(100)
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug may only contain lowercase letters, numbers, and hyphens')
      ),
    descriptionHtml: z.string().max(50_000, 'Description is too long').default(''),
    basePrice: decimalStringSchema,
    currency: z.enum(PRODUCT_CURRENCIES).default('INR'),
    status: z.enum(PRODUCT_STATUSES).default('draft'),
    category: z.enum(PRODUCT_CATEGORIES),
    badge: z
      .union([z.string().trim().max(40), z.null()])
      .optional()
      .transform((v) => (v ? v : null)),
    featured: z.boolean().default(false),
    showCompositionPyramid: z.boolean().default(false),
    fragranceSlots: z
      .array(productFragranceSlotSchema)
      .max(20, 'A product can have up to 20 selectable bottles.')
      .default([]),
    images: z.array(productImageInputSchema).max(12, 'Maximum 12 images allowed').default([]),
    variants: z.array(productVariantInputSchema).max(100, 'Maximum 100 variants allowed').default([]),
  })
  .strict()
  .superRefine((data, ctx) => {
    const seenPaths = new Set<string>();
    for (let i = 0; i < data.images.length; i++) {
      const path = data.images[i].blobPathname;
      if (seenPaths.has(path)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['images', i, 'blobPathname'],
          message: 'Duplicate image is not allowed',
        });
      }
      seenPaths.add(path);
    }

    const seenVariants = new Set<string>();
    for (let i = 0; i < data.variants.length; i++) {
      const key = `${data.variants[i].name.toLowerCase()}::${data.variants[i].value.toLowerCase()}`;
      if (seenVariants.has(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['variants', i, 'value'],
          message: 'Variant name and value combination must be unique',
        });
      }
      seenVariants.add(key);
    }
  });

export const uuidParamSchema = z.string().uuid('Invalid identifier');

export const bulkProductActionSchema = z
  .object({
    ids: z
      .array(z.string().uuid())
      .min(1, 'Select at least one product')
      .max(100, 'Maximum 100 products per bulk action')
      .refine((ids) => new Set(ids).size === ids.length, {
        message: 'Duplicate product IDs are not allowed',
      }),
    action: z.enum(['publish', 'archive']),
  })
  .strict();

export type ProductUpsertInput = z.infer<typeof productUpsertSchema>;
export type ProductImageInput = z.infer<typeof productImageInputSchema>;
export type ProductVariantInput = z.infer<typeof productVariantInputSchema>;
