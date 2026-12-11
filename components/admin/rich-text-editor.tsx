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
import { PRODUCT_FONT_FAMILY_OPTIONS } from '@/src/lib/product-fonts';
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

const FONT_SIZES = [
  '12px',
  '14px',
  '16px',
  '18px',
  '20px',
  '22px',
  '24px',
  '28px',
  '32px',
  '36px',
  '42px',
  '48px',
];

export function RichTextEditor({ value, onChange }: RichTextEditorProps) {
  const [, setToolbarVersion] = useState(0);
  const refreshToolbar = () => setToolbarVersion((version) => version + 1);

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
      refreshToolbar();
    },
    onSelectionUpdate: refreshToolbar,
  });

  if (!editor) {
    return <div className={styles.editorSurface}>Loading editor...</div>;
  }

  const selectedFontFamily = editor.getAttributes('textStyle').fontFamily || '';
  const selectedFontSize = editor.getAttributes('textStyle').fontSize || '';
  const selectedBlock = editor.isActive('heading', { level: 1 })
    ? 'heading-1'
    : editor.isActive('heading', { level: 2 })
      ? 'heading-2'
      : editor.isActive('heading', { level: 3 })
        ? 'heading-3'
        : 'paragraph';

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

  const toggleButtonClass = (active: boolean) =>
    `${styles.editorBtn} ${active ? styles.editorBtnActive : ''}`;

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
      <div className={styles.editorToolbar} role="toolbar" aria-label="Product description formatting">
        <div className={styles.editorToolbarGroup}>
          <select
            aria-label="Font family"
            title="Font family"
            className={styles.select}
            value={selectedFontFamily}
            onChange={(event) => {
              const family = event.target.value;
              if (!family) editor.chain().focus().unsetFontFamily().run();
              else editor.chain().focus().setFontFamily(family).run();
            }}
          >
            {PRODUCT_FONT_FAMILY_OPTIONS.map((font) => (
              <option key={font.label} value={font.value}>
                {font.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Font size"
            title="Font size"
            className={styles.select}
            value={selectedFontSize}
            onChange={(event) => {
              const size = event.target.value;
              if (!size) {
                editor
                  .chain()
                  .focus()
                  .setMark('textStyle', { fontSize: null })
                  .removeEmptyTextStyle()
                  .run();
              } else {
                editor.chain().focus().setMark('textStyle', { fontSize: size }).run();
              }
            }}
          >
            <option value="">Size</option>
            {FONT_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>

          <select
            aria-label="Paragraph style"
            title="Paragraph style"
            className={styles.select}
            value={selectedBlock}
            onChange={(event) => {
              const style = event.target.value;
              if (style === 'paragraph') editor.chain().focus().setParagraph().run();
              else {
                const level = Number(style.slice(-1)) as 1 | 2 | 3;
                editor.chain().focus().setHeading({ level }).run();
              }
            }}
          >
            <option value="paragraph">Normal text</option>
            <option value="heading-1">Heading 1</option>
            <option value="heading-2">Heading 2</option>
            <option value="heading-3">Heading 3</option>
          </select>
        </div>

        <div className={styles.editorToolbarGroup} aria-label="Text formatting">
          <button
            type="button"
            aria-label="Bold"
            aria-pressed={editor.isActive('bold')}
            title="Bold (Ctrl+B)"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={toggleButtonClass(editor.isActive('bold'))}
          >
            <strong>B</strong>
          </button>
          <button
            type="button"
            aria-label="Italic"
            aria-pressed={editor.isActive('italic')}
            title="Italic (Ctrl+I)"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={toggleButtonClass(editor.isActive('italic'))}
          >
            <em>I</em>
          </button>
          <button
            type="button"
            aria-label="Underline"
            aria-pressed={editor.isActive('underline')}
            title="Underline (Ctrl+U)"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={toggleButtonClass(editor.isActive('underline'))}
          >
            <u>U</u>
          </button>
          <button
            type="button"
            aria-label="Strikethrough"
            aria-pressed={editor.isActive('strike')}
            title="Strikethrough"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={toggleButtonClass(editor.isActive('strike'))}
          >
            <s>S</s>
          </button>
          <label className={styles.editorColorControl} title="Text color">
            Text
            <input
              type="color"
              aria-label="Text color"
              defaultValue="#ecd9ab"
              onChange={(event) => editor.chain().focus().setColor(event.target.value).run()}
            />
          </label>
          <label className={styles.editorColorControl} title="Text highlight">
            Highlight
            <input
              type="color"
              aria-label="Highlight color"
              defaultValue="#4a3810"
              onChange={(event) =>
                editor.chain().focus().toggleHighlight({ color: event.target.value }).run()
              }
            />
          </label>
        </div>

        <div className={styles.editorToolbarGroup} aria-label="Paragraph formatting">
          {(['left', 'center', 'right', 'justify'] as const).map((alignment) => (
            <button
              key={alignment}
              type="button"
              aria-label={`Align ${alignment}`}
              aria-pressed={editor.isActive({ textAlign: alignment })}
              title={`Align ${alignment}`}
              onClick={() => editor.chain().focus().setTextAlign(alignment).run()}
              className={toggleButtonClass(editor.isActive({ textAlign: alignment }))}
            >
              {alignment === 'justify' ? 'Justify' : alignment[0].toUpperCase()}
            </button>
          ))}
          <button
            type="button"
            aria-label="Bulleted list"
            aria-pressed={editor.isActive('bulletList')}
            title="Bulleted list"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={toggleButtonClass(editor.isActive('bulletList'))}
          >
            • List
          </button>
          <button
            type="button"
            aria-label="Numbered list"
            aria-pressed={editor.isActive('orderedList')}
            title="Numbered list"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={toggleButtonClass(editor.isActive('orderedList'))}
          >
            1. List
          </button>
          <button
            type="button"
            aria-label="Quote"
            aria-pressed={editor.isActive('blockquote')}
            title="Quote"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={toggleButtonClass(editor.isActive('blockquote'))}
          >
            Quote
          </button>
          <button
            type="button"
            aria-label="Insert horizontal line"
            title="Insert horizontal line"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
            className={styles.editorBtn}
          >
            Divider
          </button>
        </div>

        <div className={styles.editorToolbarGroup}>
          <button
            type="button"
            aria-label={editor.isActive('link') ? 'Edit link' : 'Add link'}
            aria-pressed={editor.isActive('link')}
            title="Add or edit link"
            onClick={handleSetLink}
            className={toggleButtonClass(editor.isActive('link'))}
          >
            Link
          </button>
          <button
            type="button"
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            disabled={!editor.can().undo()}
            onClick={() => editor.chain().focus().undo().run()}
            className={styles.editorBtn}
          >
            Undo
          </button>
          <button
            type="button"
            aria-label="Redo"
            title="Redo (Ctrl+Y)"
            disabled={!editor.can().redo()}
            onClick={() => editor.chain().focus().redo().run()}
            className={styles.editorBtn}
          >
            Redo
          </button>
          <button
            type="button"
            aria-label="Clear formatting"
            title="Clear formatting"
            onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
            className={styles.editorBtn}
          >
            Clear
          </button>
        </div>
      </div>

      <EditorContent editor={editor} className={styles.editorSurface} />
      <p className={styles.editorHint}>
        Changes appear as you type. Select text to format it; use Ctrl+B, Ctrl+I, or Ctrl+Z for
        common shortcuts.
      </p>
    </div>
  );
}
