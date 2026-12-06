'use client';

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
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { productVariantInputSchema, type ProductVariantInput } from '@/src/lib/validation/product';
import styles from '@/app/admin/admin.module.css';

interface VariantsManagerProps {
  variants: ProductVariantInput[];
  onChange: (next: ProductVariantInput[]) => void;
}

function SortableVariantRow({
  variant,
  index,
  rowId,
  onUpdate,
  onRemove,
}: {
  variant: ProductVariantInput;
  index: number;
  rowId: string;
  onUpdate: (patch: Partial<ProductVariantInput>) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: rowId });
  const validation = productVariantInputSchema.safeParse({ ...variant, position: index });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        padding: 12,
        border: '1px solid var(--border)',
        borderRadius: 6,
        background: 'var(--ground-field)',
        marginBottom: 10,
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '32px repeat(6, minmax(0, 1fr)) auto',
          gap: 8,
          alignItems: 'center',
        }}
      >
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="Drag variant to reorder"
          className={styles.smallBtn}
          style={{ cursor: 'grab', padding: '6px 8px' }}
        >
          ⋮⋮
        </button>

        <input
          type="text"
          value={variant.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          placeholder="Name (e.g. Size)"
          className={styles.input}
        />
        <input
          type="text"
          value={variant.value}
          onChange={(e) => onUpdate({ value: e.target.value })}
          placeholder="Value (e.g. 12ml)"
          className={styles.input}
        />
        <input
          type="text"
          value={variant.sku}
          onChange={(e) => onUpdate({ sku: e.target.value })}
          placeholder="SKU"
          className={styles.input}
        />
        <input
          type="text"
          value={variant.price}
          onChange={(e) => onUpdate({ price: e.target.value })}
          placeholder="Price (999.00)"
          className={styles.input}
        />
        <input
          type="text"
          value={variant.compareAtPrice ?? ''}
          onChange={(e) => onUpdate({ compareAtPrice: e.target.value || null })}
          placeholder="Compare at"
          className={styles.input}
        />
        <input
          type="number"
          min={0}
          max={1000000}
          value={variant.stock}
          onChange={(e) => onUpdate({ stock: Number(e.target.value || 0) })}
          placeholder="Stock"
          className={styles.input}
        />

        <button
          type="button"
          onClick={onRemove}
          className={`${styles.smallBtn} ${styles.dangerBtn}`}
        >
          Delete
        </button>
      </div>

      {!validation.success && (
        <p className={styles.fieldError} style={{ marginTop: 6, marginBottom: 0 }}>
          {validation.error.issues[0]?.message}
        </p>
      )}
    </div>
  );
}

export function VariantsManager({ variants, onChange }: VariantsManagerProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const addVariant = () => {
    if (variants.length >= 100) return;
    onChange([
      ...variants,
      {
        name: 'Size',
        value: `${(variants.length + 1) * 3}ml`,
        sku: '',
        price: '999.00',
        compareAtPrice: null,
        stock: 25,
        position: variants.length,
      },
    ]);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = Number(String(active.id).replace('variant-', ''));
    const newIndex = Number(String(over.id).replace('variant-', ''));
    if (Number.isNaN(oldIndex) || Number.isNaN(newIndex)) return;

    const reordered = arrayMove(variants, oldIndex, newIndex).map((v, idx) => ({
      ...v,
      position: idx,
    }));
    onChange(reordered);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--ink-soft)' }}>
          {variants.length} variant(s) configured (drag ⋮⋮ to reorder)
        </span>
        <button type="button" onClick={addVariant} className={styles.smallBtn}>
          + Add Variant
        </button>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext
          items={variants.map((_, i) => `variant-${i}`)}
          strategy={verticalListSortingStrategy}
        >
          {variants.map((variant, idx) => (
            <SortableVariantRow
              key={`variant-${idx}`}
              rowId={`variant-${idx}`}
              variant={variant}
              index={idx}
              onUpdate={(patch) => {
                onChange(
                  variants.map((item, i) => (i === idx ? { ...item, ...patch, position: i } : item))
                );
              }}
              onRemove={() => {
                onChange(
                  variants
                    .filter((_, i) => i !== idx)
                    .map((item, i) => ({ ...item, position: i }))
                );
              }}
            />
          ))}
        </SortableContext>
      </DndContext>
    </div>
  );
}
