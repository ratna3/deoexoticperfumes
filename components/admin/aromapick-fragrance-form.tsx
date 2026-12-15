'use client';

import { useActionState } from 'react';
import { saveAromaPickFragranceAction } from '@/app/admin/actions';
import { AROMAPICK_AUDIENCES } from '@/src/lib/aromapick-constants';
import type { ActionResult } from '@/app/admin/actions';
import { AromaPickNoteTagsInput } from '@/components/admin/aromapick-note-tags-input';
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
        Set its audience, price, and searchable notes. Images are not needed.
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
          <label className={styles.fieldLabel} htmlFor="aromapick-price">
            Price (INR)
          </label>
          <input
            className={styles.input}
            id="aromapick-price"
            name="price"
            type="number"
            min="1"
            max="1000000"
            step="1"
            required
            aria-invalid={Boolean(fieldErrors?.price)}
            aria-describedby={fieldErrors?.price ? 'aromapick-price-error' : undefined}
          />
          {fieldErrors?.price && (
            <span className={styles.fieldError} id="aromapick-price-error">
              {fieldErrors.price}
            </span>
          )}
        </div>

        <fieldset className={styles.audienceFieldset}>
          <legend className={styles.fieldLabel}>Suitable for</legend>
          <p className={styles.formHint}>Choose one or more audiences for this fragrance.</p>
          <div className={styles.audienceOptions}>
            {AROMAPICK_AUDIENCES.map((audience) => (
              <label className={styles.audienceOption} key={audience.value}>
                <input
                  type="checkbox"
                  name="audienceCategories"
                  value={audience.value}
                  defaultChecked={audience.value === 'unisex'}
                />
                <span>{audience.label}</span>
              </label>
            ))}
          </div>
          {fieldErrors?.audienceCategories && (
            <span className={styles.fieldError}>{fieldErrors.audienceCategories}</span>
          )}
        </fieldset>

        <AromaPickNoteTagsInput error={fieldErrors?.noteTags} />

        <div className={styles.fieldGroup} style={{ gridColumn: '1 / -1' }}>
          <label className={styles.fieldLabel} htmlFor="aromapick-notes">
            Additional fragrance description <span>(optional)</span>
          </label>
          <textarea
            className={`${styles.input} ${styles.fragranceNotesInput}`}
            id="aromapick-notes"
            name="notes"
            rows={3}
            maxLength={2000}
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
