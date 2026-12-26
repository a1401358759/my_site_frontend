import { marked } from 'marked';
import { markedHighlight } from 'marked-highlight';
import hljs from 'highlight.js/lib/common';

marked.setOptions({
  breaks: true,
  gfm: true,
});

marked.use(
  markedHighlight({
    langPrefix: 'hljs language-',
    highlight(code, lang) {
      if (lang && hljs.getLanguage(lang)) {
        return hljs.highlight(code, { language: lang }).value;
      }
      return hljs.highlightAuto(code).value;
    },
  })
);

function toPlainText(html) {
  return (html || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeHtml(text) {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncateText(text, limit) {
  const normalized = (text || '').trim();
  if (!normalized) {
    return '';
  }
  if (normalized.length <= limit) {
    return normalized;
  }
  return `${normalized.slice(0, limit)}...`;
}

const SAFE_STYLE_PROPS = new Set([
  'background-color', 'border', 'border-radius', 'box-sizing', 'color',
  'font-family', 'font-size', 'font-stretch', 'font-style', 'font-variant',
  'font-variant-caps', 'font-variant-ligatures', 'font-variant-numeric',
  'font-weight', 'height', 'line-height', 'margin', 'margin-bottom',
  'margin-top', 'max-width', 'padding', 'text-align', 'text-decoration-line',
  'text-rendering', 'vertical-align', 'white-space', 'width',
]);
const UNSAFE_STYLE_VALUE = /url\s*\(|expression\s*\(|javascript:|@import|behavior\s*:|-moz-binding|[<>]/i;
const DROP_TAGS = new Set(['script', 'iframe', 'object', 'embed', 'link', 'meta', 'base', 'form']);

function cleanStyle(value) {
  return (value || '')
    .split(';')
    .map((part) => {
      const index = part.indexOf(':');
      if (index < 0) {
        return '';
      }
      const name = part.slice(0, index).trim().toLowerCase();
      const raw = part.slice(index + 1).trim();
      if (!SAFE_STYLE_PROPS.has(name) || !raw || UNSAFE_STYLE_VALUE.test(raw)) {
        return '';
      }
      return `${name}:${raw}`;
    })
    .filter(Boolean)
    .join(';');
}

export function sanitizeHtml(html) {
  let source = html || '';
  source = source.replace(
    /<\s*(script|iframe|object|embed|link|meta|base|form)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
    '',
  );
  source = source.replace(/<\s*(script|iframe|object|embed|link|meta|base|form)\b[^>]*\/?\s*>/gi, '');
  source = source.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  source = source.replace(/\s+(href|src)\s*=\s*(['"])\s*javascript:[\s\S]*?\2/gi, '');
  source = source.replace(/\s+style\s*=\s*(['"])(.*?)\1/gi, (_, quote, value) => {
    const cleaned = cleanStyle(value);
    return cleaned ? ` style=${quote}${cleaned}${quote}` : '';
  });
  return source;
}

export function renderContentHtml(content, editor) {
  const source = content || '';
  if (Number(editor) === 2) {
    return sanitizeHtml(marked.parse(source));
  }
  return sanitizeHtml(source);
}

export function renderSummaryHtml(content, editor, limit = 320) {
  const plainText = truncateText(toPlainText(content), limit);
  return `<p>${escapeHtml(plainText || '暂无摘要')}</p>`;
}
