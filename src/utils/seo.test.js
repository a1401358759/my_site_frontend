import { describe, expect, it } from 'vitest';
import { canonicalUrl, firstImageFromHtml, textFromHtml, truncateDescription } from './seo';

describe('seo helpers', () => {
  it('builds canonical urls', () => {
    expect(canonicalUrl('/')).toBe('https://blog.yangsihan.com/');
    expect(canonicalUrl('/articles/106')).toBe('https://blog.yangsihan.com/articles/106');
    expect(canonicalUrl('https://example.com/a')).toBe('https://example.com/a');
  });

  it('truncates descriptions', () => {
    expect(truncateDescription('  a   b  ')).toBe('a b');
    expect(truncateDescription('abcdefg', 3)).toBe('abc…');
  });

  it('extracts text and image from html', () => {
    const html = '<h2>标题</h2><p>正文 <code>x</code></p><img src="/uploads/a.png" alt="a">';
    expect(textFromHtml(html)).toBe('标题 正文 x');
    expect(firstImageFromHtml(html)).toBe('https://blog.yangsihan.com/uploads/a.png');
  });
});
