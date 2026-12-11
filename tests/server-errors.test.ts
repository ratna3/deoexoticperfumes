import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { logServerError } from '@/src/lib/server-errors';

describe('server error logging', () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;
  const originalBlobToken = process.env.BLOB_READ_WRITE_TOKEN;

  afterEach(() => {
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }
    if (originalBlobToken === undefined) {
      delete process.env.BLOB_READ_WRITE_TOKEN;
    } else {
      process.env.BLOB_READ_WRITE_TOKEN = originalBlobToken;
    }
    vi.restoreAllMocks();
  });

  it('logs nested technical causes without exposing configured secrets', () => {
    const databaseUrl = 'postgresql://test-database-url';
    const blobToken = 'blob-test-token';
    process.env.DATABASE_URL = databaseUrl;
    process.env.BLOB_READ_WRITE_TOKEN = blobToken;
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    logServerError(
      'test failure:',
      new Error(`query wrapper ${databaseUrl}`, {
        cause: new Error(`upload token ${blobToken}`),
      })
    );

    const output = JSON.stringify(log.mock.calls);
    expect(output).toContain('cause');
    expect(output).toContain('[REDACTED_DATABASE_URL]');
    expect(output).not.toContain(databaseUrl);
    expect(output).not.toContain(blobToken);
  });
});
