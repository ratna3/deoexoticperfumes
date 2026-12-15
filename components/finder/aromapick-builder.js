'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/app/context/CartContext';
import { AROMAPICK_AUDIENCES, AROMAPICK_PACKAGING } from '@/src/lib/aromapick-constants';
import styles from './aromapick-builder.module.css';

export function AromaPickBuilder({ fragrances }) {
  const router = useRouter();
  const { addItem } = useCart();
  const [audience, setAudience] = useState('');
  const [selectedNotes, setSelectedNotes] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [packagingId, setPackagingId] = useState(AROMAPICK_PACKAGING.standard.id);
  const [submitError, setSubmitError] = useState('');

  const audienceFragrances = useMemo(
    () => fragrances.filter((fragrance) => fragrance.audienceCategories.includes(audience)),
    [fragrances, audience]
  );
  const availableNotes = useMemo(
    () => [...new Set(audienceFragrances.flatMap((fragrance) => fragrance.noteTags))].sort(),
    [audienceFragrances]
  );
  const matchingFragrances = useMemo(
    () =>
      audienceFragrances
        .filter(
          (fragrance) =>
            selectedNotes.length > 0 &&
            fragrance.noteTags.some((tag) => selectedNotes.includes(tag))
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [audienceFragrances, selectedNotes]
  );

  const selectedFragrances = fragrances.filter((fragrance) =>
    selectedIds.includes(fragrance.id)
  );
  const selectedPrice = selectedFragrances.reduce(
    (total, fragrance) => total + Number(fragrance.price),
    0
  );
  const selectedBox = AROMAPICK_PACKAGING.boxes.find((box) => box.id === packagingId);
  const packagingPrice = selectedBox?.price ?? AROMAPICK_PACKAGING.standard.price;
  const orderTotal = selectedPrice + packagingPrice;
  const hasValidBoxCount = !selectedBox || selectedIds.length === selectedBox.capacity;

  const changeAudience = (value) => {
    setAudience(value);
    setSelectedNotes([]);
    setSelectedIds([]);
    setSubmitError('');
  };

  const toggleNote = (note) => {
    setSelectedNotes((current) =>
      current.includes(note) ? current.filter((value) => value !== note) : [...current, note]
    );
    setSelectedIds([]);
    setSubmitError('');
  };

  const toggleFragrance = (id) => {
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((value) => value !== id);
      if (current.length >= 10) {
        setSubmitError('A custom AromaPick set can include up to 10 fragrances.');
        return current;
      }
      setSubmitError('');
      return [...current, id];
    });
  };

  if (fragrances.length === 0) {
    return (
      <p className={styles.emptyState}>
        Fragrance profiles are being prepared. Please check back soon.
      </p>
    );
  }

  return (
    <div className={styles.builder}>
      <section className={styles.step} aria-labelledby="aromapick-audience-heading">
        <h2 className={styles.stepTitle} id="aromapick-audience-heading">
          Who are you choosing for?
        </h2>
        <label className={styles.audienceLabel} htmlFor="aromapick-audience">
          Fragrance collection
        </label>
        <select
          className={styles.audienceSelect}
          id="aromapick-audience"
          value={audience}
          onChange={(event) => changeAudience(event.target.value)}
        >
          <option value="">Choose an audience</option>
          {AROMAPICK_AUDIENCES.map((option) => (
            <option value={option.value} key={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </section>

      {audience && (
        <section className={styles.step} aria-labelledby="aromapick-notes-heading">
          <h2 className={styles.stepTitle} id="aromapick-notes-heading">
            Choose the notes you love
          </h2>
          {availableNotes.length === 0 ? (
            <p className={styles.helperText}>
              No notes have been added to this collection yet.
            </p>
          ) : (
            <>
              <p className={styles.helperText}>Choose one note or combine a few.</p>
              <div className={styles.noteOptions} aria-label="Available fragrance notes">
                {availableNotes.map((note) => {
                  const selected = selectedNotes.includes(note);
                  return (
                    <button
                      type="button"
                      className={`${styles.noteOption} ${selected ? styles.noteOptionSelected : ''}`}
                      aria-pressed={selected}
                      key={note}
                      onClick={() => toggleNote(note)}
                    >
                      {note}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}

      {selectedNotes.length > 0 && (
        <section className={styles.step} aria-labelledby="aromapick-fragrances-heading">
          <div className={styles.fragranceHeader}>
            <h2 className={styles.stepTitle} id="aromapick-fragrances-heading">
              Choose your fragrances
            </h2>
            <span className={styles.selectionCount}>{selectedIds.length} selected</span>
          </div>
          {matchingFragrances.length === 0 ? (
            <p className={styles.helperText}>No fragrances match those notes.</p>
          ) : (
            <div className={styles.fragranceList}>
              {matchingFragrances.map((fragrance) => {
                const checked = selectedIds.includes(fragrance.id);
                return (
                  <label className={styles.fragranceOption} key={fragrance.id}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFragrance(fragrance.id)}
                    />
                    <span className={styles.fragranceInfo}>
                      <span className={styles.fragranceName}>{fragrance.name}</span>
                      {fragrance.similarTo && (
                        <span className={styles.fragranceSimilar}>
                          Smells similar to {fragrance.similarTo}
                        </span>
                      )}
                      {fragrance.notes && (
                        <span className={styles.fragranceDescription}>{fragrance.notes}</span>
                      )}
                      <span className={styles.fragranceNotes}>
                        {fragrance.noteTags.join(' · ')}
                      </span>
                    </span>
                    <span className={styles.fragrancePrice}>
                      ₹{Number(fragrance.price).toLocaleString('en-IN')}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </section>
      )}

      {selectedIds.length > 0 && (
        <section className={styles.step} aria-labelledby="aromapick-packaging-heading">
          <h2 className={styles.stepTitle} id="aromapick-packaging-heading">
            Choose your packaging
          </h2>
          <div className={styles.packagingOptions}>
            <label className={styles.packagingOption}>
              <input
                type="radio"
                name="aromapick-packaging"
                value={AROMAPICK_PACKAGING.standard.id}
                checked={packagingId === AROMAPICK_PACKAGING.standard.id}
                onChange={(event) => setPackagingId(event.target.value)}
              />
              <span>
                <strong>{AROMAPICK_PACKAGING.standard.name}</strong>
                <span>₹{AROMAPICK_PACKAGING.standard.price}</span>
              </span>
            </label>
            {AROMAPICK_PACKAGING.boxes.map((box) => (
              <label className={styles.packagingOption} key={box.id}>
                <input
                  type="radio"
                  name="aromapick-packaging"
                  value={box.id}
                  checked={packagingId === box.id}
                  onChange={(event) => setPackagingId(event.target.value)}
                />
                <span>
                  <strong>{box.name}</strong>
                  <span>₹{box.price} packaging fee</span>
                </span>
              </label>
            ))}
          </div>
          {selectedBox && !hasValidBoxCount && (
            <p className={styles.validationMessage} role="status">
              Select exactly {selectedBox.capacity} fragrances to fill this box. You have{' '}
              {selectedIds.length} selected.
            </p>
          )}
        </section>
      )}

      <aside className={styles.orderSummary} aria-live="polite">
        <div className={styles.summaryLines}>
          <span>{selectedFragrances.length} fragrances</span>
          <span>₹{selectedPrice.toLocaleString('en-IN')}</span>
          <span>{selectedBox?.name ?? AROMAPICK_PACKAGING.standard.name}</span>
          <span>₹{packagingPrice.toLocaleString('en-IN')}</span>
          <strong>Total</strong>
          <strong>₹{orderTotal.toLocaleString('en-IN')}</strong>
        </div>
        <button
          className="btn btn-primary"
          type="button"
          disabled={!audience || selectedNotes.length === 0 || selectedIds.length === 0 || !hasValidBoxCount}
          onClick={() => {
            if (!audience || selectedNotes.length === 0 || selectedIds.length === 0 || !hasValidBoxCount) {
              setSubmitError(
                selectedBox && selectedIds.length !== selectedBox.capacity
                  ? `Select exactly ${selectedBox.capacity} fragrances for this box.`
                  : 'Choose who the fragrance is for, at least one note, and your fragrance selection.'
              );
              return;
            }

            addItem({
              id: `aromapick-${crypto.randomUUID()}`,
              name: `AromaPick Set (${selectedIds.length} fragrances)`,
              category:
                AROMAPICK_AUDIENCES.find((option) => option.value === audience)?.label ||
                audience,
              image: '',
              price: orderTotal,
              quantity: 1,
              isAromaPickBundle: true,
              aromaPickFragranceIds: selectedIds,
              aromaPickAudience: audience,
              aromaPickNoteTags: selectedNotes,
              aromaPickPackaging: packagingId,
              packagingTier: selectedBox?.name ?? AROMAPICK_PACKAGING.standard.name,
              curatedProducts: selectedFragrances.map((fragrance) => fragrance.name),
            });
            router.push('/checkout');
          }}
        >
          Continue to checkout
        </button>
        {submitError && (
          <p className={styles.validationMessage} role="alert">
            {submitError}
          </p>
        )}
      </aside>
    </div>
  );
}
