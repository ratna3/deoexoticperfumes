import { describe, expect, it } from 'vitest';
import { getDatabaseUrl } from '@/src/db/connection-url';

describe('getDatabaseUrl', () => {
  it('prefers the standard database URL when both variables are configured', () => {
    expect(
      getDatabaseUrl({
        DATABASE_URL: 'postgres://standard',
        DEO_DATABASE_URL: 'postgres://vercel',
      })
    ).toBe('postgres://standard');
  });

  it('uses the Vercel integration URL when the standard variable is absent', () => {
    expect(getDatabaseUrl({ DEO_DATABASE_URL: 'postgres://vercel' })).toBe(
      'postgres://vercel'
    );
  });

  it('returns undefined when neither URL is configured', () => {
    expect(getDatabaseUrl({})).toBeUndefined();
  });
});
