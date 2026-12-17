import { sql } from 'drizzle-orm';
import {
  pgTable,
  uuid,
  text,
  numeric,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
  check,
} from 'drizzle-orm/pg-core';

export type ProductFragranceSlot = {
  source: 'aromapick' | 'manual';
  manualOptions: string[];
};

export const products = pgTable(
  'products',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    subtitle: text('subtitle').notNull().default(''),
    descriptionHtml: text('description_html').notNull().default(''),
    applicationText: text('application_text').notNull().default(''),
    careText: text('care_text').notNull().default(''),
    notesTop: text('notes_top').notNull().default(''),
    notesHeart: text('notes_heart').notNull().default(''),
    notesBase: text('notes_base').notNull().default(''),
    distillation: text('distillation').notNull().default(''),
    longevity: text('longevity').notNull().default(''),
    sillage: text('sillage').notNull().default(''),
    origin: text('origin').notNull().default(''),
    purity: text('purity').notNull().default(''),
    basePrice: numeric('base_price', { precision: 12, scale: 2 }).notNull(),
    currency: text('currency').notNull().default('INR'),
    status: text('status').notNull().default('draft'),
    category: text('category').notNull().default('Attar'),
    badge: text('badge'),
    featured: boolean('featured').notNull().default(false),
    showCompositionPyramid: boolean('show_composition_pyramid').notNull().default(true),
    fragranceSlots: jsonb('fragrance_slots')
      .$type<ProductFragranceSlot[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('products_slug_uidx').on(table.slug),
    index('products_status_idx').on(table.status),
    index('products_category_idx').on(table.category),
    index('products_created_at_idx').on(table.createdAt),
    check('products_base_price_non_neg', sql`${table.basePrice} >= 0`),
    check('products_status_valid', sql`${table.status} IN ('draft', 'published', 'archived')`),
  ]
);

export const aromaFragrances = pgTable(
  'aromapick_fragrances',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    similarTo: text('similar_to'),
    notes: text('notes').notNull(),
    noteTags: text('note_tags').array().notNull().default(sql`ARRAY[]::text[]`),
    audienceCategories: text('audience_categories')
      .array()
      .notNull()
      .default(sql`ARRAY['unisex']::text[]`),
    price: numeric('price', { precision: 12, scale: 2 }).notNull().default('0'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('aromapick_fragrances_name_idx').on(table.name),
    check('aromapick_fragrances_price_non_neg', sql`${table.price} >= 0`),
    check(
      'aromapick_fragrances_audience_valid',
      sql`cardinality(${table.audienceCategories}) > 0 AND ${table.audienceCategories} <@ ARRAY['for-him', 'for-her', 'unisex', 'gourmand']::text[]`
    ),
  ]
);

export const productImages = pgTable(
  'product_images',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    blobPathname: text('blob_pathname').notNull(),
    altText: text('alt_text').notNull().default(''),
    position: integer('position').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('product_images_product_pos_idx').on(table.productId, table.position),
    check('product_images_position_non_neg', sql`${table.position} >= 0`),
  ]
);

export const productVariants = pgTable(
  'product_variants',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    value: text('value').notNull(),
    sku: text('sku').notNull().default(''),
    price: numeric('price', { precision: 12, scale: 2 }).notNull(),
    compareAtPrice: numeric('compare_at_price', { precision: 12, scale: 2 }),
    stock: integer('stock').notNull().default(0),
    position: integer('position').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('product_variants_product_pos_idx').on(table.productId, table.position),
    uniqueIndex('product_variants_product_name_value_uidx').on(
      table.productId,
      table.name,
      table.value
    ),
    check('product_variants_price_non_neg', sql`${table.price} >= 0`),
    check(
      'product_variants_compare_price_non_neg',
      sql`${table.compareAtPrice} IS NULL OR ${table.compareAtPrice} >= 0`
    ),
    check('product_variants_stock_non_neg', sql`${table.stock} >= 0`),
    check('product_variants_position_non_neg', sql`${table.position} >= 0`),
  ]
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    adminEmail: text('admin_email').notNull(),
    action: text('action').notNull(),
    entity: text('entity').notNull(),
    entityId: text('entity_id').notNull(),
    diff: jsonb('diff').$type<Record<string, unknown>>().notNull().default({}),
    ip: text('ip').notNull().default('unknown'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('audit_logs_created_at_idx').on(table.createdAt),
    index('audit_logs_entity_idx').on(table.entity, table.entityId),
    index('audit_logs_admin_email_idx').on(table.adminEmail),
  ]
);

export const orders = pgTable(
  'orders',
  {
    id: text('id').primaryKey(),
    customerName: text('customer_name').notNull(),
    customerEmail: text('customer_email').notNull(),
    accountEmail: text('account_email'),
    customerPhone: text('customer_phone'),
    shippingAddress: text('shipping_address').notNull(),
    totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
    paymentMethod: text('payment_method').notNull().default('cod'),
    status: text('status').notNull().default('Pending'),
    itemsJson: jsonb('items_json').$type<Array<Record<string, unknown>>>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('orders_account_email_created_at_idx').on(
      sql`lower(${table.accountEmail})`,
      table.createdAt
    ),
  ]
);

export type ProductRow = typeof products.$inferSelect;
export type AromaFragranceRow = typeof aromaFragrances.$inferSelect;
export type ProductImageRow = typeof productImages.$inferSelect;
export type ProductVariantRow = typeof productVariants.$inferSelect;
export type AuditLogRow = typeof auditLogs.$inferSelect;
export type OrderRow = typeof orders.$inferSelect;
