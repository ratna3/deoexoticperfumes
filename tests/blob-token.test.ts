import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { getBlobReadWriteToken } from '@/src/lib/blob-token';

describe('getBlobReadWriteToken', () => {
  const originalExoticToken = process.env.EXOTIC_READ_WRITE_TOKEN;
  const originalVercelToken = process.env.BLOB_READ_WRITE_TOKEN;

  afterEach(() => {
    if (originalExoticToken === undefined) {
      delete process.env.EXOTIC_READ_WRITE_TOKEN;
    } else {
      process.env.EXOTIC_READ_WRITE_TOKEN = originalExoticToken;
    }

    if (originalVercelToken === undefined) {
      delete process.env.BLOB_READ_WRITE_TOKEN;
    } else {
      process.env.BLOB_READ_WRITE_TOKEN = originalVercelToken;
    }
  });

  it('prefers the project-specific token when both names are configured', () => {
    process.env.EXOTIC_READ_WRITE_TOKEN = 'custom-token';
    process.env.BLOB_READ_WRITE_TOKEN = 'vercel-token';

    expect(getBlobReadWriteToken()).toBe('custom-token');
  });

  it('supports the standard Vercel token name as a fallback', () => {
    delete process.env.EXOTIC_READ_WRITE_TOKEN;
    process.env.BLOB_READ_WRITE_TOKEN = 'vercel-token';

    expect(getBlobReadWriteToken()).toBe('vercel-token');
  });
});
