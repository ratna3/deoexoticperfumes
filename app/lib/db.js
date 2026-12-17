import { randomUUID } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { and, asc, desc, eq } from 'drizzle-orm';
import * as schema from '../../src/db/schema';
import { getDatabaseUrl } from '../../src/db/connection-url';
import { sanitizeProductHtml } from '../../src/lib/sanitize';
import { logServerError } from '../../src/lib/server-errors';

let sqlClient = null;

export function getDb() {
  const databaseUrl = getDatabaseUrl();
  if (!databaseUrl) {
    throw new Error('DATABASE_URL or DEO_DATABASE_URL environment variable is not configured');
  }
  if (!sqlClient) {
    sqlClient = neon(databaseUrl);
  }
  return sqlClient;
}

function mapDbProductToStorefront(product, images, variants) {
  const orderedImages = [...images].sort((a, b) => a.position - b.position);
  const orderedVariants = [...variants].sort((a, b) => a.position - b.position);

  const primaryImage = orderedImages[0]?.url || '';
  const gallery = orderedImages.map((img) => img.url);

  const sizes = orderedVariants.map((variant) => ({
    size: variant.value,
    price: Math.round(Number(variant.price)),
    compareAtPrice: variant.compareAtPrice
      ? Math.round(Number(variant.compareAtPrice))
      : null,
    label: `${variant.value}${variant.stock === 0 ? ' (Out of Stock)' : ''}`,
    stock: variant.stock,
  }));

  const totalStock = orderedVariants.reduce(
    (sum, variant) => sum + Number(variant.stock || 0),
    0
  );
  const notes = {
    top: product.notesTop,
    heart: product.notesHeart,
    base: product.notesBase,
  };
  const hasNotes =
    product.showCompositionPyramid &&
    Object.values(notes).some((value) => value.trim().length > 0);

  return {
    id: product.slug,
    dbId: product.id,
    name: product.title,
    category: product.category,
    currency: product.currency,
    price: Math.round(Number(product.basePrice)),
    originalPrice: orderedVariants[0]?.compareAtPrice
      ? Math.round(Number(orderedVariants[0].compareAtPrice))
      : null,
    image: primaryImage,
    gallery,
    badge: product.badge || null,
    featured: Boolean(product.featured),
    inStock: totalStock > 0,
    size: sizes[0]?.size || '',
    sizes,
    tagline: product.subtitle,
    description: product.subtitle,
    descriptionHtml: sanitizeProductHtml(product.descriptionHtml || ''),
    applicationText: product.applicationText,
    careText: product.careText,
    notes: hasNotes ? notes : null,
    fragranceSlots: product.fragranceSlots || [],
    longevity: product.longevity,
    sillage: product.sillage,
    distillation: product.distillation,
    origin: product.origin,
    purity: product.purity,
    reviews: [],
  };
}

export async function getDbProducts(category = null) {
  const sql = getDb();
  try {
    const db = drizzle(sql, { schema });
    const conditions = [eq(schema.products.status, 'published')];
    if (category && category !== 'All') {
      conditions.push(eq(schema.products.category, category));
    }

    const rows = await db
      .select()
      .from(schema.products)
      .where(and(...conditions))
      .orderBy(desc(schema.products.featured), asc(schema.products.createdAt));

    return await Promise.all(
      rows.map(async (product) => {
        const [images, variants] = await Promise.all([
          db
            .select()
            .from(schema.productImages)
            .where(eq(schema.productImages.productId, product.id))
            .orderBy(asc(schema.productImages.position)),
          db
            .select()
            .from(schema.productVariants)
            .where(eq(schema.productVariants.productId, product.id))
            .orderBy(asc(schema.productVariants.position)),
        ]);
        return mapDbProductToStorefront(product, images, variants);
      })
    );
  } catch (error) {
    logServerError('[Catalog] Unable to load published products:', error);
    throw new Error('Unable to load product catalogue.');
  }
}

export async function getDbProductById(id) {
  const sql = getDb();
  try {
    const db = drizzle(sql, { schema });
    const [product] = await db
      .select()
      .from(schema.products)
      .where(and(eq(schema.products.slug, id), eq(schema.products.status, 'published')))
      .limit(1);

    if (!product) {
      return null;
    }

    const [images, variants] = await Promise.all([
      db
        .select()
        .from(schema.productImages)
        .where(eq(schema.productImages.productId, product.id))
        .orderBy(asc(schema.productImages.position)),
      db
        .select()
        .from(schema.productVariants)
        .where(eq(schema.productVariants.productId, product.id))
        .orderBy(asc(schema.productVariants.position)),
    ]);
    return mapDbProductToStorefront(product, images, variants);
  } catch (error) {
    logServerError('[Catalog] Unable to load product details:', error);
    throw new Error('Unable to load product details.');
  }
}

export async function createDbOrder(orderData) {
  const sql = getDb();

  const orderId = `DEO-${randomUUID()}`;
  await sql`
    INSERT INTO orders (id, customer_name, customer_email, account_email, customer_phone, shipping_address, total_amount, payment_method, status, items_json)
    VALUES (
      ${orderId},
      ${orderData.customerName},
      ${orderData.customerEmail},
      ${orderData.accountEmail},
      ${orderData.customerPhone || ''},
      ${orderData.shippingAddress},
      ${orderData.totalAmount},
      ${orderData.paymentMethod},
      'Pending',
      ${JSON.stringify(orderData.items)}
    )
  `;
  return { success: true, orderId };
}
