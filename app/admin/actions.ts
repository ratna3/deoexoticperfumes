'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { and, asc, eq, inArray, ne } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/src/db';
import { auditLogs, productImages, products, productVariants } from '@/src/db/schema';
import { requireAdminSession, UnauthorizedAdminError } from '@/src/lib/admin-auth';
import { checkRateLimit } from '@/src/lib/rate-limit';
import { sanitizeProductHtml } from '@/src/lib/sanitize';
import { safeDeleteBlobs, verifyBlobImageMagicBytes } from '@/src/lib/blob-verify';
import {
  bulkProductActionSchema,
  isValidBlobUrl,
  productUpsertSchema,
  uuidParamSchema,
} from '@/src/lib/validation/product';

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get('x-forwarded-for') || '';
  return forwarded.split(',')[0]?.trim() || hdrs.get('x-real-ip') || 'unknown';
}

function revalidateStorefrontAndAdmin(slug?: string) {
  revalidatePath('/admin');
  revalidatePath('/admin/audit');
  revalidatePath('/shop');
  revalidatePath('/');
  if (slug) {
    revalidatePath(`/product/${slug}`);
  }
}

export async function saveProductAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; slug: string }>> {
  try {
    const admin = await requireAdminSession();
    const rate = await checkRateLimit(`admin-mut:${admin.email}`, 30, 60_000);
    if (!rate.allowed) {
      return { ok: false, error: 'Too many requests. Please wait a moment.' };
    }

    const parsed = productUpsertSchema.safeParse(rawInput);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || 'form';
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      return {
        ok: false,
        error: parsed.error.issues[0]?.message || 'Validation failed. Please check your inputs.',
        fieldErrors,
      };
    }

    const input = parsed.data;
    const sanitizedHtml = sanitizeProductHtml(input.descriptionHtml);
    const db = getDb();
    const ip = await getClientIp();

    // Verify all image URLs pass magic-byte verification before attaching to DB
    for (const img of input.images) {
      const valid = await verifyBlobImageMagicBytes(img.url);
      if (!valid) {
        return {
          ok: false,
          error: 'One or more uploaded images failed file signature verification.',
        };
      }
    }

    // Check slug uniqueness
    const existingSlug = await db
      .select({ id: products.id })
      .from(products)
      .where(
        input.id
          ? and(eq(products.slug, input.slug), ne(products.id, input.id))
          : eq(products.slug, input.slug)
      )
      .limit(1);

    if (existingSlug.length > 0) {
      return {
        ok: false,
        error: 'A product with this slug already exists.',
        fieldErrors: { slug: 'This slug is already in use' },
      };
    }

    let removedBlobUrls: string[] = [];

    const saved = await db.transaction(async (tx) => {
      let productId = input.id;
      let actionName = 'create';

      if (productId) {
        actionName = 'update';
        const [existing] = await tx
          .select()
          .from(products)
          .where(eq(products.id, productId))
          .limit(1);

        if (!existing) {
          throw new Error('PRODUCT_NOT_FOUND');
        }

        const oldImages = await tx
          .select({ url: productImages.url })
          .from(productImages)
          .where(eq(productImages.productId, productId));

        const nextUrlSet = new Set(input.images.map((i) => i.url));
        removedBlobUrls = oldImages.map((i) => i.url).filter((u) => !nextUrlSet.has(u));

        await tx
          .update(products)
          .set({
            slug: input.slug,
            title: input.title,
            subtitle: input.subtitle,
            descriptionHtml: sanitizedHtml,
            basePrice: input.basePrice,
            currency: input.currency,
            status: input.status,
            category: input.category,
            badge: input.badge,
            featured: input.featured,
            updatedAt: new Date(),
          })
          .where(eq(products.id, productId));

        await tx.delete(productImages).where(eq(productImages.productId, productId));
        await tx.delete(productVariants).where(eq(productVariants.productId, productId));
      } else {
        const [inserted] = await tx
          .insert(products)
          .values({
            slug: input.slug,
            title: input.title,
            subtitle: input.subtitle,
            descriptionHtml: sanitizedHtml,
            basePrice: input.basePrice,
            currency: input.currency,
            status: input.status,
            category: input.category,
            badge: input.badge,
            featured: input.featured,
          })
          .returning({ id: products.id });

        productId = inserted.id;
      }

      if (input.images.length > 0) {
        await tx.insert(productImages).values(
          input.images.map((img, idx) => ({
            productId: productId!,
            url: img.url,
            blobPathname: img.blobPathname,
            altText: img.altText,
            position: idx,
          }))
        );
      }

      if (input.variants.length > 0) {
        await tx.insert(productVariants).values(
          input.variants.map((variant, idx) => ({
            productId: productId!,
            name: variant.name,
            value: variant.value,
            sku: variant.sku,
            price: variant.price,
            compareAtPrice: variant.compareAtPrice,
            stock: variant.stock,
            position: idx,
          }))
        );
      }

      await tx.insert(auditLogs).values({
        adminEmail: admin.email,
        action: actionName,
        entity: 'product',
        entityId: productId!,
        diff: {
          slug: input.slug,
          title: input.title,
          status: input.status,
          basePrice: input.basePrice,
          imageCount: input.images.length,
          variantCount: input.variants.length,
        },
        ip,
      });

      return { id: productId!, slug: input.slug };
    });

    if (removedBlobUrls.length > 0) {
      await safeDeleteBlobs(removedBlobUrls);
    }

    revalidateStorefrontAndAdmin(saved.slug);
    return { ok: true, data: saved };
  } catch (error) {
    if (error instanceof UnauthorizedAdminError) {
      return { ok: false, error: error.message };
    }
    if (error instanceof Error && error.message === 'PRODUCT_NOT_FOUND') {
      return { ok: false, error: 'Product not found.' };
    }
    console.error('[Admin] saveProductAction failed:', error instanceof Error ? error.message : 'unknown');
    return { ok: false, error: 'Unable to save product. Please try again.' };
  }
}

export async function deleteProductAction(rawId: unknown): Promise<ActionResult> {
  try {
    const admin = await requireAdminSession();
    const rate = await checkRateLimit(`admin-mut:${admin.email}`, 30, 60_000);
    if (!rate.allowed) {
      return { ok: false, error: 'Too many requests. Please wait a moment.' };
    }

    const parsedId = uuidParamSchema.safeParse(rawId);
    if (!parsedId.success) {
      return { ok: false, error: 'Invalid product identifier.' };
    }

    const db = getDb();
    const ip = await getClientIp();
    let blobUrls: string[] = [];
    let slug = '';

    await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(products)
        .where(eq(products.id, parsedId.data))
        .limit(1);

      if (!existing) {
        throw new Error('PRODUCT_NOT_FOUND');
      }

      slug = existing.slug;
      const imgs = await tx
        .select({ url: productImages.url })
        .from(productImages)
        .where(eq(productImages.productId, existing.id));
      blobUrls = imgs.map((i) => i.url);

      await tx.delete(products).where(eq(products.id, existing.id));

      await tx.insert(auditLogs).values({
        adminEmail: admin.email,
        action: 'delete',
        entity: 'product',
        entityId: existing.id,
        diff: { title: existing.title, slug: existing.slug },
        ip,
      });
    });

    await safeDeleteBlobs(blobUrls);
    revalidateStorefrontAndAdmin(slug);
    return { ok: true, data: undefined };
  } catch (error) {
    if (error instanceof UnauthorizedAdminError) {
      return { ok: false, error: error.message };
    }
    if (error instanceof Error && error.message === 'PRODUCT_NOT_FOUND') {
      return { ok: false, error: 'Product not found.' };
    }
    console.error('[Admin] deleteProductAction failed:', error instanceof Error ? error.message : 'unknown');
    return { ok: false, error: 'Unable to delete product.' };
  }
}

export async function duplicateProductAction(
  rawId: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const admin = await requireAdminSession();
    const parsedId = uuidParamSchema.safeParse(rawId);
    if (!parsedId.success) {
      return { ok: false, error: 'Invalid product identifier.' };
    }

    const db = getDb();
    const ip = await getClientIp();

    const result = await db.transaction(async (tx) => {
      const [source] = await tx
        .select()
        .from(products)
        .where(eq(products.id, parsedId.data))
        .limit(1);

      if (!source) {
        throw new Error('PRODUCT_NOT_FOUND');
      }

      const [sourceVariants] = await Promise.all([
        tx
          .select()
          .from(productVariants)
          .where(eq(productVariants.productId, source.id))
          .orderBy(asc(productVariants.position)),
      ]);

      const suffix = Math.random().toString(36).slice(2, 7);
      const copySlug = `${source.slug.slice(0, 88)}-copy-${suffix}`;

      const [created] = await tx
        .insert(products)
        .values({
          slug: copySlug,
          title: `${source.title.slice(0, 110)} (Copy)`,
          subtitle: source.subtitle,
          descriptionHtml: source.descriptionHtml,
          basePrice: source.basePrice,
          currency: source.currency,
          status: 'draft',
          category: source.category,
          badge: source.badge,
          featured: false,
        })
        .returning({ id: products.id });

      if (sourceVariants.length > 0) {
        await tx.insert(productVariants).values(
          sourceVariants.map((v, idx) => ({
            productId: created.id,
            name: v.name,
            value: v.value,
            sku: v.sku ? `${v.sku}-${suffix}` : '',
            price: v.price,
            compareAtPrice: v.compareAtPrice,
            stock: v.stock,
            position: idx,
          }))
        );
      }

      await tx.insert(auditLogs).values({
        adminEmail: admin.email,
        action: 'duplicate',
        entity: 'product',
        entityId: created.id,
        diff: { sourceId: source.id, copySlug },
        ip,
      });

      return { id: created.id };
    });

    revalidateStorefrontAndAdmin();
    return { ok: true, data: result };
  } catch (error) {
    if (error instanceof UnauthorizedAdminError) {
      return { ok: false, error: error.message };
    }
    return { ok: false, error: 'Unable to duplicate product.' };
  }
}

export async function bulkProductAction(rawInput: unknown): Promise<ActionResult> {
  try {
    const admin = await requireAdminSession();
    const rate = await checkRateLimit(`admin-mut:${admin.email}`, 20, 60_000);
    if (!rate.allowed) {
      return { ok: false, error: 'Too many requests. Please wait a moment.' };
    }

    const parsed = bulkProductActionSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message || 'Invalid bulk request.' };
    }

    const { ids, action } = parsed.data;
    const db = getDb();
    const ip = await getClientIp();
    let blobUrlsToDelete: string[] = [];

    await db.transaction(async (tx) => {
      if (action === 'delete') {
        const imgs = await tx
          .select({ url: productImages.url })
          .from(productImages)
          .where(inArray(productImages.productId, ids));
        blobUrlsToDelete = imgs.map((i) => i.url);

        await tx.delete(products).where(inArray(products.id, ids));
      } else {
        const nextStatus = action === 'publish' ? 'published' : 'archived';
        await tx
          .update(products)
          .set({ status: nextStatus, updatedAt: new Date() })
          .where(inArray(products.id, ids));
      }

      await tx.insert(auditLogs).values({
        adminEmail: admin.email,
        action: `bulk_${action}`,
        entity: 'product',
        entityId: ids.join(',').slice(0, 200),
        diff: { count: ids.length, action },
        ip,
      });
    });

    if (blobUrlsToDelete.length > 0) {
      await safeDeleteBlobs(blobUrlsToDelete);
    }

    revalidateStorefrontAndAdmin();
    return { ok: true, data: undefined };
  } catch (error) {
    if (error instanceof UnauthorizedAdminError) {
      return { ok: false, error: error.message };
    }
    console.error('[Admin] bulkProductAction failed:', error instanceof Error ? error.message : 'unknown');
    return { ok: false, error: 'Unable to apply bulk action.' };
  }
}

const deleteBlobInputSchema = z
  .string()
  .trim()
  .refine(isValidBlobUrl, { message: 'Invalid Blob URL' });

export async function deleteOrphanBlobAction(rawUrl: unknown): Promise<ActionResult> {
  try {
    await requireAdminSession();
    const parsed = deleteBlobInputSchema.safeParse(rawUrl);
    if (!parsed.success) {
      return { ok: false, error: 'Invalid image URL.' };
    }
    await safeDeleteBlobs([parsed.data]);
    return { ok: true, data: undefined };
  } catch (error) {
    if (error instanceof UnauthorizedAdminError) {
      return { ok: false, error: error.message };
    }
    return { ok: false, error: 'Unable to remove image.' };
  }
}
