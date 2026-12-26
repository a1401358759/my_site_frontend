import { useEffect, useState } from 'react';
import { fetchHomeFeed, fetchMessage } from '../api/blog';
import CommentsSection from '../components/CommentsSection';
import SiteFooter from '../components/SiteFooter';
import SiteHeader from '../components/SiteHeader';
import SiteSidebar from '../components/SiteSidebar';
import { renderContentHtml } from '../utils/markdown';
import { getCachedSiteStats, updateCachedSiteStats } from '../utils/siteStats';
import { useSeo } from '../utils/seo';

function MessagePage() {
  useSeo({ title: '留言板', description: '给杨学峰博客留言，交流想法与建议。', path: '/message' });
  const [feed, setFeed] = useState(null);
  const [headerStats, setHeaderStats] = useState(() => getCachedSiteStats());
  const [ownerMessage, setOwnerMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadPayload() {
      setLoading(true);
      setError('');
      try {
        const [feedPayload, messagePayload] = await Promise.all([
          fetchHomeFeed({ page_num: 1, page_size: 1 }),
          fetchMessage(),
        ]);
        if (active) {
          setFeed(feedPayload);
          const nextStats = updateCachedSiteStats(feedPayload?.site_stats);
          if (nextStats) setHeaderStats(nextStats);
          setOwnerMessage(messagePayload?.owner_message || null);
        }
      } catch (exp) {
        if (active) setError(exp.message || '留言板加载失败');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPayload();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="page-shell">
      <SiteHeader
        articleCount={headerStats?.articleCount}
        readCount={headerStats?.readCount}
      />

      <main className="layout">
        <section className="content-area">
          <section className="panel message-panel">
            <div className="section-head section-head--page">
              <h2>留言板</h2>
              <p>主人寄语</p>
            </div>

            {loading && <p className="state-tip">正在加载留言板...</p>}
            {error && !loading && <p className="state-tip state-tip--error">{error}</p>}

            {!loading && !error && ownerMessage && (
              <div
                className="article-body owner-message"
                dangerouslySetInnerHTML={{
                  __html: renderContentHtml(ownerMessage.message, ownerMessage.editor),
                }}
              />
            )}
            {!loading && !error && !ownerMessage && (
              <p className="state-tip">主人还没有留下寄语。</p>
            )}
          </section>

          <CommentsSection target="/message/" />
        </section>

        <SiteSidebar feed={feed} />
      </main>

      <SiteFooter />
    </div>
  );
}

export default MessagePage;
