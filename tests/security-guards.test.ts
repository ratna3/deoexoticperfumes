import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  bulkProductActionSchema,
  isValidBlobUrl,
  productUpsertSchema,
  uuidParamSchema,
} from '@/src/lib/validation/product';
import {
  blobClientPayloadSchema,
  detectImageMimeFromMagicBytes,
  MAX_IMAGE_BYTES,
} from '@/src/lib/validation/blob';
import { productListQuerySchema } from '@/src/lib/validation/query';
import { sanitizeProductHtml } from '@/src/lib/sanitize';
import { getVerifiedGoogleEmail } from '@/src/lib/google-auth';

vi.mock('server-only', () => ({}));

const validBaseProduct = {
  title: 'Royal Oud Attar',
  subtitle: 'Aged Cambodian agarwood',
  slug: 'royal-oud-attar',
  descriptionHtml: '<p>Pure copper-distilled attar.</p>',
  basePrice: '2499.00',
  currency: 'INR' as const,
  status: 'published' as const,
  category: 'Attar' as const,
  badge: 'Bestseller',
  featured: true,
  images: [
    {
      url: 'https://demo123.public.blob.vercel-storage.com/royal-oud-abc.webp',
      blobPathname: 'royal-oud-abc.webp',
      altText: 'Royal Oud crystal flacon',
      position: 0,
    },
  ],
  variants: [
    {
      name: 'Size',
      value: '12ml',
      sku: 'DEO-RO-12',
      price: '2499.00',
      compareAtPrice: '3499.00',
      stock: 25,
      position: 0,
    },
  ],
};

describe('Zod Cave Guard - Product & Query Validation', () => {
  it('accepts valid product input and normalizes output', () => {
    const parsed = productUpsertSchema.safeParse({
      ...validBaseProduct,
      title: '  Royal   Oud   Attar  ',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.title).toBe('Royal Oud Attar');
    }
  });

  it('requires an explicit category instead of defaulting new products to Attar', () => {
    const parsed = productUpsertSchema.safeParse({
      ...validBaseProduct,
      category: '',
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects extra smuggled fields like isAdmin: true (.strict())', () => {
    const parsed = productUpsertSchema.safeParse({
      ...validBaseProduct,
      isAdmin: true,
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects wrong types, negative price, and 10^12 stock', () => {
    expect(
      productUpsertSchema.safeParse({
        ...validBaseProduct,
        basePrice: '-10.00',
      }).success
    ).toBe(false);

    expect(
      productUpsertSchema.safeParse({
        ...validBaseProduct,
        variants: [
          {
            ...validBaseProduct.variants[0],
            stock: 1_000_000_000_000,
          },
        ],
      }).success
    ).toBe(false);
  });

  it('rejects malformed UUIDs and 1 MB titles', () => {
    expect(uuidParamSchema.safeParse('not-a-uuid').success).toBe(false);
    expect(
      productUpsertSchema.safeParse({
        ...validBaseProduct,
        title: 'A'.repeat(1_000_000),
      }).success
    ).toBe(false);
  });

  it('treats SQL injection strings in title as plain text (safe with parameterized ORM)', () => {
    const sqli = "'; DROP TABLE products;--";
    const parsed = productUpsertSchema.safeParse({
      ...validBaseProduct,
      title: sqli,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.title).toBe(sqli);
    }
  });

  it('rejects non-HTTPS, javascript:, and non-Blob image URLs', () => {
    expect(isValidBlobUrl('javascript:alert(1)')).toBe(false);
    expect(isValidBlobUrl('http://demo.public.blob.vercel-storage.com/a.png')).toBe(false);
    expect(isValidBlobUrl('https://evil.example.com/a.png')).toBe(false);
    expect(isValidBlobUrl('https://store.public.blob.vercel-storage.com/flacon.png')).toBe(true);

    const parsed = productUpsertSchema.safeParse({
      ...validBaseProduct,
      images: [
        {
          url: 'https://evil.example.com/x.png',
          blobPathname: 'x.png',
          altText: 'bad',
          position: 0,
        },
      ],
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects oversized arrays (images > 12, bulk ids > 100)', () => {
    const tooManyImages = Array.from({ length: 13 }, (_, i) => ({
      url: `https://store.public.blob.vercel-storage.com/img-${i}.png`,
      blobPathname: `img-${i}.png`,
      altText: 'img',
      position: i,
    }));
    expect(
      productUpsertSchema.safeParse({
        ...validBaseProduct,
        images: tooManyImages,
      }).success
    ).toBe(false);

    const tooManyIds = Array.from({ length: 101 }, () => crypto.randomUUID());
    expect(
      bulkProductActionSchema.safeParse({
        ids: tooManyIds,
        action: 'archive',
      }).success
    ).toBe(false);
  });

  it('coerces and bounds URL search params', () => {
    expect(productListQuerySchema.safeParse({ page: '999999' }).success).toBe(false);
    const ok = productListQuerySchema.safeParse({ page: '2', pageSize: '20', status: 'published' });
    expect(ok.success).toBe(true);
  });
});

describe('HTML Sanitizer', () => {
  it('strips <script>, onerror=, iframes, and javascript: URLs while preserving safe Tiptap markup', () => {
    const dirty =
      '<p style="text-align:center;color:#d4af37"><strong>Royal</strong></p>' +
      '<script>alert(1)</script>' +
      '<img src="x" onerror="alert(2)">' +
      '<iframe src="https://evil.com"></iframe>' +
      '<a href="javascript:alert(3)">Click</a>';

    const clean = sanitizeProductHtml(dirty);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('<iframe');
    expect(clean).not.toContain('javascript:');
    expect(clean).toContain('<strong>Royal</strong>');
  });

  it('preserves product lists and supported font families in the storefront description', () => {
    const clean = sanitizeProductHtml(
      '<ul><li><p style="font-family: Lora, Georgia, serif">Rose and oud</p></li></ul>' +
        '<p style="font-family: Montserrat, Arial, sans-serif">A second font</p>'
    );

    expect(clean).toContain('<ul>');
    expect(clean).toContain('<li>');
    expect(clean).toContain('font-family:Lora, Georgia, serif');
    expect(clean).toContain('font-family:Montserrat, Arial, sans-serif');
  });
});

describe('Blob Upload & Magic-Byte Guards', () => {
  it('rejects SVG/PDF and oversize uploads in clientPayload', () => {
    expect(
      blobClientPayloadSchema.safeParse({
        filename: 'logo.svg',
        contentType: 'image/svg+xml',
        size: 1024,
      }).success
    ).toBe(false);

    expect(
      blobClientPayloadSchema.safeParse({
        filename: 'huge.png',
        contentType: 'image/png',
        size: MAX_IMAGE_BYTES + 1,
      }).success
    ).toBe(false);
  });

  it('detects fake extensions via magic bytes', () => {
    const fakePng = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    expect(detectImageMimeFromMagicBytes(fakePng)).toBeNull();

    const realPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(detectImageMimeFromMagicBytes(realPng)).toBe('image/png');
  });
});

describe('Admin Auth Guard', () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.ADMIN_EMAILS = 'owner@deoexotic.com';
  });

  describe('Google account identity', () => {
    it('accepts verified non-admin addresses as normal customer accounts', () => {
      process.env.ADMIN_EMAILS = 'admin@example.com';
      expect(
        getVerifiedGoogleEmail({
          email: 'Customer@Example.com',
          email_verified: true,
        })
      ).toBe('customer@example.com');
    });

    it('rejects unverified and malformed Google identities', () => {
      expect(
        getVerifiedGoogleEmail({
          email: 'customer@example.com',
          email_verified: false,
        })
      ).toBeNull();
      expect(getVerifiedGoogleEmail({ email: 'not-an-email', email_verified: true })).toBeNull();
    });
  });

  it('blocks unauthenticated and non-allowlisted users', async () => {
    vi.doMock('@/src/auth', () => ({
      auth: vi.fn().mockResolvedValue({
        user: { email: 'attacker@gmail.com', isAdmin: true },
      }),
    }));
    const { requireAdminSession, UnauthorizedAdminError } = await import('@/src/lib/admin-auth');
    await expect(requireAdminSession()).rejects.toBeInstanceOf(UnauthorizedAdminError);
  });

  it('allows allowlisted admin case-insensitively', async () => {
    vi.doMock('@/src/auth', () => ({
      auth: vi.fn().mockResolvedValue({
        user: { email: 'Owner@DeoExotic.com', name: 'Owner', isAdmin: true },
      }),
    }));
    const { requireAdminSession } = await import('@/src/lib/admin-auth');
    const session = await requireAdminSession();
    expect(session.email).toBe('owner@deoexotic.com');
  });
});
