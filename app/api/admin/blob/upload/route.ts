import { NextResponse } from 'next/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { requireAdminSession, UnauthorizedAdminError } from '@/src/lib/admin-auth';
import { checkRateLimit } from '@/src/lib/rate-limit';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  blobClientPayloadSchema,
} from '@/src/lib/validation/blob';
import { verifyBlobImageMagicBytes } from '@/src/lib/blob-verify';
import { getBlobReadWriteToken } from '@/src/lib/blob-token';
import { logServerError } from '@/src/lib/server-errors';

export async function POST(request: Request): Promise<NextResponse> {
  let admin: Awaited<ReturnType<typeof requireAdminSession>>;
  try {
    admin = await requireAdminSession();
  } catch (error) {
    if (error instanceof UnauthorizedAdminError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    logServerError('[Admin] Blob upload authentication failed:', error);
    return NextResponse.json({ error: 'Unable to verify admin access' }, { status: 500 });
  }

  const blobToken = getBlobReadWriteToken();
  if (!blobToken) {
    return NextResponse.json(
      { error: 'Image uploads are not configured. Connect a Vercel Blob store to this project.' },
      { status: 503 }
    );
  }

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: 'Invalid upload request' }, { status: 400 });
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      token: blobToken,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        const rate = await checkRateLimit(`blob:${admin.email}`, 40, 60_000);
        if (!rate.allowed) {
          throw new UnauthorizedAdminError('Too many upload requests. Please wait.', 403);
        }

        let rawPayload: unknown = {};
        try {
          rawPayload = clientPayload ? JSON.parse(clientPayload) : {};
        } catch {
          throw new Error('Invalid upload metadata');
        }

        const parsed = blobClientPayloadSchema.safeParse(rawPayload);
        if (!parsed.success) {
          throw new Error('Invalid image file metadata');
        }

        return {
          allowedContentTypes: [...ALLOWED_IMAGE_MIME_TYPES],
          maximumSizeInBytes: MAX_IMAGE_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({
            adminEmail: admin.email,
            expectedMime: parsed.data.contentType,
          }),
        };
      },
      onUploadCompleted: async ({ blob }) => {
        const isValidImage = await verifyBlobImageMagicBytes(blob.url);
        if (!isValidImage) {
          throw new Error('Uploaded file failed image signature verification');
        }
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    if (error instanceof UnauthorizedAdminError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    logServerError('[Admin] Blob upload failed:', error);
    return NextResponse.json(
      { error: 'Unable to process image upload' },
      { status: 400 }
    );
  }
}
