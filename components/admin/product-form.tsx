'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveProductAction } from '@/app/admin/actions';
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CURRENCIES,
  PRODUCT_STATUSES,
  productUpsertSchema,
  slugifyTitle,
  type ProductImageInput,
  type ProductVariantInput,
} from '@/src/lib/validation/product';
import type { ProductFragranceSlot } from '@/src/db/schema';
import { RichTextEditor } from './rich-text-editor';
import { ImageUploader } from './image-uploader';
import { VariantsManager } from './variants-manager';
import styles from '@/app/admin/admin.module.css';

interface InitialProductData {
  id?: string;
  title: string;
  subtitle: string;
  slug: string;
  descriptionHtml: string;
  applicationText: string;
  careText: string;
  notesTop: string;
  notesHeart: string;
  notesBase: string;
  distillation: string;
  longevity: string;
  sillage: string;
  origin: string;
  purity: string;
  basePrice: string;
  currency: (typeof PRODUCT_CURRENCIES)[number];
  status: (typeof PRODUCT_STATUSES)[number];
  category: (typeof PRODUCT_CATEGORIES)[number];
  badge: string | null;
  featured: boolean;
  showCompositionPyramid: boolean;
  fragranceSlots: ProductFragranceSlot[];
  images: ProductImageInput[];
  variants: ProductVariantInput[];
}

interface FragranceSlotDraft {
  source: ProductFragranceSlot['source'];
  manualOptionsText: string;
}

export function ProductForm({ initialData }: { initialData?: InitialProductData }) {
  const router = useRouter();
  const isEditing = Boolean(initialData?.id);

  const [title, setTitle] = useState(initialData?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialData?.subtitle ?? '');
  const [slug, setSlug] = useState(initialData?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(isEditing);
  const [descriptionHtml, setDescriptionHtml] = useState(initialData?.descriptionHtml ?? '');
  const [applicationText, setApplicationText] = useState(initialData?.applicationText ?? '');
  const [careText, setCareText] = useState(initialData?.careText ?? '');
  const [notesTop, setNotesTop] = useState(initialData?.notesTop ?? '');
  const [notesHeart, setNotesHeart] = useState(initialData?.notesHeart ?? '');
  const [notesBase, setNotesBase] = useState(initialData?.notesBase ?? '');
  const [distillation, setDistillation] = useState(initialData?.distillation ?? '');
  const [longevity, setLongevity] = useState(initialData?.longevity ?? '');
  const [sillage, setSillage] = useState(initialData?.sillage ?? '');
  const [origin, setOrigin] = useState(initialData?.origin ?? '');
  const [purity, setPurity] = useState(initialData?.purity ?? '');
  const [basePrice, setBasePrice] = useState(initialData?.basePrice ?? '');
  const [currency, setCurrency] = useState<(typeof PRODUCT_CURRENCIES)[number]>(
    initialData?.currency ?? 'INR'
  );
  const [status, setStatus] = useState<(typeof PRODUCT_STATUSES)[number]>(
    initialData?.status ?? 'draft'
  );
  const [category, setCategory] = useState<(typeof PRODUCT_CATEGORIES)[number] | ''>(
    initialData?.category ?? ''
  );
  const [badge, setBadge] = useState(initialData?.badge ?? '');
  const [featured, setFeatured] = useState(initialData?.featured ?? false);
  const [showCompositionPyramid, setShowCompositionPyramid] = useState(
    initialData?.showCompositionPyramid ?? false
  );
  const [fragranceSlots, setFragranceSlots] = useState<FragranceSlotDraft[]>(
    initialData
      ? initialData.fragranceSlots.map((slot) => ({
          source: slot.source,
          manualOptionsText: slot.manualOptions.join('\n'),
        }))
      : [{ source: 'aromapick', manualOptionsText: '' }]
  );
  const [images, setImages] = useState<ProductImageInput[]>(initialData?.images ?? []);
  const [variants, setVariants] = useState<ProductVariantInput[]>(
    initialData?.variants ?? [
      {
        name: '',
        value: '',
        sku: '',
        price: '',
        compareAtPrice: null,
        stock: 0,
        position: 0,
      },
    ]
  );

  const [dirty, setDirty] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState('');

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const updateFragranceSlot = (index: number, patch: Partial<FragranceSlotDraft>) => {
    setFragranceSlots((current) =>
      current.map((slot, slotIndex) => (slotIndex === index ? { ...slot, ...patch } : slot))
    );
    setDirty(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const payload = {
      ...(initialData?.id ? { id: initialData.id } : {}),
      title,
      subtitle,
      slug,
      descriptionHtml,
      applicationText,
      careText,
      notesTop,
      notesHeart,
      notesBase,
      distillation,
      longevity,
      sillage,
      origin,
      purity,
      basePrice,
      currency,
      status,
      category,
      badge: badge.trim() || null,
      featured,
      showCompositionPyramid,
      fragranceSlots: fragranceSlots.map((slot) => ({
        source: slot.source,
        manualOptions:
          slot.source === 'manual'
            ? slot.manualOptionsText.split(/\r?\n/).map((option) => option.trim()).filter(Boolean)
            : [],
      })),
      images: images.map((img, idx) => ({ ...img, position: idx })),
      variants: variants.map((v, idx) => ({ ...v, position: idx })),
    };

    const clientCheck = productUpsertSchema.safeParse(payload);
    if (!clientCheck.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of clientCheck.error.issues) {
        const key = issue.path.join('.') || 'form';
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      showToast(clientCheck.error.issues[0]?.message || 'Please fix validation errors.');
      return;
    }

    setSubmitting(true);
    let result;
    try {
      result = await saveProductAction(clientCheck.data);
    } catch {
      setSubmitting(false);
      showToast('Unable to save product. Please try again.');
      return;
    }
    setSubmitting(false);

    if (!result.ok) {
      if (result.fieldErrors) setErrors(result.fieldErrors);
      showToast(result.error);
      return;
    }

    setDirty(false);
    showToast('Product saved successfully.');
    router.push(`/admin/products/${result.data.id}`);
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>{isEditing ? 'Edit Product' : 'Create Product'}</h1>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              if (!dirty || window.confirm('Discard unsaved changes?')) {
                router.push('/admin');
              }
            }}
          >
            Back to Products
          </button>
          <button type="submit" disabled={submitting} className="btn btn-primary">
            {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Product'}
          </button>
        </div>
      </div>

      <section className={styles.card} aria-labelledby="product-fragrance-slots-title">
        <h2 className={styles.sectionTitle} id="product-fragrance-slots-title">
          Fragrance selection
        </h2>
        <p className={styles.formDescription}>
          Each bottle gets its own choice. Customers select an audience first, then choose a fragrance for every bottle.
        </p>
        {fragranceSlots.length === 0 ? (
          <p className={styles.formHint}>No customer fragrance choices are configured for this product.</p>
        ) : (
          <div className={styles.fragranceSlotList}>
            {fragranceSlots.map((slot, index) => (
              <div className={styles.fragranceSlot} key={index}>
                <div className={styles.fragranceSlotHeader}>
                  <h3 className={styles.fragranceSlotTitle}>Attar {index + 1}</h3>
                  <button
                    type="button"
                    className={`${styles.smallBtn} ${styles.dangerBtn}`}
                    onClick={() => {
                      setFragranceSlots((current) => current.filter((_, slotIndex) => slotIndex !== index));
                      setDirty(true);
                    }}
                    aria-label={`Remove Attar ${index + 1}`}
                  >
                    Remove bottle
                  </button>
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor={`fragrance-source-${index}`}>
                    Fragrance source
                  </label>
                  <select
                    id={`fragrance-source-${index}`}
                    className={styles.select}
                    value={slot.source}
                    onChange={(event) =>
                      updateFragranceSlot(index, {
                        source: event.target.value as ProductFragranceSlot['source'],
                      })
                    }
                  >
                    <option value="aromapick">AromaPick catalogue</option>
                    <option value="manual">Enter fragrances manually</option>
                  </select>
                </div>
                {slot.source === 'aromapick' ? (
                  <p className={styles.formHint}>
                    Customers will see AromaPick fragrances that match the audience they select.
                  </p>
                ) : (
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor={`manual-fragrances-${index}`}>
                      Fragrance choices (one per line)
                    </label>
                    <textarea
                      id={`manual-fragrances-${index}`}
                      className={styles.input}
                      rows={3}
                      maxLength={2600}
                      value={slot.manualOptionsText}
                      aria-invalid={Boolean(errors.fragranceSlots)}
                      onChange={(event) =>
                        updateFragranceSlot(index, { manualOptionsText: event.target.value })
                      }
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        {errors.fragranceSlots && <p className={styles.fieldError}>{errors.fragranceSlots}</p>}
        <button
          type="button"
          className={styles.smallBtn}
          disabled={fragranceSlots.length >= 20}
          onClick={() => {
            setFragranceSlots((current) => [
              ...current,
              { source: 'aromapick', manualOptionsText: '' },
            ]);
            setDirty(true);
          }}
        >
          Add attar bottle
        </button>
      </section>

      <div className={styles.card}>
        <h2 style={{ fontSize: '1.1rem', marginTop: 0, marginBottom: 16 }}>Core Details</h2>
        <div className={styles.formGrid}>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="prod-title">
              Title *
            </label>
            <input
              id="prod-title"
              className={styles.input}
              value={title}
              maxLength={120}
              onChange={(e) => {
                const nextTitle = e.target.value;
                setTitle(nextTitle);
                setDirty(true);
                if (!slugTouched) {
                  setSlug(slugifyTitle(nextTitle));
                }
              }}
            />
            {errors.title && <span className={styles.fieldError}>{errors.title}</span>}
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="prod-slug">
              Slug *
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="prod-slug"
                className={styles.input}
                style={{ flex: 1 }}
                value={slug}
                maxLength={100}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase());
                  setDirty(true);
                }}
              />
              <button
                type="button"
                className={styles.smallBtn}
                onClick={() => {
                  setSlug(slugifyTitle(title));
                  setDirty(true);
                }}
              >
                Auto
              </button>
            </div>
            {errors.slug && <span className={styles.fieldError}>{errors.slug}</span>}
          </div>

          <div className={styles.fieldGroup} style={{ gridColumn: '1 / -1' }}>
            <label className={styles.fieldLabel} htmlFor="prod-subtitle">
              Subtitle
            </label>
            <input
              id="prod-subtitle"
              className={styles.input}
              value={subtitle}
              maxLength={200}
              onChange={(e) => {
                setSubtitle(e.target.value);
                setDirty(true);
              }}
            />
            {errors.subtitle && <span className={styles.fieldError}>{errors.subtitle}</span>}
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="prod-price">
              Base Price *
            </label>
            <input
              id="prod-price"
              className={styles.input}
              value={basePrice}
              onChange={(e) => {
                setBasePrice(e.target.value);
                setDirty(true);
              }}
            />
            {errors.basePrice && <span className={styles.fieldError}>{errors.basePrice}</span>}
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="prod-currency">
              Currency
            </label>
            <select
              id="prod-currency"
              className={styles.select}
              value={currency}
              onChange={(e) => {
                setCurrency(e.target.value as (typeof PRODUCT_CURRENCIES)[number]);
                setDirty(true);
              }}
            >
              {PRODUCT_CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="prod-category">
              Category
            </label>
            <select
              id="prod-category"
              className={styles.select}
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as (typeof PRODUCT_CATEGORIES)[number] | '');
                setDirty(true);
              }}
            >
              <option value="" disabled>
                Select a category
              </option>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="prod-status">
              Status
            </label>
            <select
              id="prod-status"
              className={styles.select}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as (typeof PRODUCT_STATUSES)[number]);
                setDirty(true);
              }}
            >
              {PRODUCT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="prod-badge">
              Badge (Optional)
            </label>
            <input
              id="prod-badge"
              className={styles.input}
              value={badge}
              maxLength={40}
              placeholder="e.g. Bestseller, Reserve"
              onChange={(e) => {
                setBadge(e.target.value);
                setDirty(true);
              }}
            />
          </div>

          <div className={styles.fieldGroup} style={{ justifyContent: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => {
                  setFeatured(e.target.checked);
                  setDirty(true);
                }}
              />
              <span>Featured on Storefront</span>
            </label>
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <h2 style={{ fontSize: '1.1rem', marginTop: 0, marginBottom: 16 }}>
          Description (Rich Text Editor)
        </h2>
        <RichTextEditor
          value={descriptionHtml}
          onChange={(html) => {
            setDescriptionHtml(html);
            setDirty(true);
          }}
        />
        {errors.descriptionHtml && (
          <p className={styles.fieldError} style={{ marginTop: 8 }}>
            {errors.descriptionHtml}
          </p>
        )}
      </div>

      <div className={styles.card}>
        <h2 style={{ fontSize: '1.1rem', marginTop: 0, marginBottom: 8 }}>
          Olfactory Composition Pyramid
        </h2>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: 16 }}>
          <input
            type="checkbox"
            checked={showCompositionPyramid}
            onChange={(event) => {
              setShowCompositionPyramid(event.target.checked);
              setDirty(true);
            }}
          />
          <span>Show the composition pyramid on the product page</span>
        </label>
        {showCompositionPyramid ? (
          <>
            <p style={{ marginTop: 0, marginBottom: 16, color: 'var(--ink-muted)' }}>
              Separate note names with commas. These values appear in the expandable product-page pyramid.
            </p>
            <div className={styles.formGrid}>
              {[
                { id: 'notes-top', label: 'Head notes (top)', value: notesTop, setValue: setNotesTop, error: errors.notesTop },
                { id: 'notes-heart', label: 'Heart notes (core)', value: notesHeart, setValue: setNotesHeart, error: errors.notesHeart },
                { id: 'notes-base', label: 'Base notes (grounding)', value: notesBase, setValue: setNotesBase, error: errors.notesBase },
              ].map((field) => (
                <div className={styles.fieldGroup} key={field.id}>
                  <label className={styles.fieldLabel} htmlFor={field.id}>{field.label}</label>
                  <textarea
                    id={field.id}
                    className={styles.input}
                    rows={3}
                    maxLength={300}
                    value={field.value}
                    onChange={(event) => {
                      field.setValue(event.target.value);
                      setDirty(true);
                    }}
                  />
                  {field.error && <span className={styles.fieldError}>{field.error}</span>}
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className={styles.formHint}>
            The composition pyramid is hidden from customers for this product.
          </p>
        )}
      </div>

      <div className={styles.card}>
        <h2 style={{ fontSize: '1.1rem', marginTop: 0, marginBottom: 16 }}>Wear Profile</h2>
        <div className={styles.formGrid}>
          {[
            { id: 'prod-distillation', label: 'Distillation', value: distillation, setValue: setDistillation },
            { id: 'prod-longevity', label: 'Longevity', value: longevity, setValue: setLongevity },
            { id: 'prod-sillage', label: 'Sillage', value: sillage, setValue: setSillage },
            { id: 'prod-origin', label: 'Origin', value: origin, setValue: setOrigin },
            { id: 'prod-purity', label: 'Purity statement', value: purity, setValue: setPurity },
          ].map((field) => (
            <div className={styles.fieldGroup} key={field.id}>
              <label className={styles.fieldLabel} htmlFor={field.id}>{field.label}</label>
              <input
                id={field.id}
                className={styles.input}
                maxLength={160}
                value={field.value}
                onChange={(event) => {
                  field.setValue(event.target.value);
                  setDirty(true);
                }}
              />
              {errors[field.id.replace('prod-', '')] && (
                <span className={styles.fieldError}>{errors[field.id.replace('prod-', '')]}</span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className={styles.card}>
        <h2 style={{ fontSize: '1.1rem', marginTop: 0, marginBottom: 16 }}>Application & Care</h2>
        <div className={styles.formGrid}>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="prod-application">Application ritual</label>
            <textarea
              id="prod-application"
              className={styles.input}
              rows={4}
              maxLength={5000}
              value={applicationText}
              onChange={(event) => {
                setApplicationText(event.target.value);
                setDirty(true);
              }}
            />
            {errors.applicationText && <span className={styles.fieldError}>{errors.applicationText}</span>}
          </div>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="prod-care">Packaging & care</label>
            <textarea
              id="prod-care"
              className={styles.input}
              rows={4}
              maxLength={5000}
              value={careText}
              onChange={(event) => {
                setCareText(event.target.value);
                setDirty(true);
              }}
            />
            {errors.careText && <span className={styles.fieldError}>{errors.careText}</span>}
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <h2 style={{ fontSize: '1.1rem', marginTop: 0, marginBottom: 16 }}>
          Product Images (Vercel Blob)
        </h2>
        <ImageUploader
          productId={initialData?.id}
          images={images}
          onChange={(next) => {
            setImages(next);
            setDirty(true);
          }}
        />
      </div>

      <div className={styles.card}>
        <h2 style={{ fontSize: '1.1rem', marginTop: 0, marginBottom: 16 }}>Variants</h2>
        <VariantsManager
          variants={variants}
          onChange={(next) => {
            setVariants(next);
            setDirty(true);
          }}
        />
      </div>

      {toast && <div className={styles.toast}>{toast}</div>}
    </form>
  );
}
