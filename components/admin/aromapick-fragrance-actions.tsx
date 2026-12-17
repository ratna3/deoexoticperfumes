'use client';

import { useState } from 'react';
import { deleteAromaPickFragranceAction } from '@/app/admin/actions';
import styles from '@/app/admin/admin.module.css';

export function DeleteAromaPickFragranceButton({
  id,
  name,
}: {
  id: string;
  name: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${name}" from AromaPick?`)) return;

    setPending(true);
    setError('');
    try {
      const result = await deleteAromaPickFragranceAction(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
    } catch {
      setError('Unable to delete fragrance. Please try again.');
    } finally {
      setPending(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        className={`${styles.smallBtn} ${styles.dangerBtn}`}
        disabled={pending}
        onClick={handleDelete}
      >
        {pending ? 'Deleting...' : 'Delete'}
      </button>
      {error && <p className={styles.fieldError} role="alert">{error}</p>}
    </div>
  );
}
