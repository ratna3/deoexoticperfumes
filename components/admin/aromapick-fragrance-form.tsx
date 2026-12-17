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

export interface AromaPickFragranceFormData {
  id: string;
  name: string;
  similarTo: string | null;
  notes: string;
  noteTags: string[];
  audienceCategories: string[];
  price: string;
}

export function AromaPickFragranceForm({
  fragrance,
  onCancel,
}: {
  fragrance?: AromaPickFragranceFormData;
  onCancel?: () => void;
}) {
  const isEditing = Boolean(fragrance);
  const fieldPrefix = fragrance ? `aromapick-${fragrance.id}` : 'aromapick-new';
  const nameId = `${fieldPrefix}-name`;
  const similarToId = `${fieldPrefix}-similar-to`;
  const priceId = `${fieldPrefix}-price`;
  const notesId = `${fieldPrefix}-notes`;
  const noteTagsId = `${fieldPrefix}-note-tags`;
  const [state, formAction, pending] = useActionState(
    saveAromaPickFragranceAction,
    initialState
  );
  const fieldErrors = state.ok ? undefined : state.fieldErrors;
  const statusMessage = state.ok
    ? `${isEditing ? 'Updated' : 'Added'} "${state.data.name}" ${isEditing ? 'in' : 'to'} AromaPick.`
    : state.error;

  return (
    <form action={formAction} className={styles.card}>
      {fragrance && <input type="hidden" name="id" value={fragrance.id} />}
      <h2 className={styles.sectionTitle}>
        {isEditing ? `Edit ${fragrance?.name}` : 'Add a fragrance'}
      </h2>
      <p className={styles.formDescription}>
        Set its audience, price, and searchable notes. Images are not needed.
      </p>

      <div className={styles.formGrid}>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor={nameId}>
            Fragrance name
          </label>
          <input
            className={styles.input}
            id={nameId}
            name="name"
            type="text"
            maxLength={120}
            required
            defaultValue={fragrance?.name ?? ''}
            aria-invalid={Boolean(fieldErrors?.name)}
            aria-describedby={fieldErrors?.name ? `${nameId}-error` : undefined}
          />
          {fieldErrors?.name && (
            <span className={styles.fieldError} id={`${nameId}-error`}>
              {fieldErrors.name}
            </span>
          )}
        </div>

        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor={similarToId}>
            Smells similar to <span>(optional)</span>
          </label>
          <input
            className={styles.input}
            id={similarToId}
            name="similarTo"
            type="text"
            maxLength={120}
            defaultValue={fragrance?.similarTo ?? ''}
            aria-invalid={Boolean(fieldErrors?.similarTo)}
            aria-describedby={
              fieldErrors?.similarTo ? `${similarToId}-error` : undefined
            }
          />
          {fieldErrors?.similarTo && (
            <span className={styles.fieldError} id={`${similarToId}-error`}>
              {fieldErrors.similarTo}
            </span>
          )}
        </div>

        <div className={styles.fieldGroup} style={{ gridColumn: '1 / -1' }}>
          <label className={styles.fieldLabel} htmlFor={priceId}>
            Price (INR)
          </label>
          <input
            className={styles.input}
            id={priceId}
            name="price"
            type="number"
            min="1"
            max="1000000"
            step="1"
            required
            defaultValue={fragrance?.price ?? ''}
            aria-invalid={Boolean(fieldErrors?.price)}
            aria-describedby={fieldErrors?.price ? `${priceId}-error` : undefined}
          />
          {fieldErrors?.price && (
            <span className={styles.fieldError} id={`${priceId}-error`}>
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
                  defaultChecked={
                    fragrance
                      ? fragrance.audienceCategories.includes(audience.value)
                      : audience.value === 'unisex'
                  }
                />
                <span>{audience.label}</span>
              </label>
            ))}
          </div>
          {fieldErrors?.audienceCategories && (
            <span className={styles.fieldError}>{fieldErrors.audienceCategories}</span>
          )}
        </fieldset>

        <AromaPickNoteTagsInput
          error={fieldErrors?.noteTags}
          initialTags={fragrance?.noteTags}
          id={noteTagsId}
        />

        <div className={styles.fieldGroup} style={{ gridColumn: '1 / -1' }}>
          <label className={styles.fieldLabel} htmlFor={notesId}>
            Additional fragrance description <span>(optional)</span>
          </label>
          <textarea
            className={`${styles.input} ${styles.fragranceNotesInput}`}
            id={notesId}
            name="notes"
            rows={3}
            maxLength={2000}
            defaultValue={fragrance?.notes ?? ''}
            aria-invalid={Boolean(fieldErrors?.notes)}
            aria-describedby={fieldErrors?.notes ? `${notesId}-error` : undefined}
          />
          {fieldErrors?.notes && (
            <span className={styles.fieldError} id={`${notesId}-error`}>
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
        {pending
          ? isEditing
            ? 'Saving changes...'
            : 'Adding fragrance...'
          : isEditing
            ? 'Save changes'
            : 'Add fragrance'}
      </button>
      {onCancel && (
        <button type="button" className={styles.smallBtn} onClick={onCancel} disabled={pending}>
          Cancel
        </button>
      )}
    </form>
  );
}
