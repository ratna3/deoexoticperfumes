import 'server-only';
import { and, asc, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { getDb } from '@/src/db';
import { aromaFragrances, auditLogs, productImages, products, productVariants } from '@/src/db/schema';
import { requireAdminSession } from '@/src/lib/admin-auth';
import { auditListQuerySchema, productListQuerySchema } from '@/src/lib/validation/query';
import { uuidParamSchema } from '@/src/lib/validation/product';

export async function getAdminProductsList(rawQuery: Record<string, unknown>) {
  await requireAdminSession();

  const parsed = productListQuerySchema.safeParse(rawQuery);
  const query = parsed.success
    ? parsed.data
    : { q: '', status: 'all' as const, sort: 'newest' as const, page: 1, pageSize: 20 };

  const db = getDb();
  const conditions = [];

  if (query.status !== 'all') {
    conditions.push(eq(products.status, query.status));
  }

  if (query.q) {
    const pattern = `%${query.q}%`;
    conditions.push(or(ilike(products.title, pattern), ilike(products.slug, pattern)));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const orderBy =
    query.sort === 'oldest'
      ? asc(products.createdAt)
      : query.sort === 'title_asc'
        ? asc(products.title)
        : query.sort === 'price_asc'
          ? asc(products.basePrice)
          : query.sort === 'price_desc'
            ? desc(products.basePrice)
            : desc(products.createdAt);

  const offset = (query.page - 1) * query.pageSize;

  const [countResult, rows] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(products)
      .where(whereClause),
    db
      .select()
      .from(products)
      .where(whereClause)
      .orderBy(orderBy)
      .limit(query.pageSize)
      .offset(offset),
  ]);

  const total = countResult[0]?.count ?? 0;

  const enriched = await Promise.all(
    rows.map(async (product) => {
      const [firstImage, variantSummary] = await Promise.all([
        db
          .select({ url: productImages.url, altText: productImages.altText })
          .from(productImages)
          .where(eq(productImages.productId, product.id))
          .orderBy(asc(productImages.position))
          .limit(1),
        db
          .select({
            totalStock: sql<number>`coalesce(sum(${productVariants.stock}), 0)::int`,
            variantCount: sql<number>`count(*)::int`,
          })
          .from(productVariants)
          .where(eq(productVariants.productId, product.id)),
      ]);

      return {
        ...product,
        thumbnailUrl: firstImage[0]?.url || null,
        thumbnailAlt: firstImage[0]?.altText || product.title,
        totalStock: variantSummary[0]?.totalStock ?? 0,
        variantCount: variantSummary[0]?.variantCount ?? 0,
      };
    })
  );

  return {
    items: enriched,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    query,
  };
}

export async function getAdminProductDetail(rawId: string) {
  await requireAdminSession();

  const parsedId = uuidParamSchema.safeParse(rawId);
  if (!parsedId.success) {
    return null;
  }

  const db = getDb();
  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, parsedId.data))
    .limit(1);

  if (!product) return null;

  const [images, variants] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, product.id))
      .orderBy(asc(productImages.position)),
    db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, product.id))
      .orderBy(asc(productVariants.position)),
  ]);

  return {
    ...product,
    images,
    variants,
  };
}

export async function getAdminAuditLogs(rawQuery: Record<string, unknown>) {
  await requireAdminSession();

  const parsed = auditListQuerySchema.safeParse(rawQuery);
  const query = parsed.success
    ? parsed.data
    : { page: 1, pageSize: 25, entity: 'all' as const };

  const db = getDb();
  const whereClause =
    query.entity !== 'all' ? eq(auditLogs.entity, query.entity) : undefined;
  const offset = (query.page - 1) * query.pageSize;

  const [countResult, items] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(auditLogs)
      .where(whereClause),
    db
      .select()
      .from(auditLogs)
      .where(whereClause)
      .orderBy(desc(auditLogs.createdAt))
      .limit(query.pageSize)
      .offset(offset),
  ]);

  const total = countResult[0]?.count ?? 0;

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    query,
  };
}

export async function getAdminAromaPickFragrances() {
  await requireAdminSession();

  return getDb()
    .select({
      id: aromaFragrances.id,
      name: aromaFragrances.name,
      similarTo: aromaFragrances.similarTo,
      notes: aromaFragrances.notes,
      noteTags: aromaFragrances.noteTags,
      audienceCategories: aromaFragrances.audienceCategories,
      price: aromaFragrances.price,
      createdAt: aromaFragrances.createdAt,
    })
    .from(aromaFragrances)
    .orderBy(desc(aromaFragrances.createdAt), asc(aromaFragrances.name));
}
