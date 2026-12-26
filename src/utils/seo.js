import { useEffect } from 'react';

export const SITE_NAME = '杨学峰博客';
export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://blog.yangsihan.com').replace(/\/+$/, '');
export const DEFAULT_DESCRIPTION = '杨学峰的个人技术博客，记录 Python、Django、Linux、数据库、服务器与日常学习心得。';
export const DEFAULT_IMAGE = `${SITE_URL}/logo.png`;

function upsertMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!content) {
    if (element) {
      element.remove();
    }
    return;
  }
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function upsertLink(rel, href) {
  let element = document.head.querySelector(`link[rel="${rel}"]`);
  if (!href) {
    if (element) {
      element.remove();
    }
    return;
  }
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', rel);
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
}

export function canonicalUrl(path = '/') {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalized === '/' ? '/' : normalized}`;
}

export function truncateDescription(text, maxLength = 140) {
  const normalized = String(text || '').replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return '';
  }
  return normalized.length > maxLength ? `${normalized.slice(0, maxLength).trim()}…` : normalized;
}

export function textFromHtml(html) {
  return String(html || '')
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function firstImageFromHtml(html) {
  const match = String(html || '').match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i);
  if (!match) {
    return '';
  }
  const src = match[1];
  if (!src || src.startsWith('data:')) {
    return '';
  }
  return /^https?:\/\//i.test(src) ? src : canonicalUrl(src);
}

export function setSeo({
  title,
  description = DEFAULT_DESCRIPTION,
  path = '/',
  type = 'website',
  image = DEFAULT_IMAGE,
  noindex = false,
} = {}) {
  if (typeof document === 'undefined') {
    return;
  }
  const fullTitle = !title || title === SITE_NAME ? SITE_NAME : `${title} | ${SITE_NAME}`;
  const desc = truncateDescription(description) || DEFAULT_DESCRIPTION;
  const url = canonicalUrl(path);
  const imageUrl = image ? canonicalUrl(image) : DEFAULT_IMAGE;

  document.title = fullTitle;
  upsertMeta('name', 'description', desc);
  upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
  upsertLink('canonical', url);

  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:title', fullTitle);
  upsertMeta('property', 'og:description', desc);
  upsertMeta('property', 'og:type', type);
  upsertMeta('property', 'og:url', url);
  upsertMeta('property', 'og:image', imageUrl);

  upsertMeta('name', 'twitter:card', 'summary');
  upsertMeta('name', 'twitter:title', fullTitle);
  upsertMeta('name', 'twitter:description', desc);
  upsertMeta('name', 'twitter:image', imageUrl);
}

export function useSeo(options = {}) {
  const {
    title,
    description,
    path,
    type,
    image,
    noindex,
  } = options;
  useEffect(() => {
    setSeo({ title, description, path, type, image, noindex });
  }, [title, description, path, type, image, noindex]);
}
