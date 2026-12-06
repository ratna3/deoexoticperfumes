'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  bulkProductAction,
  deleteProductAction,
  duplicateProductAction,
} from '@/app/admin/actions';
import styles from '@/app/admin/admin.module.css';

interface ProductListItem {
  id: string;
  slug: string;
  title: string;
  basePrice: string;
  currency: string;
  status: string;
  thumbnailUrl: string | null;
  thumbnailAlt: string;
  totalStock: number;
  variantCount: number;
}

interface ProductsTableProps {
  initialItems: ProductListItem[];
  total: number;
  page: number;
  totalPages: number;
  initialQuery: {
    q: string;
    status: string;
    sort: string;
  };
}

export function ProductsTable({
  initialItems,
  total,
  page,
  totalPages,
  initialQuery,
}: ProductsTableProps) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState(initialQuery.q);
  const [statusFilter, setStatusFilter] = useState(initialQuery.status);
  const [sort, setSort] = useState(initialQuery.sort);
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    confirmText: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [typedConfirm, setTypedConfirm] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const applyFilters = (nextPage = 1, nextStatus = statusFilter, nextSort = sort, nextQ = search) => {
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set('q', nextQ.trim());
    if (nextStatus !== 'all') params.set('status', nextStatus);
    if (nextSort !== 'newest') params.set('sort', nextSort);
    if (nextPage > 1) params.set('page', String(nextPage));
    router.push(`/admin${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const toggleAll = () => {
    if (selectedIds.length === items.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((i) => i.id));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleDuplicate = async (id: string) => {
    const res = await duplicateProductAction(id);
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    showToast('Product duplicated as draft.');
    router.refresh();
  };

  const handleDelete = (item: ProductListItem) => {
    setTypedConfirm('');
    setConfirmModal({
      title: `Delete "${item.title}"`,
      message: 'This permanently deletes the product, all variants, and all Vercel Blob images. Type DELETE to confirm.',
      confirmText: 'DELETE',
      onConfirm: async () => {
        const snapshot = items;
        setItems((prev) => prev.filter((p) => p.id !== item.id));
        const res = await deleteProductAction(item.id);
        if (!res.ok) {
          setItems(snapshot);
          showToast(res.error);
          return;
        }
        showToast('Product deleted.');
        router.refresh();
      },
    });
  };

  const handleBulk = (action: 'publish' | 'archive' | 'delete') => {
    if (selectedIds.length === 0) return;
    const ids = [...selectedIds];
    setTypedConfirm('');
    setConfirmModal({
      title: `Bulk ${action} (${ids.length} products)`,
      message:
        action === 'delete'
          ? 'This permanently deletes all selected products and their Blob images. Type DELETE to confirm.'
          : `Type CONFIRM to ${action} ${ids.length} selected product(s).`,
      confirmText: action === 'delete' ? 'DELETE' : 'CONFIRM',
      onConfirm: async () => {
        const snapshot = items;
        if (action === 'delete') {
          setItems((prev) => prev.filter((p) => !ids.includes(p.id)));
        } else {
          const nextStatus = action === 'publish' ? 'published' : 'archived';
          setItems((prev) =>
            prev.map((p) => (ids.includes(p.id) ? { ...p, status: nextStatus } : p))
          );
        }
        setSelectedIds([]);
        const res = await bulkProductAction({ ids, action });
        if (!res.ok) {
          setItems(snapshot);
          showToast(res.error);
          return;
        }
        showToast(`Bulk ${action} completed.`);
        router.refresh();
      },
    });
  };

  return (
    <>
      <div className={styles.card}>
        <form
          className={styles.toolbar}
          onSubmit={(e) => {
            e.preventDefault();
            applyFilters(1);
          }}
        >
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or slug..."
            className={styles.input}
            style={{ minWidth: 220, flex: 1 }}
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              applyFilters(1, e.target.value, sort, search);
            }}
            className={styles.select}
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              applyFilters(1, statusFilter, e.target.value, search);
            }}
            className={styles.select}
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="title_asc">Title A–Z</option>
            <option value="price_asc">Price Low–High</option>
            <option value="price_desc">Price High–Low</option>
          </select>
          <button type="submit" className={styles.smallBtn}>
            Search
          </button>
        </form>

        {selectedIds.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              marginBottom: 14,
              padding: '10px 12px',
              background: 'rgba(196, 132, 29, 0.1)',
              borderRadius: 6,
            }}
          >
            <span style={{ fontSize: '0.85rem' }}>{selectedIds.length} selected</span>
            <button type="button" className={styles.smallBtn} onClick={() => handleBulk('publish')}>
              Bulk Publish
            </button>
            <button type="button" className={styles.smallBtn} onClick={() => handleBulk('archive')}>
              Bulk Archive
            </button>
            <button
              type="button"
              className={`${styles.smallBtn} ${styles.dangerBtn}`}
              onClick={() => handleBulk('delete')}
            >
              Bulk Delete
            </button>
          </div>
        )}

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    checked={items.length > 0 && selectedIds.length === items.length}
                    onChange={toggleAll}
                    aria-label="Select all products"
                  />
                </th>
                <th>Product</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--ink-muted)' }}>
                    No products found.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.id)}
                        onChange={() => toggleOne(item.id)}
                        aria-label={`Select ${item.title}`}
                      />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {item.thumbnailUrl ? (
                          <Image
                            src={item.thumbnailUrl}
                            alt={item.thumbnailAlt}
                            width={48}
                            height={48}
                            className={styles.thumb}
                          />
                        ) : (
                          <div className={styles.thumb} />
                        )}
                        <div>
                          <div style={{ fontWeight: 500 }}>{item.title}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                            /{item.slug}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {item.currency} {item.basePrice}
                    </td>
                    <td>
                      {item.totalStock} ({item.variantCount} var)
                    </td>
                    <td>
                      <span
                        className={`${styles.badge} ${
                          item.status === 'published'
                            ? styles.badgePublished
                            : item.status === 'archived'
                              ? styles.badgeArchived
                              : styles.badgeDraft
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <div className={styles.rowActions}>
                        <Link href={`/admin/products/${item.id}`} className={styles.smallBtn}>
                          Edit
                        </Link>
                        <button
                          type="button"
                          className={styles.smallBtn}
                          onClick={() => void handleDuplicate(item.id)}
                        >
                          Duplicate
                        </button>
                        <button
                          type="button"
                          className={`${styles.smallBtn} ${styles.dangerBtn}`}
                          onClick={() => handleDelete(item)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 16,
            fontSize: '0.82rem',
            color: 'var(--ink-muted)',
          }}
        >
          <span>
            Showing page {page} of {totalPages} ({total} total)
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={styles.smallBtn}
              disabled={page <= 1}
              onClick={() => applyFilters(page - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className={styles.smallBtn}
              disabled={page >= totalPages}
              onClick={() => applyFilters(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {confirmModal && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalCard} role="dialog" aria-modal="true">
            <h3 style={{ marginTop: 0 }}>{confirmModal.title}</h3>
            <p style={{ color: 'var(--ink-soft)', fontSize: '0.9rem', lineHeight: 1.5 }}>
              {confirmModal.message}
            </p>
            <input
              type="text"
              value={typedConfirm}
              onChange={(e) => setTypedConfirm(e.target.value)}
              placeholder={`Type ${confirmModal.confirmText}`}
              className={styles.input}
              style={{ width: '100%', marginBottom: 16 }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className={styles.smallBtn}
                onClick={() => setConfirmModal(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={typedConfirm !== confirmModal.confirmText}
                className={`${styles.smallBtn} ${styles.dangerBtn}`}
                onClick={async () => {
                  const fn = confirmModal.onConfirm;
                  setConfirmModal(null);
                  await fn();
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={styles.toast}>{toast}</div>}
    </>
  );
}
