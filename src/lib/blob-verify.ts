import 'server-only';
import { del } from '@vercel/blob';
import { detectImageMimeFromMagicBytes } from '@/src/lib/validation/blob';
import { isValidBlobUrl } from '@/src/lib/validation/product';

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
  } catch {
    return false;
  }
}

export async function safeDeleteBlobs(urls: string[]): Promise<void> {
  const validUrls = urls.filter((u) => isValidBlobUrl(u));
  if (validUrls.length === 0) return;

  try {
    await del(validUrls);
  } catch (error) {
    console.warn('[Blob] Failed to delete one or more blobs:', error instanceof Error ? error.message : 'unknown');
  }
}
