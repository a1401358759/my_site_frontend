import { Link } from 'react-router-dom';
import SiteFooter from '../components/SiteFooter';
import SiteHeader from '../components/SiteHeader';

function NotFoundPage() {
  return (
    <div className="page-shell">
      <SiteHeader rightText="页面未找到" />

      <main className="not-found-page">
        <p className="not-found-code">404</p>
        <h1>页面不存在</h1>
        <p className="not-found-desc">你访问的页面可能已经被移动、删除，或者链接拼写有误。</p>
        <div className="not-found-actions">
          <Link className="btn-primary" to="/">
            返回首页
          </Link>
          <Link className="not-found-link" to="/archive">
            查看文章归档
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

export default NotFoundPage;
