import { defineConfig } from 'drizzle-kit';
import { loadEnvConfig } from '@next/env';
import { getDatabaseUrl } from './src/db/connection-url';

loadEnvConfig(process.cwd());

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: getDatabaseUrl() || '',
  },
  strict: true,
  verbose: true,
});
