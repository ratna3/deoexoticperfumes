DROP INDEX "orders_customer_email_created_at_idx";--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "account_email" text;--> statement-breakpoint
CREATE INDEX "orders_account_email_created_at_idx" ON "orders" USING btree (lower("account_email"),"created_at");