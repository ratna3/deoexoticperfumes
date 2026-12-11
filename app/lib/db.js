import { randomUUID } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { and, asc, desc, eq } from 'drizzle-orm';
import * as schema from '../../src/db/schema';
import { getDatabaseUrl } from '../../src/db/connection-url';
import { sanitizeProductHtml } from '../../src/lib/sanitize';
import { logServerError } from '../../src/lib/server-errors';
import { products as fallbackProducts } from '../data/products';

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

function mapDbProductToStorefront(product, images, variants, fallbackMatch) {
  const orderedImages = [...images].sort((a, b) => a.position - b.position);
  const orderedVariants = [...variants].sort((a, b) => a.position - b.position);

  const primaryImage =
    orderedImages[0]?.url || fallbackMatch?.image || '/images/Royal-bottle.png';
  const gallery =
    orderedImages.length > 0
      ? orderedImages.map((img) => img.url)
      : fallbackMatch?.gallery || [primaryImage];

  const sizes =
    orderedVariants.length > 0
      ? orderedVariants.map((v) => ({
          size: v.value,
          price: Math.round(Number(v.price)),
          label: `${v.value}${v.stock === 0 ? ' (Out of Stock)' : ''}`,
          stock: v.stock,
        }))
      : fallbackMatch?.sizes || [];

  const totalStock =
    orderedVariants.length > 0
      ? orderedVariants.reduce((sum, v) => sum + Number(v.stock || 0), 0)
      : fallbackMatch?.inStock === false
        ? 0
        : 10;

  return {
    id: product.slug,
    dbId: product.id,
    name: product.title,
    category: product.category || fallbackMatch?.category || 'Attar',
    price: Math.round(Number(product.basePrice)),
    originalPrice: orderedVariants[0]?.compareAtPrice
      ? Math.round(Number(orderedVariants[0].compareAtPrice))
      : fallbackMatch?.originalPrice || null,
    image: primaryImage,
    gallery,
    badge: product.badge || null,
    featured: Boolean(product.featured),
    inStock: totalStock > 0,
    size: sizes[0]?.size || fallbackMatch?.size || '12ml',
    sizes,
    tagline: product.subtitle || fallbackMatch?.tagline || '',
    description: fallbackMatch?.description || product.subtitle || '',
    descriptionHtml: sanitizeProductHtml(product.descriptionHtml || ''),
    story: fallbackMatch?.story || '',
    notes: fallbackMatch?.notes || null,
    longevity: fallbackMatch?.longevity || '14+ Hours on Skin',
    sillage: fallbackMatch?.sillage || 'Moderate to Intimate',
    distillation: fallbackMatch?.distillation || 'Traditional Deg-Bhapka',
    origin: fallbackMatch?.origin || 'Kannauj, India',
    alcoholFree: true,
    reviews: fallbackMatch?.reviews || [],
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
        const fallbackMatch = fallbackProducts.find((p) => p.id === product.slug);
        return mapDbProductToStorefront(product, images, variants, fallbackMatch);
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
    const fallbackMatch = fallbackProducts.find((p) => p.id === product.slug);
    return mapDbProductToStorefront(product, images, variants, fallbackMatch);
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
