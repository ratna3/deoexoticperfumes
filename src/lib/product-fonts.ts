export const PRODUCT_FONT_FAMILY_OPTIONS = [
  { label: 'Default', value: '' },
  { label: 'Inter', value: 'Inter, sans-serif' },
  { label: 'Cormorant Garamond', value: 'Cormorant Garamond, Georgia, serif' },
  { label: 'Playfair Display', value: 'Playfair Display, Georgia, serif' },
  { label: 'Lora', value: 'Lora, Georgia, serif' },
  { label: 'Source Serif 4', value: 'Source Serif 4, Georgia, serif' },
  { label: 'Cinzel', value: 'Cinzel, Georgia, serif' },
  { label: 'Merriweather', value: 'Merriweather, Georgia, serif' },
  { label: 'Montserrat', value: 'Montserrat, Arial, sans-serif' },
  { label: 'Open Sans', value: 'Open Sans, Arial, sans-serif' },
  { label: 'Roboto', value: 'Roboto, Arial, sans-serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Verdana', value: 'Verdana, sans-serif' },
] as const;

const SAFE_FONT_NAMES = [
  'Cinzel',
  'Cormorant Garamond',
  'Playfair Display',
  'Lora',
  'Source Serif 4',
  'Merriweather',
  'Montserrat',
  'Open Sans',
  'Roboto',
  'Inter',
  'Georgia',
  'Arial',
  'Verdana',
  'sans-serif',
  'serif',
  'monospace',
];

const fontNamesPattern = SAFE_FONT_NAMES.map((name) =>
  name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
).join('|');
const fontFamilyPattern = `(?:${fontNamesPattern})(?:\\s*,\\s*(?:${fontNamesPattern}))*`;

export const SAFE_PRODUCT_FONT_FAMILY = new RegExp(`^${fontFamilyPattern}$`, 'i');
