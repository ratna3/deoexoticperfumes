'use client';

import { useActionState } from 'react';
import { saveAromaPickFragranceAction } from '@/app/admin/actions';
import type { ActionResult } from '@/app/admin/actions';
import styles from '@/app/admin/admin.module.css';

const initialState: ActionResult<{ id: string; name: string }> = {
  ok: false,
  error: '',
};

export function AromaPickFragranceForm() {
  const [state, formAction, pending] = useActionState(
    saveAromaPickFragranceAction,
    initialState
  );
  const fieldErrors = state.ok ? undefined : state.fieldErrors;
  const statusMessage = state.ok
    ? `Added "${state.data.name}" to AromaPick.`
    : state.error;

  return (
    <form action={formAction} className={styles.card}>
      <h2 className={styles.sectionTitle}>Add a fragrance</h2>
      <p className={styles.formDescription}>
        Add a public AromaPick profile. Images are not needed.
      </p>

      <div className={styles.formGrid}>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor="aromapick-name">
            Fragrance name
          </label>
          <input
            className={styles.input}
            id="aromapick-name"
            name="name"
            type="text"
            maxLength={120}
            required
            aria-invalid={Boolean(fieldErrors?.name)}
            aria-describedby={fieldErrors?.name ? 'aromapick-name-error' : undefined}
          />
          {fieldErrors?.name && (
            <span className={styles.fieldError} id="aromapick-name-error">
              {fieldErrors.name}
            </span>
          )}
        </div>

        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor="aromapick-similar-to">
            Smells similar to <span>(optional)</span>
          </label>
          <input
            className={styles.input}
            id="aromapick-similar-to"
            name="similarTo"
            type="text"
            maxLength={120}
            aria-invalid={Boolean(fieldErrors?.similarTo)}
            aria-describedby={
              fieldErrors?.similarTo ? 'aromapick-similar-to-error' : undefined
            }
          />
          {fieldErrors?.similarTo && (
            <span className={styles.fieldError} id="aromapick-similar-to-error">
              {fieldErrors.similarTo}
            </span>
          )}
        </div>

        <div className={styles.fieldGroup} style={{ gridColumn: '1 / -1' }}>
          <label className={styles.fieldLabel} htmlFor="aromapick-notes">
            Fragrance notes
          </label>
          <textarea
            className={`${styles.input} ${styles.fragranceNotesInput}`}
            id="aromapick-notes"
            name="notes"
            rows={5}
            maxLength={2000}
            required
            aria-invalid={Boolean(fieldErrors?.notes)}
            aria-describedby={fieldErrors?.notes ? 'aromapick-notes-error' : undefined}
          />
          {fieldErrors?.notes && (
            <span className={styles.fieldError} id="aromapick-notes-error">
              {fieldErrors.notes}
            </span>
          )}
        </div>
      </div>

      {statusMessage && (
        <p
          className={state.ok ? styles.formSuccess : styles.formError}
          role={state.ok ? 'status' : 'alert'}
          aria-live="polite"
        >
          {statusMessage}
        </p>
      )}

      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? 'Adding fragrance...' : 'Add fragrance'}
      </button>
    </form>
  );
}
