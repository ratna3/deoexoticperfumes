'use client';

import { useState, useRef } from 'react';
import Image from 'next/image';
import { upload } from '@vercel/blob/client';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  arrayMove,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { deleteOrphanBlobAction } from '@/app/admin/actions';
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_BYTES } from '@/src/lib/validation/blob';
import type { ProductImageInput } from '@/src/lib/validation/product';
import styles from '@/app/admin/admin.module.css';

interface ImageUploaderProps {
  productId?: string;
  images: ProductImageInput[];
  onChange: (next: ProductImageInput[]) => void;
}

interface UploadProgressItem {
  id: string;
  name: string;
  percent: number;
}

function SortableImageCard({
  image,
  index,
  disabled,
  onAltChange,
  onRemove,
}: {
  image: ProductImageInput;
  index: number;
  disabled: boolean;
  onAltChange: (altText: string) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: image.blobPathname,
    disabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className={styles.imageCard}>
      <div
        {...attributes}
        {...listeners}
        style={{
          position: 'relative',
          aspectRatio: '1',
          borderRadius: 4,
          overflow: 'hidden',
          cursor: 'grab',
          background: '#111',
        }}
      >
        <Image
          src={image.url}
          alt={image.altText || 'Product image'}
          fill
          sizes="170px"
          style={{ objectFit: 'cover' }}
        />
        {index === 0 && (
          <span
            style={{
              position: 'absolute',
              top: 6,
              left: 6,
              background: 'rgba(196, 132, 29, 0.92)',
              color: '#0a0a0a',
              fontSize: '0.68rem',
              fontWeight: 700,
              padding: '2px 6px',
              borderRadius: 4,
            }}
          >
            PRIMARY
          </span>
        )}
      </div>

      <input
        type="text"
        value={image.altText}
        disabled={disabled}
        onChange={(e) => onAltChange(e.target.value)}
        placeholder="Alt text (max 200 chars)"
        maxLength={200}
        className={styles.input}
        style={{ padding: '6px 8px', fontSize: '0.78rem' }}
      />

      <button
        type="button"
        disabled={disabled}
        onClick={onRemove}
        className={`${styles.smallBtn} ${styles.dangerBtn}`}
      >
        Remove
      </button>
    </div>
  );
}

export function ImageUploader({ productId, images, onChange }: ImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInProgressRef = useRef(false);
  const [uploads, setUploads] = useState<UploadProgressItem[]>([]);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    if (uploadInProgressRef.current) {
      setError('Wait for the current upload batch to finish before adding more images.');
      return;
    }
    setError('');

    const files = Array.from(fileList);
    if (images.length + files.length > 12) {
      setError('Maximum 12 images allowed per product.');
      return;
    }

    const validationErrors: string[] = [];
    const validFiles = files.filter((file) => {
      if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
        validationErrors.push(`Unsupported file type "${file.name}". Use JPEG, PNG, WebP, or AVIF.`);
        return false;
      }
      if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
        validationErrors.push(
          file.size === 0
            ? `"${file.name}" is empty. Choose another image.`
            : `"${file.name}" exceeds the 5 MB size limit.`
        );
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) {
      setError(validationErrors.join(' '));
      return;
    }

    uploadInProgressRef.current = true;
    setIsUploading(true);
    const batch = validFiles.map((file, index) => ({
      file,
      index,
      id: `${file.name}-${Date.now()}-${index}`,
    }));
    setUploads((prev) => [
      ...prev,
      ...batch.map(({ file, id }) => ({ id, name: file.name, percent: 0 })),
    ]);

    const results: Array<ProductImageInput | null> = Array(validFiles.length).fill(null);
    const uploadErrors: string[] = [];
    let nextIndex = 0;

    const uploadFile = async (file: File, uploadId: string): Promise<ProductImageInput> => {
      const blob = await upload(file.name, file, {
        access: 'public',
        handleUploadUrl: '/api/admin/blob/upload',
        clientPayload: JSON.stringify({
          productId,
          filename: file.name,
          contentType: file.type,
          size: file.size,
        }),
        onUploadProgress: ({ percentage }) => {
          setUploads((prev) =>
            prev.map((item) =>
              item.id === uploadId ? { ...item, percent: Math.round(percentage) } : item
            )
          );
        },
      });

      return {
        url: blob.url,
        blobPathname: blob.pathname,
        altText: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 200),
        position: 0,
      };
    };

    try {
      const workers = Array.from({ length: Math.min(3, batch.length) }, async () => {
        while (nextIndex < batch.length) {
          const currentIndex = nextIndex++;
          const { file, id, index } = batch[currentIndex];
          try {
            results[index] = await uploadFile(file, id);
          } catch (uploadError) {
            const uploadMessage =
              uploadError instanceof Error ? uploadError.message.toLowerCase() : '';
            const reason =
              /private store|public access/.test(uploadMessage)
                ? 'The configured Vercel Blob store is private. Product images need a public store; create or select one and update EXOTIC_READ_WRITE_TOKEN (or BLOB_READ_WRITE_TOKEN) in Vercel and .env.local.'
                : uploadError instanceof TypeError && /fetch/i.test(uploadError.message)
                ? 'Could not reach Vercel Blob. Check the connection and Blob store, then retry.'
                : 'Check the file and Vercel Blob configuration, then retry.';
            uploadErrors[index] = `${file.name}: ${reason}`;
            console.error('[Admin image upload] Upload failed', {
              fileName: file.name,
              errorType: uploadError instanceof Error ? uploadError.name : 'UnknownError',
            });
          }
        }
      });

      await Promise.all(workers);
      const successfulImages = results.filter(
        (image): image is ProductImageInput => image !== null
      );
      if (successfulImages.length > 0) {
        const nextImages = [...images, ...successfulImages].map((image, index) => ({
          ...image,
          position: index,
        }));
        onChange(nextImages);
      }

      setError(
        [...validationErrors, ...uploadErrors.filter(Boolean)].join(' ') ||
          (successfulImages.length > 0 ? '' : 'No images were uploaded. Please try again.')
      );
    } finally {
      uploadInProgressRef.current = false;
      setIsUploading(false);
      setUploads((prev) => prev.filter((item) => !batch.some((entry) => entry.id === item.id)));
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    if (isUploading) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = images.findIndex((i) => i.blobPathname === active.id);
    const newIndex = images.findIndex((i) => i.blobPathname === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(images, oldIndex, newIndex).map((img, idx) => ({
      ...img,
      position: idx,
    }));
    onChange(reordered);
  };

  const handleRemove = async (index: number) => {
    if (isUploading) return;
    const target = images[index];
    const updated = images
      .filter((_, i) => i !== index)
      .map((img, idx) => ({ ...img, position: idx }));
    onChange(updated);
    if (target && !target.id) {
      await deleteOrphanBlobAction(target.url);
    }
  };

  return (
    <div>
      <div
        className={styles.dropzone}
        role="button"
        tabIndex={isUploading ? -1 : 0}
        aria-disabled={isUploading}
        onClick={() => {
          if (!isUploading) fileInputRef.current?.click();
        }}
        onKeyDown={(event) => {
          if (!isUploading && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (!isUploading) void handleFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif"
          disabled={isUploading}
          style={{ display: 'none' }}
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <p style={{ margin: 0, fontWeight: 500 }}>
          {isUploading
            ? 'Uploading selected images…'
            : 'Click or drag product images here (JPEG, PNG, WebP, AVIF — max 5 MB each, up to 12 images)'}
        </p>
        <p style={{ margin: '6px 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
          Drag uploaded cards below to reorder. The first image is used as the primary thumbnail.
        </p>
      </div>

      {error && <p className={styles.fieldError} style={{ marginTop: 8 }}>{error}</p>}

      {uploads.map((u) => (
        <div key={u.id} style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
            <span>Uploading {u.name}</span>
            <span>{u.percent}%</span>
          </div>
          <div style={{ height: 6, background: 'var(--ground-field)', borderRadius: 4, overflow: 'hidden', marginTop: 4 }}>
            <div style={{ width: `${u.percent}%`, height: '100%', background: 'var(--accent)' }} />
          </div>
        </div>
      ))}

      {images.length > 0 && (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={images.map((i) => i.blobPathname)} strategy={rectSortingStrategy}>
            <div className={styles.imageGrid}>
              {images.map((img, idx) => (
                <SortableImageCard
                  key={img.blobPathname}
                  image={img}
                  index={idx}
                  disabled={isUploading}
                  onAltChange={(altText) => {
                    onChange(images.map((item, i) => (i === idx ? { ...item, altText } : item)));
                  }}
                  onRemove={() => void handleRemove(idx)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
