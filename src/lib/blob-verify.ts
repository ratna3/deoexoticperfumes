import 'server-only';
import { del } from '@vercel/blob';
import { detectImageMimeFromMagicBytes } from '@/src/lib/validation/blob';
import { isValidBlobUrl } from '@/src/lib/validation/product';
import { getBlobReadWriteToken } from '@/src/lib/blob-token';
import { logServerError } from '@/src/lib/server-errors';

export async function verifyBlobImageMagicBytes(url: string): Promise<boolean> {
  if (!isValidBlobUrl(url)) {
    return false;
  }

  try {
    const response = await fetch(url, {
      headers: { Range: 'bytes=0-63' },
      cache: 'no-store',
    });

    if (!response.ok) {
      console.error('[Blob] Image signature check returned a non-success status:', response.status);
      return false;
    }

    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer.slice(0, 64));
    const detected = detectImageMimeFromMagicBytes(bytes);

    if (!detected) {
      await safeDeleteBlobs([url]);
      return false;
    }

    return true;
  } catch (error) {
    logServerError('[Blob] Image signature verification failed:', error);
    return false;
  }
}

export async function safeDeleteBlobs(urls: string[]): Promise<void> {
  const validUrls = urls.filter((u) => isValidBlobUrl(u));
  if (validUrls.length === 0) return;

  try {
    const token = getBlobReadWriteToken();
    await del(validUrls, token ? { token } : {});
  } catch (error) {
    logServerError('[Blob] Failed to delete one or more blobs:', error);
  }
}
