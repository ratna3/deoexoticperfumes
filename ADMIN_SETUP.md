# Deo Exotic Admin Dashboard Setup Guide

## 1. Required Environment Variables

Set these in `.env.local` for local development and in **Vercel Dashboard -> Project Settings -> Environment Variables** for production. Never commit `.env.local`.

| Variable | Local Value | Production (Vercel) Value |
| --- | --- | --- |
| `DATABASE_URL` | Pooled Neon connection string (`?sslmode=require`) | Pooled Neon connection string (`?sslmode=require`) |
| `NEON_PROJECT_ID` | Your Neon project ID | Your Neon project ID |
| `AUTH_SECRET` | Random 32+ byte secret (`openssl rand -base64 32`) | Random 32+ byte secret |
| `AUTH_URL` | `http://localhost:3000` (or unset) | `https://deoexoticperfumes.vercel.app` |
| `AUTH_TRUST_HOST` | `true` | `true` |
| `AUTH_GOOGLE_ID` | Google OAuth Client ID | Google OAuth Client ID |
| `AUTH_GOOGLE_SECRET` | Google OAuth Client Secret | Google OAuth Client Secret |
| `ADMIN_EMAILS` | Comma-separated allowlisted Gmail addresses | Comma-separated allowlisted Gmail addresses |
| `EXOTIC_READ_WRITE_TOKEN` or `BLOB_READ_WRITE_TOKEN` | Vercel Blob RW token | Vercel Blob RW token |

Optional rate limiting (falls back to in-memory limiter if omitted):
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

## 2. Google Cloud Console OAuth Setup

1. Open Google Cloud Console -> **APIs & Services -> Credentials**.
2. Edit your OAuth 2.0 Client ID (Web application).
3. Add **Authorized JavaScript origins**:
   - `http://localhost:3000`
   - `https://deoexoticperfumes.vercel.app`
4. Add **Authorized redirect URIs**:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://deoexoticperfumes.vercel.app/api/auth/callback/google`

The Google sign-in button is available in the storefront header and on `/admin/login`. Any Google account with a verified email can sign in; addresses in `ADMIN_EMAILS` receive admin access, and other accounts can view orders placed while signed in with that Google address. Register the callback URI for each environment's `AUTH_URL`.

## 3. Neon Database Migration & Seed

Run Drizzle migrations against your Neon database:

```bash
npm run db:migrate
```

The AromaPick fragrance catalog uses the `aromapick_fragrances` table. Admins can add
fragrance names, optional similar-to names, audience categories, rupee prices, searchable
note topics, and an optional description at `/admin/fragrances`; entries appear on the
public `/aromapick` page. Customers can combine matching notes, then choose Normal Attar
Packing (₹100) or Box it Up for exactly 2, 5, or 10 fragrances (₹999, ₹2,000, or ₹5,000
packaging fee, added to the selected fragrance prices). Run the migration before using
these fields.

Optionally import the existing static storefront products into Neon (idempotent):

```bash
npx tsx scripts/migrate-static-products.ts
```

## 4. Vercel Blob Setup

1. In Vercel Dashboard -> **Storage -> Create Database -> Blob**.
2. Connect the public Blob store to the `deoexoticperfumes` project.
3. Set its read-write token as `EXOTIC_READ_WRITE_TOKEN` in Vercel and `.env.local`. The standard `BLOB_READ_WRITE_TOKEN` name is also supported.
4. Redeploy the Vercel project after saving all environment variables.

## 5. Security Checklist

- `.env.local` is ignored by `.gitignore` and blocked by `.git/hooks/pre-commit` (`npm run check:secrets`).
- Google OAuth only; `ADMIN_EMAILS` allowlist + `email_verified === true` enforced on every request.
- `/admin` and `/api/admin` return `noindex` and `Cache-Control: no-store`, and are excluded from `robots.txt` and `sitemap.xml`.
- All Server Actions & Route Handlers validate inputs with Zod `.strict()` schemas before touching DB/Blob.
- Client-uploaded Blob images undergo magic-byte signature verification server-side (`jpeg`, `png`, `webp`, `avif`; SVG rejected).
- Rich-text HTML is sanitized on write and on storefront render with a strict allowlist.
