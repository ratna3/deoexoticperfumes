'use client';

import { useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import LinkExtension from '@tiptap/extension-link';
import FontFamily from '@tiptap/extension-font-family';
import { Extension } from '@tiptap/core';
import styles from '@/app/admin/admin.module.css';

const FontSizeExtension = Extension.create({
  name: 'fontSize',
  addGlobalAttributes() {
    return [
      {
        types: ['textStyle'],
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element) => element.style.fontSize || null,
            renderHTML: (attributes) => {
              if (!attributes.fontSize) return {};
              return { style: `font-size: ${attributes.fontSize}` };
            },
          },
        },
      },
    ];
  },
});

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
}

const FONT_FAMILIES = [
  { label: 'Default', value: '' },
  { label: 'Cinzel', value: 'Cinzel, Georgia, serif' },
  { label: 'Playfair Display', value: 'Playfair Display, Georgia, serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Inter', value: 'Inter, sans-serif' },
];

const FONT_SIZES = ['12px', '14px', '16px', '18px', '22px', '28px', '34px'];

export function RichTextEditor({ value, onChange }: RichTextEditorProps) {
  const [previewMode, setPreviewMode] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      TextStyle,
      FontFamily,
      FontSizeExtension,
      Color,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      LinkExtension.configure({
        openOnClick: false,
        validate: (href) => /^https?:\/\//i.test(href),
      }),
    ],
    content: value,
    onUpdate: ({ editor: instance }) => {
      onChange(instance.getHTML());
    },
  });

  if (!editor) {
    return <div className={styles.editorSurface}>Loading editor...</div>;
  }

  const handleSetLink = () => {
    const previousUrl = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Enter HTTPS URL', previousUrl || 'https://');
    if (url === null) return;
    if (url.trim() === '') {
      editor.chain().focus().unsetLink().run();
      return;
    }
    if (!/^https?:\/\//i.test(url.trim())) {
      window.alert('Only http:// or https:// links are allowed.');
      return;
    }
    editor.chain().focus().setLink({ href: url.trim() }).run();
  };

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
      <div className={styles.editorToolbar}>
        <select
          aria-label="Font family"
          className={styles.select}
          style={{ padding: '4px 8px', fontSize: '0.78rem' }}
          onChange={(e) => {
            const val = e.target.value;
            if (!val) editor.chain().focus().unsetFontFamily().run();
            else editor.chain().focus().setFontFamily(val).run();
          }}
        >
          {FONT_FAMILIES.map((f) => (
            <option key={f.label} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Font size"
          className={styles.select}
          style={{ padding: '4px 8px', fontSize: '0.78rem' }}
          defaultValue=""
          onChange={(e) => {
            const size = e.target.value;
            if (!size) {
              editor.chain().focus().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run();
            } else {
              editor.chain().focus().setMark('textStyle', { fontSize: size }).run();
            }
          }}
        >
          <option value="">Size</option>
          {FONT_SIZES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`${styles.editorBtn} ${editor.isActive('bold') ? styles.editorBtnActive : ''}`}
        >
          B
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`${styles.editorBtn} ${editor.isActive('italic') ? styles.editorBtnActive : ''}`}
        >
          I
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`${styles.editorBtn} ${editor.isActive('underline') ? styles.editorBtnActive : ''}`}
        >
          U
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={`${styles.editorBtn} ${editor.isActive('strike') ? styles.editorBtnActive : ''}`}
        >
          S
        </button>

        <input
          type="color"
          aria-label="Text color"
          title="Text color"
          defaultValue="#ecd9ab"
          onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
          style={{ width: 28, height: 28, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
        />
        <input
          type="color"
          aria-label="Highlight color"
          title="Highlight color"
          defaultValue="#4a3810"
          onChange={(e) => editor.chain().focus().toggleHighlight({ color: e.target.value }).run()}
          style={{ width: 28, height: 28, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
        />

        {([1, 2, 3] as const).map((level) => (
          <button
            key={level}
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level }).run()}
            className={`${styles.editorBtn} ${editor.isActive('heading', { level }) ? styles.editorBtnActive : ''}`}
          >
            H{level}
          </button>
        ))}

        {(['left', 'center', 'right', 'justify'] as const).map((align) => (
          <button
            key={align}
            type="button"
            onClick={() => editor.chain().focus().setTextAlign(align).run()}
            className={`${styles.editorBtn} ${editor.isActive({ textAlign: align }) ? styles.editorBtnActive : ''}`}
          >
            {align[0].toUpperCase()}
          </button>
        ))}

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`${styles.editorBtn} ${editor.isActive('bulletList') ? styles.editorBtnActive : ''}`}
        >
          • List
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`${styles.editorBtn} ${editor.isActive('orderedList') ? styles.editorBtnActive : ''}`}
        >
          1. List
        </button>
        <button
          type="button"
          onClick={handleSetLink}
          className={`${styles.editorBtn} ${editor.isActive('link') ? styles.editorBtnActive : ''}`}
        >
          Link
        </button>
        <button type="button" onClick={() => editor.chain().focus().undo().run()} className={styles.editorBtn}>
          Undo
        </button>
        <button type="button" onClick={() => editor.chain().focus().redo().run()} className={styles.editorBtn}>
          Redo
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
          className={styles.editorBtn}
        >
          Clear
        </button>
        <button
          type="button"
          onClick={() => setPreviewMode((p) => !p)}
          className={`${styles.editorBtn} ${previewMode ? styles.editorBtnActive : ''}`}
        >
          {previewMode ? 'Edit' : 'Live Preview'}
        </button>
      </div>

      {previewMode ? (
        <div
          className={styles.editorSurface}
          dangerouslySetInnerHTML={{ __html: editor.getHTML() }}
        />
      ) : (
        <EditorContent editor={editor} className={styles.editorSurface} />
      )}
    </div>
  );
}
