import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');

describe('styles', () => {
  it('uses the warm paper palette in light and dark themes', () => {
    expect(css).toMatch(/--paper:\s*#FAF8F4/);
    expect(css).toMatch(/--ink:\s*#1F2933/);
    expect(css).toMatch(/html\[data-theme='dark'\][\s\S]*--paper:\s*#1E1E1E/);
    expect(css).toMatch(/html\[data-theme='dark'\][\s\S]*--code-bg:\s*#25282C/);
  });

  it('does not import remote web fonts', () => {
    expect(css).not.toMatch(/fonts\.googleapis\.com/);
    expect(css).not.toMatch(/@import\s+url\(['"]https?:\/\//);
  });

  it('uses local system font stacks', () => {
    expect(css).toMatch(/--body-font:\s*'PingFang SC'/);
    expect(css).toMatch(/--mono-font:\s*'SFMono-Regular'/);
  });
});
