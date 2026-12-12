import 'server-only';
import { z } from 'zod';
import { getDatabaseUrl } from './db/connection-url';
import { getBlobReadWriteToken } from './lib/blob-token';

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL or DEO_DATABASE_URL is required'),
  NEON_PROJECT_ID: z.string().min(1, 'NEON_PROJECT_ID is required').optional(),
  AUTH_SECRET: z.string().min(16, 'AUTH_SECRET must be at least 16 characters'),
  AUTH_URL: z.string().url('AUTH_URL must be a valid URL').optional(),
  AUTH_TRUST_HOST: z.string().optional(),
  AUTH_GOOGLE_ID: z.string().min(1, 'AUTH_GOOGLE_ID is required'),
  AUTH_GOOGLE_SECRET: z.string().min(1, 'AUTH_GOOGLE_SECRET is required'),
  ADMIN_EMAILS: z.string().min(1, 'ADMIN_EMAILS is required'),
  BLOB_READ_WRITE_TOKEN: z
    .string()
    .min(1, 'EXOTIC_READ_WRITE_TOKEN or BLOB_READ_WRITE_TOKEN is required'),
  UPSTASH_REDIS_REST_URL: z.string().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = serverEnvSchema.safeParse({
    DATABASE_URL: getDatabaseUrl(),
    NEON_PROJECT_ID: process.env.NEON_PROJECT_ID,
    AUTH_SECRET: process.env.AUTH_SECRET,
    AUTH_URL: process.env.AUTH_URL || undefined,
    AUTH_TRUST_HOST: process.env.AUTH_TRUST_HOST,
    AUTH_GOOGLE_ID: process.env.AUTH_GOOGLE_ID,
    AUTH_GOOGLE_SECRET: process.env.AUTH_GOOGLE_SECRET,
    ADMIN_EMAILS: process.env.ADMIN_EMAILS,
    BLOB_READ_WRITE_TOKEN: getBlobReadWriteToken(),
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
  });

  if (!parsed.success) {
    const missingOrInvalid = parsed.error.issues.map((issue) => issue.path.join('.')).filter(Boolean);
    throw new Error(
      `Missing or invalid server environment variables: ${Array.from(new Set(missingOrInvalid)).join(', ')}`
    );
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function getAdminEmailAllowlist(): Set<string> {
  const raw = process.env.ADMIN_EMAILS ?? '';
  const emails = raw
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entry));
  return new Set(emails);
}
