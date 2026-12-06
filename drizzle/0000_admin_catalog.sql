CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS "products" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" text NOT NULL,
  "title" text NOT NULL,
  "subtitle" text DEFAULT '' NOT NULL,
  "description_html" text DEFAULT '' NOT NULL,
  "base_price" numeric(12, 2) NOT NULL,
  "currency" text DEFAULT 'INR' NOT NULL,
  "status" text DEFAULT 'draft' NOT NULL,
  "category" text DEFAULT 'Attar' NOT NULL,
  "badge" text,
  "featured" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "products_base_price_non_neg" CHECK ("base_price" >= 0),
  CONSTRAINT "products_status_valid" CHECK ("status" IN ('draft', 'published', 'archived'))
);

CREATE UNIQUE INDEX IF NOT EXISTS "products_slug_uidx" ON "products" USING btree ("slug");
CREATE INDEX IF NOT EXISTS "products_status_idx" ON "products" USING btree ("status");
CREATE INDEX IF NOT EXISTS "products_category_idx" ON "products" USING btree ("category");
CREATE INDEX IF NOT EXISTS "products_created_at_idx" ON "products" USING btree ("created_at");

CREATE TABLE IF NOT EXISTS "product_images" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "url" text NOT NULL,
  "blob_pathname" text NOT NULL,
  "alt_text" text DEFAULT '' NOT NULL,
  "position" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "product_images_position_non_neg" CHECK ("position" >= 0)
);

CREATE INDEX IF NOT EXISTS "product_images_product_pos_idx" ON "product_images" USING btree ("product_id", "position");

CREATE TABLE IF NOT EXISTS "product_variants" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "value" text NOT NULL,
  "sku" text DEFAULT '' NOT NULL,
  "price" numeric(12, 2) NOT NULL,
  "compare_at_price" numeric(12, 2),
  "stock" integer DEFAULT 0 NOT NULL,
  "position" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "product_variants_price_non_neg" CHECK ("price" >= 0),
  CONSTRAINT "product_variants_compare_price_non_neg" CHECK ("compare_at_price" IS NULL OR "compare_at_price" >= 0),
  CONSTRAINT "product_variants_stock_non_neg" CHECK ("stock" >= 0),
  CONSTRAINT "product_variants_position_non_neg" CHECK ("position" >= 0)
);

CREATE INDEX IF NOT EXISTS "product_variants_product_pos_idx" ON "product_variants" USING btree ("product_id", "position");
CREATE UNIQUE INDEX IF NOT EXISTS "product_variants_product_name_value_uidx" ON "product_variants" USING btree ("product_id", "name", "value");

CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "admin_email" text NOT NULL,
  "action" text NOT NULL,
  "entity" text NOT NULL,
  "entity_id" text NOT NULL,
  "diff" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "ip" text DEFAULT 'unknown' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "audit_logs_created_at_idx" ON "audit_logs" USING btree ("created_at");
CREATE INDEX IF NOT EXISTS "audit_logs_entity_idx" ON "audit_logs" USING btree ("entity", "entity_id");
CREATE INDEX IF NOT EXISTS "audit_logs_admin_email_idx" ON "audit_logs" USING btree ("admin_email");
