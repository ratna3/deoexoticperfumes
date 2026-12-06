import { loadEnvConfig } from '@next/env';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { eq } from 'drizzle-orm';
import { products as staticProducts } from '../app/data/products';
import * as schema from '../src/db/schema';

loadEnvConfig(process.cwd());

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('DATABASE_URL environment variable is required to run migration.');
    process.exit(1);
  }

  const sql = neon(databaseUrl);
  const db = drizzle(sql, { schema });

  for (const item of staticProducts) {
    const existing = await db
      .select({ id: schema.products.id })
      .from(schema.products)
      .where(eq(schema.products.slug, item.id))
      .limit(1);

    if (existing.length > 0) {
      console.log(`Skipping existing product: ${item.id}`);
      continue;
    }

    const descriptionHtml = `<p>${item.description}</p>${item.story ? `<p>${item.story}</p>` : ''}`;

    const [inserted] = await db
      .insert(schema.products)
      .values({
        slug: item.id,
        title: item.name,
        subtitle: item.tagline || '',
        descriptionHtml,
        basePrice: Number(item.price).toFixed(2),
        currency: 'INR',
        status: 'published',
        category: item.category || 'Attar',
        badge: item.badge || null,
        featured: Boolean(item.featured),
      })
      .returning({ id: schema.products.id });

    const sizes = Array.isArray(item.sizes) && item.sizes.length > 0
      ? item.sizes
      : [{ size: item.size || '12ml', price: item.price }];

    await db.insert(schema.productVariants).values(
      sizes.map((variant, index) => ({
        productId: inserted.id,
        name: 'Size',
        value: variant.size,
        sku: `DEO-${item.id.toUpperCase()}-${index + 1}`,
        price: Number(variant.price).toFixed(2),
        compareAtPrice: item.originalPrice ? Number(item.originalPrice).toFixed(2) : null,
        stock: item.inStock === false ? 0 : 25,
        position: index,
      }))
    );

    console.log(`Migrated product: ${item.id}`);
  }

  console.log('Static product migration complete.');
}

main().catch((err) => {
  console.error('Migration failed:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
