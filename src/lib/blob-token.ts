import 'server-only';

export function getBlobReadWriteToken(): string | undefined {
  return process.env.EXOTIC_READ_WRITE_TOKEN || process.env.BLOB_READ_WRITE_TOKEN;
}
