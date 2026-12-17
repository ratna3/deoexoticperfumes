'use client';

import { useState } from 'react';
import styles from '@/app/admin/admin.module.css';

interface AromaPickNoteTagsInputProps {
  error?: string;
  initialTags?: string[];
  id?: string;
}

export function AromaPickNoteTagsInput({
  error,
  initialTags = [],
  id = 'aromapick-note-tags',
}: AromaPickNoteTagsInputProps) {
  const [tags, setTags] = useState<string[]>(initialTags);
  const [draft, setDraft] = useState('');
  const [inputError, setInputError] = useState('');

  const addTags = (rawValue: string) => {
    const additions = rawValue
      .split(',')
      .map((tag) => tag.trim().replace(/\s+/g, ' '))
      .filter(Boolean);
    if (additions.length === 0) return;

    const next = new Map(tags.map((tag) => [tag.toLowerCase(), tag]));
    for (const tag of additions) {
      if (tag.length > 40) {
        setInputError('Each note must be 40 characters or fewer.');
        return;
      }
      next.set(tag.toLowerCase(), tag);
    }

    if (next.size > 30) {
      setInputError('Add no more than 30 notes.');
      return;
    }
    setTags([...next.values()]);
    setDraft('');
    setInputError('');
  };

  const addDraft = () => addTags(draft);

  return (
    <div className={styles.fieldGroup}>
      <label className={styles.fieldLabel} htmlFor={id}>
        Fragrance notes
      </label>
      <div className={styles.noteTagInputRow}>
        <input
          className={styles.input}
          id={id}
          type="text"
          value={draft}
          maxLength={200}
          placeholder="Type a note and press Enter"
          aria-invalid={Boolean(error || inputError)}
          aria-describedby={
            error || inputError ? `${id}-error` : `${id}-hint`
          }
          onChange={(event) => {
            setDraft(event.target.value);
            setInputError('');
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ',') {
              event.preventDefault();
              addDraft();
            }
          }}
          onBlur={() => {
            if (draft.trim()) addDraft();
          }}
        />
        <button className={styles.smallBtn} type="button" onClick={addDraft}>
          Add note
        </button>
      </div>
      <p className={styles.formHint} id={`${id}-hint`}>
        Add one or more searchable notes, such as rose, oud, or vanilla.
      </p>
      {tags.length > 0 && (
        <div className={styles.noteTagList} aria-label="Added fragrance notes">
          {tags.map((tag) => (
            <span className={styles.noteTag} key={tag.toLowerCase()}>
              {tag}
              <button
                type="button"
                aria-label={`Remove ${tag}`}
                onClick={() =>
                  setTags((current) =>
                    current.filter((currentTag) => currentTag.toLowerCase() !== tag.toLowerCase())
                  )
                }
              >
                ×
              </button>
              <input type="hidden" name="noteTags" value={tag} />
            </span>
          ))}
        </div>
      )}
      {(error || inputError) && (
        <span className={styles.fieldError} id={`${id}-error`}>
          {inputError || error}
        </span>
      )}
    </div>
  );
}
