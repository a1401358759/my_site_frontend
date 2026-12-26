import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

function SiteSidebar({ feed }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlKeyword = searchParams.get('keyword') || '';
  const [keywordDraft, setKeywordDraft] = useState(null);
  const keyword = keywordDraft ?? urlKeyword;

  const hotArticles = (feed?.popular_articles || []).slice(0, 5);
  const topCategories = useMemo(
    () =>
      [...(feed?.classification_list || [])]
        .filter((item) => Number(item.article_count) > 0)
        .sort((a, b) => Number(b.article_count) - Number(a.article_count))
        .slice(0, 6),
    [feed]
  );
  const activeClassification = searchParams.get('classification') || '';

  const onSearch = (event) => {
    event.preventDefault();
    const value = keyword.trim();
    setKeywordDraft(null);
    navigate(value ? `/?keyword=${encodeURIComponent(value)}` : '/');
  };

  return (
    <aside className="sidebar">
      <section className="side-box">
        <h3 className="side-title">搜索</h3>
        <form className="side-search" onSubmit={onSearch}>
          <input
            type="search"
            name="keyword"
            value={keyword}
            onChange={(event) => setKeywordDraft(event.target.value)}
            placeholder="搜索标题 / 分类 / 标签"
            aria-label="搜索文章"
          />
          <button type="submit">搜索</button>
        </form>
      </section>

      <section className="side-box">
        <h3 className="side-title">最热文章</h3>
        <ol className="hot-list">
          {hotArticles.map((item, index) => (
            <li key={item.blog_id}>
              <Link to={`/articles/${item.blog_id}`}>
                <span className={`rank-badge ${index < 3 ? `top-${index + 1}` : 'other-rank'}`}>
                  {index + 1}
                </span>
                <span className="hot-list__title">{item.title}</span>
                <span className="hot-list__count">{item.count}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="side-box">
        <h3 className="side-title">常用分类</h3>
        <ul className="category-list">
          {topCategories.map((item) => (
            <li key={item.id}>
              <Link
                className={activeClassification === item.name ? 'active' : ''}
                to={`/?classification=${encodeURIComponent(item.name)}`}
              >
                <span>{item.name}</span>
                <span>{item.article_count}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link className="side-more-link" to="/archive">
          全部分类与归档 →
        </Link>
      </section>
    </aside>
  );
}

export default SiteSidebar;
