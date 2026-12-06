import sanitizeHtml from 'sanitize-html';

const ALLOWED_FONT_FAMILY_REGEX =
  /^(?:'?(?:Cinzel|Georgia|Playfair Display|Inter|Cormorant Garamond|serif|sans-serif|monospace)'?(?:\s*,\s*'?(?:Cinzel|Georgia|Playfair Display|Inter|Cormorant Garamond|serif|sans-serif|monospace)'?)*)$/i;

const ALLOWED_COLOR_REGEX =
  /^(?:#[0-9a-fA-F]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*(?:0|1|0?\.\d+)\s*\))$/;

export function sanitizeProductHtml(dirtyHtml: string): string {
  if (typeof dirtyHtml !== 'string' || dirtyHtml.trim().length === 0) {
    return '';
  }

  return sanitizeHtml(dirtyHtml, {
    allowedTags: [
      'p',
      'br',
      'strong',
      'b',
      'em',
      'i',
      'u',
      's',
      'strike',
      'h1',
      'h2',
      'h3',
      'h4',
      'ul',
      'ol',
      'li',
      'blockquote',
      'a',
      'span',
      'mark',
    ],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      p: ['style'],
      h1: ['style'],
      h2: ['style'],
      h3: ['style'],
      h4: ['style'],
      span: ['style'],
      mark: ['style'],
    },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowedSchemesByTag: {
      a: ['https', 'http', 'mailto'],
    },
    allowProtocolRelative: false,
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer nofollow' }, true),
    },
    allowedStyles: {
      '*': {
        'font-family': [ALLOWED_FONT_FAMILY_REGEX],
        'font-size': [/^(?:1[0-9]|[2-4][0-9]|5[0-9]|6[0-4])px$|^(?:0\.\d+|[1-3](?:\.\d+)?)(?:rem|em)$/],
        color: [ALLOWED_COLOR_REGEX],
        'background-color': [ALLOWED_COLOR_REGEX],
        'text-align': [/^(?:left|center|right|justify)$/],
      },
    },
    disallowedTagsMode: 'discard',
  });
}
