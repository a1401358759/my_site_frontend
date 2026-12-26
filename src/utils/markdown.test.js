import { describe, expect, it } from 'vitest';

import { renderContentHtml, renderSummaryHtml } from './markdown';

describe('renderContentHtml', () => {
  it('renders markdown content when editor is markdown', () => {
    const html = renderContentHtml('### 标题\n**加粗** 文本', 2);

    expect(html).toContain('<h3>标题</h3>');
    expect(html).toContain('<strong>加粗</strong>');
  });

  it('keeps rich text html unchanged when editor is rich text', () => {
    const html = renderContentHtml('<p><strong>富文本</strong></p>', 1);

    expect(html).toBe('<p><strong>富文本</strong></p>');
  });

  it('drops scripts and unsafe styles from rich text', () => {
    const html = renderContentHtml(
      '<p style="color:#ff0000;width:expression(alert(1))">正文</p><script>alert(1)</script>',
      1,
    );

    expect(html).toContain('color:#ff0000');
    expect(html).not.toContain('expression');
    expect(html).not.toContain('<script>');
  });

  it('adds syntax highlight classes for markdown code fence', () => {
    const html = renderContentHtml('```python\nprint("hello")\n```', 2);

    expect(html).toContain('class="hljs language-python"');
  });

  it('truncates long markdown summaries before rendering', () => {
    const longMarkdown = `## 标题\n\n${'a'.repeat(500)}`;
    const html = renderSummaryHtml(longMarkdown, 2, 120);

    expect(html).toContain('...');
    expect(html).not.toContain('a'.repeat(300));
  });
});
