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
  onAltChange,
  onRemove,
}: {
  image: ProductImageInput;
  index: number;
  onAltChange: (altText: string) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: image.blobPathname,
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
        onChange={(e) => onAltChange(e.target.value)}
        placeholder="Alt text (max 200 chars)"
        maxLength={200}
        className={styles.input}
        style={{ padding: '6px 8px', fontSize: '0.78rem' }}
      />

      <button
        type="button"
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
  const [uploads, setUploads] = useState<UploadProgressItem[]>([]);
  const [error, setError] = useState('');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError('');

    const files = Array.from(fileList);
    if (images.length + files.length > 12) {
      setError('Maximum 12 images allowed per product.');
      return;
    }

    const nextImages = [...images];

    for (const file of files) {
      if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
        setError(`Unsupported file type "${file.name}". Use JPEG, PNG, WebP, or AVIF.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setError(`"${file.name}" exceeds the 5 MB size limit.`);
        continue;
      }

      const uploadId = `${file.name}-${Date.now()}-${Math.random()}`;
      setUploads((prev) => [...prev, { id: uploadId, name: file.name, percent: 5 }]);

      try {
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
              prev.map((u) => (u.id === uploadId ? { ...u, percent: Math.round(percentage) } : u))
            );
          },
        });

        nextImages.push({
          url: blob.url,
          blobPathname: blob.pathname,
          altText: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 200),
          position: nextImages.length,
        });
        onChange(nextImages.map((img, idx) => ({ ...img, position: idx })));
      } catch (err) {
        setError(err instanceof Error ? err.message : `Failed to upload ${file.name}`);
      } finally {
        setUploads((prev) => prev.filter((u) => u.id !== uploadId));
      }
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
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
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif"
          style={{ display: 'none' }}
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <p style={{ margin: 0, fontWeight: 500 }}>
          Click or drag product images here (JPEG, PNG, WebP, AVIF — max 5 MB, up to 12 images)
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
