import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchArchiveTimeline, fetchHomeFeed } from '../api/blog';
import SiteFooter from '../components/SiteFooter';
import SiteHeader from '../components/SiteHeader';
import SiteSidebar from '../components/SiteSidebar';
import { getCachedSiteStats, updateCachedSiteStats } from '../utils/siteStats';

function getRankClass(index) {
  if (index === 0) {
    return 'first-rank';
  }
  if (index === 1) {
    return 'second-rank';
  }
  if (index === 2) {
    return 'third-rank';
  }
  return 'other-rank';
}

function ArchivePage() {
  const [feed, setFeed] = useState(null);
  const [headerStats, setHeaderStats] = useState(() => getCachedSiteStats());
  const [archiveData, setArchiveData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadPayload() {
      setLoading(true);
      setError('');
      try {
        const [feedPayload, archivePayload] = await Promise.all([
          fetchHomeFeed({ page_num: 1, page_size: 1 }),
          fetchArchiveTimeline(),
        ]);
        if (active) {
          setFeed(feedPayload);
          const nextStats = updateCachedSiteStats(feedPayload?.site_stats);
          if (nextStats) {
            setHeaderStats(nextStats);
          }
          setArchiveData(archivePayload.archive_timeline || []);
        }
      } catch (exp) {
        if (active) {
          setError(exp.message || '归档加载失败');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPayload();
    return () => {
      active = false;
    };
  }, []);

  const archiveTotal = useMemo(
    () => archiveData.reduce((total, item) => total + Number(item.article_count || 0), 0),
    [archiveData],
  );

  const archiveYears = useMemo(() => {
    const years = [];
    archiveData.forEach((group) => {
      let current = years[years.length - 1];
      if (!current || current.year !== group.year) {
        current = { year: group.year, groups: [] };
        years.push(current);
      }
      current.groups.push(group);
    });
    return years;
  }, [archiveData]);

  return (
    <div className="page-shell">
      <SiteHeader
        articleCount={headerStats?.articleCount}
        readCount={headerStats?.readCount}
      />

      <main className="layout">
        <section className="content-area">
          <section className="panel archive-panel">
            <div className="section-head section-head--page">
              <h2>文章归档</h2>
              <p>{archiveTotal} 篇文章</p>
            </div>

            {loading && <p className="state-tip">正在加载归档...</p>}
            {error && !loading && <p className="state-tip state-tip--error">{error}</p>}

            {!loading && !error && archiveData.length === 0 && <p className="state-tip">暂无归档数据。</p>}

            {!loading && !error && archiveData.length > 0 && (
              <>
                <nav className="archive-jump" aria-label="按年份跳转">
                  {archiveYears.map((yearGroup) => (
                    <a key={yearGroup.year} href={`#year-${yearGroup.year}`}>
                      {yearGroup.year}年
                    </a>
                  ))}
                </nav>
                <div className="archive-groups">
                  {archiveYears.map((yearGroup) => (
                    <section key={yearGroup.year} id={`year-${yearGroup.year}`} className="archive-year-block">
                      <h2>
                        {yearGroup.year}
                        <small>年</small>
                      </h2>
                      {yearGroup.groups.map((group) => (
                        <section key={group.label} id={group.label} className="archive-month-block">
                          <h3>
                            {group.year}年{group.month}月 <small>({group.article_count})</small>
                          </h3>
                          <ul className="archive-entry-list">
                            {(group.articles || []).map((item) => (
                              <li key={item.blog_id}>
                                <span className="archive-entry-date">{item.publish_day}</span>
                                <Link to={`/articles/${item.blog_id}`}>{item.title}</Link>
                              </li>
                            ))}
                          </ul>
                        </section>
                      ))}
                    </section>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="panel archive-taxonomy">
            <div className="section-head">
              <h2>全部分类</h2>
              <p>{(feed?.classification_list || []).length} 个分类</p>
            </div>
            <div className="chip-row">
              {(feed?.classification_list || []).map((item) => (
                <Link key={item.id} className="chip" to={`/?classification=${encodeURIComponent(item.name)}`}>
                  {item.name}（{item.article_count}）
                </Link>
              ))}
            </div>
          </section>

          <section className="panel archive-taxonomy">
            <div className="section-head">
              <h2>全部标签</h2>
              <p>{(feed?.tag_list || []).length} 个标签</p>
            </div>
            <div className="chip-row">
              {(feed?.tag_list || []).map((item) => (
                <Link key={item.id} className="chip" to={`/?tag=${encodeURIComponent(item.name)}`}>
                  {item.name}（{item.article_count}）
                </Link>
              ))}
            </div>
          </section>
        </section>

        <SiteSidebar feed={feed} />
      </main>

      <SiteFooter />
    </div>
  );
}

export default ArchivePage;
