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
  basePrice: string;
  currency: (typeof PRODUCT_CURRENCIES)[number];
  status: (typeof PRODUCT_STATUSES)[number];
  category: (typeof PRODUCT_CATEGORIES)[number];
  badge: string | null;
  featured: boolean;
  images: ProductImageInput[];
  variants: ProductVariantInput[];
}

export function ProductForm({ initialData }: { initialData?: InitialProductData }) {
  const router = useRouter();
  const isEditing = Boolean(initialData?.id);

  const [title, setTitle] = useState(initialData?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialData?.subtitle ?? '');
  const [slug, setSlug] = useState(initialData?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(isEditing);
  const [descriptionHtml, setDescriptionHtml] = useState(initialData?.descriptionHtml ?? '');
  const [basePrice, setBasePrice] = useState(initialData?.basePrice ?? '999.00');
  const [currency, setCurrency] = useState<(typeof PRODUCT_CURRENCIES)[number]>(
    initialData?.currency ?? 'INR'
  );
  const [status, setStatus] = useState<(typeof PRODUCT_STATUSES)[number]>(
    initialData?.status ?? 'draft'
  );
  const [category, setCategory] = useState<(typeof PRODUCT_CATEGORIES)[number]>(
    initialData?.category ?? 'Attar'
  );
  const [badge, setBadge] = useState(initialData?.badge ?? '');
  const [featured, setFeatured] = useState(initialData?.featured ?? false);
  const [images, setImages] = useState<ProductImageInput[]>(initialData?.images ?? []);
  const [variants, setVariants] = useState<ProductVariantInput[]>(
    initialData?.variants ?? [
      {
        name: 'Size',
        value: '12ml',
        sku: '',
        price: '999.00',
        compareAtPrice: null,
        stock: 25,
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const payload = {
      ...(initialData?.id ? { id: initialData.id } : {}),
      title,
      subtitle,
      slug,
      descriptionHtml,
      basePrice,
      currency,
      status,
      category,
      badge: badge.trim() || null,
      featured,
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
                setCategory(e.target.value as (typeof PRODUCT_CATEGORIES)[number]);
                setDirty(true);
              }}
            >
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
