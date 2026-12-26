# my_site_frontend

React 重写版博客前端（Vite + React Router），用于消费 Django 提供的 `/api/mysite/v1/*` 接口。

## 开发运行

```bash
npm install
npm run dev
```

默认后端地址：`http://127.0.0.1:8000`

可通过环境变量覆盖：

```bash
VITE_API_BASE_URL=http://127.0.0.1:8000
```

## 生产构建

```bash
npm run build
npm run preview
```

## Docker 部署

### 1. 配置环境变量

```bash
cp .env.docker.example .env.docker
```

至少需要确认：

- `FRONTEND_PORT`：前端容器映射端口（默认 `8080`）
- `VITE_API_BASE_URL`：后端 API 地址（容器启动时写入 `/config.js`，修改后重启容器即可，无需重新构建）
- `VITE_SITE_URL`：新版前端站点地址，用于 canonical / OG 元信息（容器启动时写入 `/config.js` 并更新 `index.html` 默认 meta）
- `BACKEND_ORIGIN`：前端 Nginx 代理 `/sitemap.xml` 和 `/robots.txt` 的后端地址（默认 `https://www.yangsihan.com`）

### 2. 启动容器

```bash
docker compose --env-file .env.docker up -d --build
```

### 3. 停止容器

```bash
docker compose down
```

### 4. 访问地址

默认访问：`http://127.0.0.1:8080`

## 已接入接口

- `GET /api/mysite/v1/home/`：首页聚合数据（文章、热门、分类、标签、归档、轮播、友链）
  - 支持筛选参数：`keyword`、`tag`、`classification`、`year`、`month`、`page_num`、`page_size`
- `GET /api/mysite/v1/articles/:id/`：文章详情（正文、上下篇、相关文章）
- `GET /api/mysite/v1/comments/`：评论列表（参数：`target`、`page_num`、`page_size`）
- `POST /api/mysite/v1/comments/`：提交评论（`nickname`、`email`、`website`、`content`、`target`、`parent_comment_id`）

## SEO

- 前端会按页面动态更新 `title`、`description`、canonical、Open Graph 和 Twitter Card
- `GET /sitemap.xml`：动态站点地图，包含静态页面和全部已发布文章
- `GET /robots.txt`：站点抓取规则和 sitemap 地址

本地开发时 Vite 会把 `/sitemap.xml`、`/robots.txt` 代理到后端；Docker 部署时由前端 Nginx 代理到 `BACKEND_ORIGIN`。如果使用外部 Nginx 直接托管 `dist`，需要自行把这两个路径反向代理到后端。
