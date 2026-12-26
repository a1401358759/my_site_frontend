import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchArticleDetail } from '../api/blog';
import CommentsSection from '../components/CommentsSection';
import SidebarSection from '../components/SidebarSection';
import SiteFooter from '../components/SiteFooter';
import SiteHeader from '../components/SiteHeader';
import { renderContentHtml } from '../utils/markdown';
import { DEFAULT_DESCRIPTION, firstImageFromHtml, textFromHtml, truncateDescription, useSeo } from '../utils/seo';


function slugifyHeading(text, index) {
  const normalized = (text || '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\-_]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized || `section-${index + 1}`;
}

function buildContentWithToc(rawHtml) {
  if (!rawHtml) {
    return { html: '', tocItems: [] };
  }
  if (typeof window === 'undefined') {
    return { html: rawHtml, tocItems: [] };
  }

  const parser = new window.DOMParser();
  const doc = parser.parseFromString(`<div id="article-content-root">${rawHtml}</div>`, 'text/html');
  const root = doc.getElementById('article-content-root');

  if (!root) {
    return { html: rawHtml, tocItems: [] };
  }

  const headings = Array.from(root.querySelectorAll('h1, h2, h3, h4, h5, h6'));
  const minLevel = headings.reduce((min, heading) => Math.min(min, Number(heading.tagName.slice(1))), 6);
  const idSet = new Set();
  const tocItems = headings.map((heading, index) => {
    const rawLevel = Number(heading.tagName.slice(1));
    const level = rawLevel - minLevel + 1;
    const text = (heading.textContent || '').trim() || `标题 ${index + 1}`;
    let baseId = (heading.getAttribute('id') || '').trim() || slugifyHeading(text, index);
    let nextId = baseId;
    let suffix = 1;
    while (idSet.has(nextId)) {
      suffix += 1;
      nextId = `${baseId}-${suffix}`;
    }
    idSet.add(nextId);
    heading.setAttribute('id', nextId);

    return {
      id: nextId,
      text,
      level,
    };
  });

  return {
    html: root.innerHTML,
    tocItems,
  };
}

function ArticlePage() {
  const { articleId } = useParams();
  const commentTarget = `/articles/${articleId}`;
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [readProgress, setReadProgress] = useState(0);
  const [showBackTop, setShowBackTop] = useState(false);
  const [activeTocId, setActiveTocId] = useState('');
  const [lightboxSrc, setLightboxSrc] = useState('');
  const [rewardOpen, setRewardOpen] = useState(false);
  const articleBodyRef = useRef(null);
  const shareRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchArticleDetail(articleId);
        if (active) {
          setPayload(data);
        }
      } catch (exp) {
        if (active) {
          setError(exp.message || '文章加载失败');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadDetail();
    return () => {
      active = false;
    };
  }, [articleId]);

  const article = payload?.article;
  const renderedHtml = article ? renderContentHtml(article.content, article.editor) : '';
  const { html: contentHtml, tocItems } = useMemo(
    () => buildContentWithToc(renderedHtml),
    [renderedHtml]
  );

  useSeo({
    title: article?.title || '文章详情',
    description: article
      ? truncateDescription(textFromHtml(contentHtml)) || DEFAULT_DESCRIPTION
      : DEFAULT_DESCRIPTION,
    path: `/articles/${articleId}`,
    type: article ? 'article' : 'website',
    image: firstImageFromHtml(contentHtml) || undefined,
  });

  const articleBodyElement = useMemo(
    () => (
      <div
        className="article-body"
        ref={articleBodyRef}
        dangerouslySetInnerHTML={{ __html: contentHtml }}
      />
    ),
    [contentHtml]
  );

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setReadProgress(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0);
      setShowBackTop(window.scrollY > 480);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [contentHtml]);

  useEffect(() => {
    if (!tocItems.length) {
      setActiveTocId('');
      return undefined;
    }
    const headings = tocItems.map((item) => document.getElementById(item.id)).filter(Boolean);
    if (!headings.length || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          setActiveTocId(visible[0].target.id);
        }
      },
      { rootMargin: '-96px 0px -70% 0px', threshold: 0 }
    );
    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [tocItems]);

  useEffect(() => {
    const root = articleBodyRef.current;
    if (!root) {
      return undefined;
    }
    const controller = new AbortController();

    root.querySelectorAll('pre').forEach((pre) => {
      if (pre.parentElement && pre.parentElement.classList.contains('code-block-wrap')) {
        return;
      }
      const wrapper = document.createElement('div');
      wrapper.className = 'code-block-wrap';
      pre.parentNode.insertBefore(wrapper, pre);

      const head = document.createElement('div');
      head.className = 'code-block-head';
      const codeEl = pre.querySelector('code');
      const match = codeEl ? (codeEl.className || '').match(/language-([\w+#.-]+)/i) : null;
      const lang = document.createElement('span');
      lang.className = 'code-lang';
      lang.textContent = match ? match[1].toUpperCase() : 'CODE';
      head.appendChild(lang);
      wrapper.appendChild(head);
      wrapper.appendChild(pre);

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'code-copy-btn';
      button.textContent = '复制';
      button.addEventListener(
        'click',
        async () => {
          const code = (pre.innerText || '').replace(/\n$/, '');
          let copied = false;
          if (navigator.clipboard && window.isSecureContext) {
            try {
              await navigator.clipboard.writeText(code);
              copied = true;
            } catch {
              copied = false;
            }
          }
          if (!copied) {
            const textarea = document.createElement('textarea');
            textarea.value = code;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            try {
              document.execCommand('copy');
              copied = true;
            } catch {
              copied = false;
            }
            document.body.removeChild(textarea);
          }
          button.textContent = copied ? '已复制' : '复制失败';
          window.setTimeout(() => {
            button.textContent = '复制';
          }, 1500);
        },
        { signal: controller.signal }
      );
      head.appendChild(button);
    });

    root.querySelectorAll('img').forEach((img) => {
      img.classList.add('zoomable');
      img.addEventListener(
        'click',
        () => setLightboxSrc(img.currentSrc || img.src),
        { signal: controller.signal }
      );
    });

    return () => controller.abort();
  }, [contentHtml]);

  useEffect(() => {
    if (!lightboxSrc && !rewardOpen) {
      return undefined;
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setLightboxSrc('');
        setRewardOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [lightboxSrc, rewardOpen]);

  useEffect(() => {
    const container = shareRef.current;
    if (!article || !container) {
      return undefined;
    }
    let cancelled = false;
    const renderShare = () => {
      if (cancelled || !window.socialShare) {
        return;
      }
      container.innerHTML = '';
      const el = document.createElement('div');
      el.className = 'social-share';
      container.appendChild(el);
      const description = (article.content || '')
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 100);
      window.socialShare(el, {
        title: article.title,
        description,
        url: window.location.href,
        wechatQrcodeTitle: '微信扫一扫：分享',
        wechatQrcodeHelper: '<p>微信里点“发现”，扫一下</p><p>二维码便可将本文分享至朋友圈。</p>',
        disabled: ['google', 'facebook', 'twitter'],
      });
    };

    if (window.socialShare) {
      renderShare();
      return () => {
        cancelled = true;
      };
    }

    let script = document.querySelector('script[data-share-plugin]');
    if (!script) {
      script = document.createElement('script');
      script.src = '/plugins/share/js/social-share.min.js';
      script.dataset.sharePlugin = '1';
      document.body.appendChild(script);
    }
    script.addEventListener('load', renderShare);
    return () => {
      cancelled = true;
      script.removeEventListener('load', renderShare);
    };
  }, [article?.blog_id]);

  return (
    <div className="page-shell page-shell--detail">
      <div className="reading-progress" style={{ width: `${readProgress}%` }} aria-hidden="true" />
      <SiteHeader rightText="文章详情" />

      {loading && <p className="state-tip">正在加载文章...</p>}
      {error && !loading && <p className="state-tip state-tip--error">{error}</p>}

      {!loading && !error && article && (
        <main className="detail-layout">
          <section className="detail-main">
            <article className="detail-card">
              <p className="detail-time">
                发表时间：{article.publish_time} · 更新于 {article.last_update}
              </p>
              <h1>{article.title}</h1>
              <div className="detail-author">
                <span>{article.author.name}</span> ·{' '}
                <Link
                  className="detail-taxonomy-link"
                  to={`/?classification=${encodeURIComponent(article.classification.name)}`}
                >
                  {article.classification.name}
                </Link>{' '}
                · <span>{article.count} 阅读</span> ·{' '}
                <span>约 {article.read_minutes || 1} 分钟</span>
              </div>
              <div className="chip-row">
                {article.tags.map((item) => (
                  <Link
                    key={item.id}
                    className="chip"
                    to={`/?tag=${encodeURIComponent(item.name)}`}
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
              {articleBodyElement}
            </article>

            <section className="panel detail-tail">
              <div className="article-neighbor">
                <p>
                  <span>上一篇：</span>
                  {payload.previous_article ? (
                    <Link to={`/articles/${payload.previous_article.blog_id}`}>{payload.previous_article.title}</Link>
                  ) : (
                    <span>没有上一篇</span>
                  )}
                </p>
                <p>
                  <span>下一篇：</span>
                  {payload.next_article ? (
                    <Link to={`/articles/${payload.next_article.blog_id}`}>{payload.next_article.title}</Link>
                  ) : (
                    <span>没有下一篇</span>
                  )}
                </p>
              </div>
            </section>

            <section className="panel article-actions-panel">
              <div className="article-share" ref={shareRef} aria-label="分享文章" />
              <button type="button" className="reward-button" onClick={() => setRewardOpen(true)}>
                打赏
              </button>
            </section>

            <CommentsSection target={commentTarget} />
          </section>

          <aside className="sidebar">
            <SidebarSection title="文章目录">
              {tocItems.length > 0 ? (
                <ul className="toc-list">
                  {tocItems.map((item) => (
                    <li
                      key={item.id}
                      className={`level-${Math.min(item.level, 4)} ${activeTocId === item.id ? 'is-active' : ''}`.trim()}
                    >
                      <a href={`#${item.id}`}>{item.text}</a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>当前文章暂无目录。</p>
              )}
            </SidebarSection>

            <SidebarSection title="友情提醒">
              <p>
                {payload.not_update_days >= 180
                  ? `本文最后更新于 ${payload.not_update_days} 天前，文中信息可能已发生变化，请谨慎使用。`
                  : '这篇文章仍保持较新的更新频率。'}
              </p>
            </SidebarSection>

            <SidebarSection title="相关文章">
              {(payload.related_articles || []).length > 0 ? (
                <ul className="simple-list">
                  {(payload.related_articles || []).map((item) => (
                    <li key={item.blog_id}>
                      <Link to={`/articles/${item.blog_id}`}>{item.title}</Link>
                      <span className="simple-list__meta">
                        {item.classification} · {item.publish_time}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>暂无相关文章。</p>
              )}
            </SidebarSection>
          </aside>
        </main>
      )}

      {rewardOpen && (
        <div
          className="reward-modal"
          role="dialog"
          aria-modal="true"
          aria-label="打赏"
          onClick={() => setRewardOpen(false)}
        >
          <div className="reward-dialog" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="reward-close"
              aria-label="关闭打赏弹窗"
              onClick={() => setRewardOpen(false)}
            >
              ×
            </button>
            <h3>感谢您的支持</h3>
            <div className="reward-qrs">
              <figure>
                <img
                  src="https://img.yangsihan.com/2019_02_11_1709097461.png"
                  alt="微信收款码"
                  loading="lazy"
                />
                <figcaption>微信</figcaption>
              </figure>
              <figure>
                <img
                  src="https://img.yangsihan.com/2019_02_11_1710581136.png"
                  alt="支付宝收款码"
                  loading="lazy"
                />
                <figcaption>支付宝</figcaption>
              </figure>
            </div>
          </div>
        </div>
      )}

      {showBackTop && (
        <button
          type="button"
          className="back-to-top"
          aria-label="返回顶部"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          ↑
        </button>
      )}

      {lightboxSrc && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="图片预览" onClick={() => setLightboxSrc('')}>
          <button type="button" className="lightbox__close" aria-label="关闭预览" onClick={() => setLightboxSrc('')}>
            ×
          </button>
          <img src={lightboxSrc} alt="" onClick={(event) => event.stopPropagation()} />
        </div>
      )}

      <SiteFooter />
    </div>
  );
}

export default ArticlePage;
