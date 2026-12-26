import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchHomeFeed } from '../api/blog';
import SiteFooter from '../components/SiteFooter';
import SiteHeader from '../components/SiteHeader';
import SiteSidebar from '../components/SiteSidebar';
import { getCachedSiteStats, updateCachedSiteStats } from '../utils/siteStats';
import { renderSummaryHtml } from '../utils/markdown';

const INITIAL_QUERY = {
  page_num: 1,
  page_size: 8,
  keyword: '',
  tag: '',
  classification: '',
  year: '',
  month: '',
};

function queryFromSearchParams(searchParams) {
  return {
    ...INITIAL_QUERY,
    page_num: Number(searchParams.get('page')) || 1,
    keyword: searchParams.get('keyword') || '',
    tag: searchParams.get('tag') || '',
    classification: searchParams.get('classification') || '',
    year: searchParams.get('year') || '',
    month: searchParams.get('month') || '',
  };
}

function queryToSearchParams(query) {
  const params = {};
  if (Number(query.page_num) > 1) params.page = String(query.page_num);
  if (query.keyword) params.keyword = query.keyword;
  if (query.tag) params.tag = query.tag;
  if (query.classification) params.classification = query.classification;
  if (query.year) params.year = String(query.year);
  if (query.month) params.month = String(query.month);
  return params;
}

function isSameQuery(left, right) {
  return Object.keys(INITIAL_QUERY).every((key) => String(left[key] ?? '') === String(right[key] ?? ''));
}

function buildPageList(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);
  const pages = [];
  for (let page = start; page <= end; page += 1) {
    pages.push(page);
  }
  if (pages[0] !== 1) pages.unshift(1);
  if (pages[pages.length - 1] !== totalPages) pages.push(totalPages);
  return pages;
}

function getTerminalLines(article) {
  if (!article) {
    return [];
  }
  const text = `${article.title || ''} ${article.classification || ''}`.toLowerCase();
  if (text.includes('uv')) {
    return ['uv init demo', 'uv add requests', 'uv pip install ruff'];
  }
  if (text.includes('arch') || text.includes('linux')) {
    return ['sudo pacman -Syu', 'sudo pacman -Scc', 'yay -Scc'];
  }
  if (text.includes('django')) {
    return ['python manage.py migrate', 'python manage.py runserver'];
  }
  if (text.includes('redis')) {
    return ['redis-cli ping', 'redis-cli info memory'];
  }
  if (text.includes('go')) {
    return ['go mod init demo', 'go run .'];
  }
  if (text.includes('python')) {
    return ['python3 -m venv .venv', 'source .venv/bin/activate', 'pip install -r requirements.txt'];
  }
  return [];
}

function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(() => queryFromSearchParams(searchParams));
  const [draft, setDraft] = useState(() => queryFromSearchParams(searchParams));
  const [feed, setFeed] = useState(null);
  const [headerStats, setHeaderStats] = useState(() => getCachedSiteStats());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setDraft((prev) => ({
      ...prev,
      keyword: query.keyword,
      tag: query.tag,
      classification: query.classification,
      year: query.year,
      month: query.month,
    }));
  }, [query.keyword, query.tag, query.classification, query.year, query.month]);

  const queryKey = Object.keys(INITIAL_QUERY).map((key) => String(query[key] ?? '')).join('|');
  const searchKey = searchParams.toString();

  useEffect(() => {
    const nextParams = queryToSearchParams(query);
    if (searchParams.toString() !== new URLSearchParams(nextParams).toString()) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [queryKey]);

  useEffect(() => {
    const fromUrl = queryFromSearchParams(searchParams);
    setQuery((prev) => (isSameQuery(prev, fromUrl) ? prev : fromUrl));
  }, [searchKey]);

  useEffect(() => {
    let active = true;
    async function loadFeed() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchHomeFeed(query);
        if (active) {
          setFeed(data);
          const nextStats = updateCachedSiteStats(data?.site_stats);
          if (nextStats) setHeaderStats(nextStats);
        }
      } catch (exp) {
        if (active) setError(exp.message || '加载失败');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadFeed();
    return () => {
      active = false;
    };
  }, [queryKey]);

  const totalPages = Number(feed?.total_pages || 0);
  const pageNum = Number(query.page_num || 1);
  const pageList = useMemo(() => buildPageList(pageNum, totalPages), [pageNum, totalPages]);
  const activeArchiveLabel =
    query.year && query.month ? `${query.year}-${String(query.month).padStart(2, '0')}` : '';
  const hasActiveFilter = Boolean(
    query.keyword || query.classification || query.tag || query.year || query.month
  );
  const featured =
    !hasActiveFilter && pageNum === 1 ? (feed?.articles || [])[0] : null;
  const terminalLines = getTerminalLines(featured);
  const onKeywordChange = (event) => {
    setDraft((prev) => ({ ...prev, keyword: event.target.value }));
  };

  const onSearch = (event) => {
    event.preventDefault();
    setQuery((prev) => ({
      ...prev,
      keyword: draft.keyword,
      page_num: 1,
    }));
  };

  const onPageChange = (pageNumValue) => {
    if (pageNumValue === pageNum) return;
    setQuery((prev) => ({ ...prev, page_num: pageNumValue }));
  };

  const onQuickFilter = (field, value) => {
    setQuery((prev) => ({ ...prev, [field]: value, page_num: 1 }));
  };

  const onClearFilters = () => {
    setDraft({ ...INITIAL_QUERY });
    setQuery({ ...INITIAL_QUERY });
  };

  return (
    <div className="page-shell">
      <SiteHeader
        articleCount={headerStats?.articleCount}
        readCount={headerStats?.readCount}
      />

      {featured && (
        <section className="hero" aria-label="最新文章">
          <div className="hero-inner">
            <div className="hero-content">
              <p className="hero-kicker">最新文章 · {featured.classification}</p>
              <h1 className="hero-title">
                <Link to={`/articles/${featured.blog_id}`}>{featured.title}</Link>
              </h1>
              <p className="hero-desc">{featured.summary || '暂无摘要'}</p>
              <div className="hero-meta">
                <span>{featured.publish_time}</span>
                <span>{featured.count} 阅读</span>
                <span>约 {featured.read_minutes || 1} 分钟</span>
              </div>
              <Link className="btn-primary" to={`/articles/${featured.blog_id}`}>
                开始阅读 →
              </Link>
            </div>
            {terminalLines.length > 0 && (
              <div className="term-card" aria-hidden="true">
                <div className="term-dots">
                  <i />
                  <i />
                  <i />
                </div>
                {terminalLines.map((line) => (
                  <div key={line} className="term-line">
                    <span>$</span> {line}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <main className="home-grid">
        <section className="content-area">
          {hasActiveFilter && (
            <div className="active-filters">
              <span>当前筛选：</span>
              {query.keyword && <em>关键词「{query.keyword}」</em>}
              {query.classification && <em>分类「{query.classification}」</em>}
              {query.tag && <em>标签「{query.tag}」</em>}
              {activeArchiveLabel && <em>归档「{activeArchiveLabel}」</em>}
              <button type="button" onClick={onClearFilters}>
                清除筛选
              </button>
            </div>
          )}

          <div className="section-head">
            <h2>全部文章</h2>
            <p>共 {feed?.total || 0} 篇</p>
          </div>

          {loading && <p className="state-tip">正在加载文章...</p>}
          {error && !loading && <p className="state-tip state-tip--error">{error}</p>}

          {!loading && !error && (
            <>
              <div className="post-list">
                {(feed?.articles || []).map((item) => (
                  <article key={item.blog_id} className="post-row">
                    <div className="post-row__top">
                      <button
                        type="button"
                        className="chip"
                        onClick={() => onQuickFilter('classification', item.classification)}
                      >
                        {item.classification}
                      </button>
                    </div>
                    <h2>
                      <Link to={`/articles/${item.blog_id}`}>{item.title}</Link>
                    </h2>
                    <div
                      className="post-row__summary"
                      dangerouslySetInnerHTML={{
                        __html: renderSummaryHtml(item.summary || '暂无摘要', item.editor),
                      }}
                    />
                    <div className="post-meta">
                      <span>{item.publish_time}</span>
                      <span>{item.count} 阅读</span>
                      <span>约 {item.read_minutes || 1} 分钟</span>
                    </div>
                  </article>
                ))}
                {feed?.articles?.length === 0 && <p className="state-tip">暂无文章数据。</p>}
              </div>

              {totalPages > 1 && (
                <nav className="pagination" aria-label="分页">
                  <button
                    type="button"
                    disabled={pageNum <= 1}
                    onClick={() => onPageChange(Math.max(1, pageNum - 1))}
                  >
                    « 上一页
                  </button>
                  {pageList.map((page) => (
                    <button
                      key={page}
                      type="button"
                      className={page === pageNum ? 'active' : ''}
                      onClick={() => onPageChange(page)}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={pageNum >= totalPages}
                    onClick={() => onPageChange(Math.min(totalPages, pageNum + 1))}
                  >
                    下一页 »
                  </button>
                </nav>
              )}
            </>
          )}
        </section>

        <SiteSidebar feed={feed} />
      </main>

      <SiteFooter />
    </div>
  );
}

export default HomePage;
