'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import type { BatchItem } from 'drizzle-orm/batch';
import { and, asc, eq, inArray, ne } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/src/db';
import { aromaFragrances, auditLogs, productImages, products, productVariants } from '@/src/db/schema';
import { requireAdminSession, UnauthorizedAdminError } from '@/src/lib/admin-auth';
import { checkRateLimit } from '@/src/lib/rate-limit';
import { sanitizeProductHtml } from '@/src/lib/sanitize';
import { logServerError } from '@/src/lib/server-errors';
import { safeDeleteBlobs, verifyBlobImageMagicBytes } from '@/src/lib/blob-verify';
import {
  bulkProductActionSchema,
  isValidBlobUrl,
  productUpsertSchema,
  uuidParamSchema,
} from '@/src/lib/validation/product';
import { aromaPickFragranceSchema } from '@/src/lib/validation/aromapick';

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
  revalidatePath('/api/products');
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

    const productId = input.id ?? randomUUID();
    const actionName = input.id ? 'update' : 'create';
    let removedBlobUrls: string[] = [];
    if (input.id) {
      const [existing] = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.id, input.id))
        .limit(1);

      if (!existing) {
        throw new Error('PRODUCT_NOT_FOUND');
      }

      const oldImages = await db
        .select({ url: productImages.url })
        .from(productImages)
        .where(eq(productImages.productId, input.id));
      const nextUrlSet = new Set(input.images.map((image) => image.url));
      removedBlobUrls = oldImages.map((image) => image.url).filter((url) => !nextUrlSet.has(url));
    }

    const statements: [BatchItem<'pg'>, ...BatchItem<'pg'>[]] = [
      input.id
        ? db
            .update(products)
            .set({
              slug: input.slug,
              title: input.title,
              subtitle: input.subtitle,
              descriptionHtml: sanitizedHtml,
              applicationText: input.applicationText,
              careText: input.careText,
              notesTop: input.notesTop,
              notesHeart: input.notesHeart,
              notesBase: input.notesBase,
              distillation: input.distillation,
              longevity: input.longevity,
              sillage: input.sillage,
              origin: input.origin,
              purity: input.purity,
              basePrice: input.basePrice,
              currency: input.currency,
              status: input.status,
              category: input.category,
              badge: input.badge,
              featured: input.featured,
              showCompositionPyramid: input.showCompositionPyramid,
              fragranceSlots: input.fragranceSlots,
              updatedAt: new Date(),
            })
            .where(eq(products.id, input.id))
        : db.insert(products).values({
            id: productId,
            slug: input.slug,
            title: input.title,
            subtitle: input.subtitle,
            descriptionHtml: sanitizedHtml,
            applicationText: input.applicationText,
            careText: input.careText,
            notesTop: input.notesTop,
            notesHeart: input.notesHeart,
            notesBase: input.notesBase,
            distillation: input.distillation,
            longevity: input.longevity,
            sillage: input.sillage,
            origin: input.origin,
            purity: input.purity,
            basePrice: input.basePrice,
            currency: input.currency,
            status: input.status,
            category: input.category,
            badge: input.badge,
            featured: input.featured,
            showCompositionPyramid: input.showCompositionPyramid,
            fragranceSlots: input.fragranceSlots,
          }),
    ];

    if (input.id) {
      statements.push(db.delete(productImages).where(eq(productImages.productId, input.id)));
      statements.push(db.delete(productVariants).where(eq(productVariants.productId, input.id)));
    }

    if (input.images.length > 0) {
      statements.push(
        db.insert(productImages).values(
          input.images.map((img, idx) => ({
            productId,
            url: img.url,
            blobPathname: img.blobPathname,
            altText: img.altText,
            position: idx,
          }))
        )
      );
    }

    if (input.variants.length > 0) {
      statements.push(
        db.insert(productVariants).values(
          input.variants.map((variant, idx) => ({
            productId,
            name: variant.name,
            value: variant.value,
            sku: variant.sku,
            price: variant.price,
            compareAtPrice: variant.compareAtPrice,
            stock: variant.stock,
            position: idx,
          }))
        )
      );
    }

    statements.push(
      db.insert(auditLogs).values({
        adminEmail: admin.email,
        action: actionName,
        entity: 'product',
        entityId: productId,
        diff: {
          slug: input.slug,
          title: input.title,
          status: input.status,
          basePrice: input.basePrice,
          showCompositionPyramid: input.showCompositionPyramid,
          imageCount: input.images.length,
          variantCount: input.variants.length,
          fragranceSlotCount: input.fragranceSlots.length,
        },
        ip,
      })
    );

    await db.batch(statements);
    const saved = { id: productId, slug: input.slug };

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
    logServerError('[Admin] saveProductAction failed:', error);
    return { ok: false, error: 'Unable to save product. Please try again.' };
  }
}

export async function archiveProductAction(rawId: unknown): Promise<ActionResult> {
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
    let slug = '';

    const [existing] = await db
      .select({ id: products.id, slug: products.slug, title: products.title })
      .from(products)
      .where(eq(products.id, parsedId.data))
      .limit(1);

    if (!existing) {
      throw new Error('PRODUCT_NOT_FOUND');
    }

    slug = existing.slug;
    await db.batch([
      db
        .update(products)
        .set({ status: 'archived', updatedAt: new Date() })
        .where(eq(products.id, existing.id)),
      db.insert(auditLogs).values({
        adminEmail: admin.email,
        action: 'archive',
        entity: 'product',
        entityId: existing.id,
        diff: { title: existing.title, slug: existing.slug },
        ip,
      }),
    ]);

    revalidateStorefrontAndAdmin(slug);
    return { ok: true, data: undefined };
  } catch (error) {
    if (error instanceof UnauthorizedAdminError) {
      return { ok: false, error: error.message };
    }
    if (error instanceof Error && error.message === 'PRODUCT_NOT_FOUND') {
      return { ok: false, error: 'Product not found.' };
    }
    logServerError('[Admin] archiveProductAction failed:', error);
    return { ok: false, error: 'Unable to archive product. Please try again.' };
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

    const [source] = await db
      .select()
      .from(products)
      .where(eq(products.id, parsedId.data))
      .limit(1);

    if (!source) {
      throw new Error('PRODUCT_NOT_FOUND');
    }

    const sourceVariants = await db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, source.id))
      .orderBy(asc(productVariants.position));

    const suffix = Math.random().toString(36).slice(2, 7);
    const copySlug = `${source.slug.slice(0, 88)}-copy-${suffix}`;
    const createdId = randomUUID();
    const statements: [BatchItem<'pg'>, ...BatchItem<'pg'>[]] = [
      db.insert(products).values({
        id: createdId,
        slug: copySlug,
        title: `${source.title.slice(0, 110)} (Copy)`,
        subtitle: source.subtitle,
        descriptionHtml: source.descriptionHtml,
        applicationText: source.applicationText,
        careText: source.careText,
        notesTop: source.notesTop,
        notesHeart: source.notesHeart,
        notesBase: source.notesBase,
        distillation: source.distillation,
        longevity: source.longevity,
        sillage: source.sillage,
        origin: source.origin,
        purity: source.purity,
        basePrice: source.basePrice,
        currency: source.currency,
        status: 'draft',
        category: source.category,
        badge: source.badge,
        featured: false,
        showCompositionPyramid: source.showCompositionPyramid,
        fragranceSlots: source.fragranceSlots,
      }),
    ];

    if (sourceVariants.length > 0) {
      statements.push(
        db.insert(productVariants).values(
          sourceVariants.map((variant, idx) => ({
            productId: createdId,
            name: variant.name,
            value: variant.value,
            sku: variant.sku ? `${variant.sku}-${suffix}` : '',
            price: variant.price,
            compareAtPrice: variant.compareAtPrice,
            stock: variant.stock,
            position: idx,
          }))
        )
      );
    }

    statements.push(
      db.insert(auditLogs).values({
        adminEmail: admin.email,
        action: 'duplicate',
        entity: 'product',
        entityId: createdId,
        diff: { sourceId: source.id, copySlug },
        ip,
      })
    );

    await db.batch(statements);
    const result = { id: createdId };

    revalidateStorefrontAndAdmin();
    return { ok: true, data: result };
  } catch (error) {
    if (error instanceof UnauthorizedAdminError) {
      return { ok: false, error: error.message };
    }
    logServerError('[Admin] duplicateProductAction failed:', error);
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

    const nextStatus = action === 'publish' ? 'published' : 'archived';
    await db.batch([
      db
        .update(products)
        .set({ status: nextStatus, updatedAt: new Date() })
        .where(inArray(products.id, ids)),
      db.insert(auditLogs).values({
        adminEmail: admin.email,
        action: action === 'archive' ? 'bulk_archive' : 'bulk_publish',
        entity: 'product',
        entityId: ids.join(',').slice(0, 200),
        diff: { count: ids.length, action },
        ip,
      }),
    ]);

    revalidateStorefrontAndAdmin();
    return { ok: true, data: undefined };
  } catch (error) {
    if (error instanceof UnauthorizedAdminError) {
      return { ok: false, error: error.message };
    }
    logServerError('[Admin] bulkProductAction failed:', error);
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
    logServerError('[Admin] deleteOrphanBlobAction failed:', error);
    return { ok: false, error: 'Unable to remove image. Please try again.' };
  }
}

export async function saveAromaPickFragranceAction(
  _previousState: ActionResult<{ id: string; name: string }>,
  formData: FormData
): Promise<ActionResult<{ id: string; name: string }>> {
  try {
    const admin = await requireAdminSession();
    const rate = await checkRateLimit(`admin-mut:${admin.email}`, 30, 60_000);
    if (!rate.allowed) {
      return { ok: false, error: 'Too many requests. Please wait a moment.' };
    }

    const rawId = formData.get('id');
    const isEditing = rawId !== null;
    const parsedId = isEditing ? uuidParamSchema.safeParse(rawId) : null;
    if (parsedId && !parsedId.success) {
      return { ok: false, error: 'Invalid fragrance identifier.' };
    }

    const parsed = aromaPickFragranceSchema.safeParse({
      name: formData.get('name'),
      similarTo: formData.get('similarTo') ?? '',
      notes: formData.get('notes'),
      noteTags: formData.getAll('noteTags'),
      audienceCategories: formData.getAll('audienceCategories'),
      price: formData.get('price'),
    });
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

    const fragranceId = parsedId?.success ? parsedId.data : randomUUID();
    const ip = await getClientIp();
    const db = getDb();
    const values = {
      name: parsed.data.name,
      similarTo: parsed.data.similarTo,
      notes: parsed.data.notes,
      noteTags: parsed.data.noteTags,
      audienceCategories: parsed.data.audienceCategories,
      price: String(parsed.data.price),
    };

    if (isEditing) {
      const [existing] = await db
        .select({ id: aromaFragrances.id })
        .from(aromaFragrances)
        .where(eq(aromaFragrances.id, fragranceId))
        .limit(1);
      if (!existing) {
        return { ok: false, error: 'Fragrance not found.' };
      }
    }

    await db.batch([
      isEditing
        ? db
            .update(aromaFragrances)
            .set({ ...values, updatedAt: new Date() })
            .where(eq(aromaFragrances.id, fragranceId))
        : db.insert(aromaFragrances).values({ id: fragranceId, ...values }),
      db.insert(auditLogs).values({
        adminEmail: admin.email,
        action: isEditing ? 'update' : 'create',
        entity: 'aromapick_fragrance',
        entityId: fragranceId,
        diff: {
          ...values,
          noteTags: parsed.data.noteTags,
          audienceCategories: parsed.data.audienceCategories,
          price: parsed.data.price,
        },
        ip,
      }),
    ]);

    revalidatePath('/admin/fragrances');
    revalidatePath('/admin/audit');
    revalidatePath('/aromapick');
    return { ok: true, data: { id: fragranceId, name: parsed.data.name } };
  } catch (error) {
    if (error instanceof UnauthorizedAdminError) {
      return { ok: false, error: error.message };
    }
    logServerError('[Admin] saveAromaPickFragranceAction failed:', error);
    return { ok: false, error: 'Unable to save fragrance. Please try again.' };
  }
}

export async function deleteAromaPickFragranceAction(rawId: unknown): Promise<ActionResult> {
  try {
    const admin = await requireAdminSession();
    const rate = await checkRateLimit(`admin-mut:${admin.email}`, 30, 60_000);
    if (!rate.allowed) {
      return { ok: false, error: 'Too many requests. Please wait a moment.' };
    }

    const parsedId = uuidParamSchema.safeParse(rawId);
    if (!parsedId.success) {
      return { ok: false, error: 'Invalid fragrance identifier.' };
    }

    const db = getDb();
    const [existing] = await db
      .select({ id: aromaFragrances.id, name: aromaFragrances.name })
      .from(aromaFragrances)
      .where(eq(aromaFragrances.id, parsedId.data))
      .limit(1);
    if (!existing) {
      return { ok: false, error: 'Fragrance not found.' };
    }

    const ip = await getClientIp();
    await db.batch([
      db.delete(aromaFragrances).where(eq(aromaFragrances.id, parsedId.data)),
      db.insert(auditLogs).values({
        adminEmail: admin.email,
        action: 'delete',
        entity: 'aromapick_fragrance',
        entityId: parsedId.data,
        diff: { name: existing.name },
        ip,
      }),
    ]);

    revalidatePath('/admin/fragrances');
    revalidatePath('/admin/audit');
    revalidatePath('/aromapick');
    return { ok: true, data: undefined };
  } catch (error) {
    if (error instanceof UnauthorizedAdminError) {
      return { ok: false, error: error.message };
    }
    logServerError('[Admin] deleteAromaPickFragranceAction failed:', error);
    return { ok: false, error: 'Unable to delete fragrance. Please try again.' };
  }
}
