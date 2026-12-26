<h1 align="center">杨学峰博客 · my_site_frontend</h1>

<p align="center">
  <img src="https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/React%20Router-7-CA4245?logo=reactrouter&logoColor=white" alt="React Router" />
  <img src="https://img.shields.io/badge/Node.js-20-339933?logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/nginx-1.27-009639?logo=nginx&logoColor=white" alt="nginx" />
  <img src="https://img.shields.io/badge/Docker-amd64%20%7C%20arm64-2496ED?logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License" />
</p>

<p align="center">
  暖纸杂志风个人博客前端，基于 React + Vite 重写，消费 Django 提供的 <code>/api/mysite/v1/*</code> 接口。
</p>

---

## 📖 目录

- [项目介绍](#-项目介绍)
- [功能特性](#-功能特性)
- [技术栈](#-技术栈)
- [项目结构](#-项目结构)
- [快速开始](#-快速开始)
- [运行时配置](#-运行时配置)
- [镜像与部署](#-镜像与部署)
- [接口说明](#-接口说明)
- [SEO](#-seo)
- [注意事项](#-注意事项)
- [捐赠与联系](#-捐赠与联系)

## 🚀 项目介绍

| 模块 | 说明 |
| --- | --- |
| 前端框架 | React 19 + Vite 8 + React Router 7 |
| 视觉风格 | 暖纸杂志风，支持白天 / 夜间 / 跟随系统三态主题 |
| 内容渲染 | Marked + highlight.js，支持 Markdown、代码高亮、目录、图片灯箱 |
| 交互功能 | 搜索筛选、评论回复、表情、打赏、分享、留言板 |
| 数据来源 | Django `/api/mysite/v1/*` 接口 |
| 部署 | 多阶段 Docker 构建，精简 Alpine + Nginx 运行时镜像 |
| 运行时配置 | 容器启动时生成 `/config.js`，环境变量修改无需重新构建 |

## ✨ 功能特性

- 🎨 **暖纸杂志风**：`#FAF8F4` / `#1E1E1E` 明暗主题，宋体标题，暖棕强调色
- 🌓 **三态主题**：跟随系统 / 浅色 / 深色，防 FOUC 内联脚本
- 🏠 **首页 Hero**：最新文章主推区，终端命令卡片，文章列表
- 🔎 **搜索与筛选**：支持关键词、分类、标签、年月筛选，筛选条件同步到 URL
- 🗂️ **文章归档**：按年份、月份分组，全部标签与分类入口
- 📖 **文章阅读**：目录高亮、阅读进度、代码块语言栏和复制按钮、图片灯箱、返回顶部
- 🔗 **相关文章**：后端按共同标签、同分类、时间和阅读量加权推荐
- 💬 **评论区**：嵌套回复（最多 2 层、防循环引用）、本地 hash SVG 头像、表情、IP 归属地、回复高亮
- 🛡️ **评论防护**：蜜罐字段、提交耗时检查、敏感词/链接/邮箱/重复评论规则，待审核由后台处理
- 💰 **打赏与分享**：微信/支付宝打赏弹窗，social-share 分享
- 📝 **留言板 / 友链 / 关于**：统一侧栏组件和评论区
- 🚫 **404 页面**：独立 404，返回首页和归档入口
- 📱 **响应式布局**：桌面双栏 / 移动端单栏，390px 无横向溢出
- 🔍 **SEO**：动态 title、description、canonical、Open Graph、Twitter Card、sitemap / robots 代理
- ⚙️ **运行时配置**：`VITE_API_BASE_URL`、`VITE_SITE_URL` 启动时注入，不需重建镜像
- 🐳 **轻量镜像**：前端镜像约 21MB，支持 `amd64` / `arm64`

## 🧰 技术栈

<p>
  <img src="https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/React%20Router-7-CA4245?logo=reactrouter&logoColor=white" />
  <img src="https://img.shields.io/badge/Marked-18-000000" />
  <img src="https://img.shields.io/badge/highlight.js-11-4B8BBE" />
  <img src="https://img.shields.io/badge/Vitest-4-6E9F18?logo=vitest&logoColor=white" />
  <img src="https://img.shields.io/badge/nginx-1.27-009639?logo=nginx&logoColor=white" />
  <img src="https://img.shields.io/badge/Docker-amd64%20%7C%20arm64-2496ED?logo=docker&logoColor=white" />
</p>

## 📁 项目结构

```text
my_site_frontend/
├── public/                       # 静态资源（logo、备案图标、分享插件、表情）
├── src/
│   ├── api/                      # 接口请求封装
│   ├── components/               # 头部、尾部、侧栏、评论、主题切换等组件
│   ├── pages/                    # 首页、文章、归档、友链、关于、留言、404
│   ├── utils/                    # Markdown、表情、头像、SEO、运行时配置、统计
│   ├── App.jsx                   # 路由
│   ├── main.jsx                  # 入口
│   └── styles.css                # 全局样式与主题变量
├── deploy/
│   ├── docker/40-runtime-config.sh     # 容器启动时生成 /config.js
│   └── nginx/default.conf.template     # 前端 Nginx 配置模板
├── Dockerfile                    # 多阶段构建
├── docker-compose.yml            # 容器编排
├── .env.example                  # 环境变量模板
└── index.html                    # HTML 入口与默认 SEO 元信息
```

## ⚡ 快速开始

### 方式一：Docker Compose（推荐）

1. 准备环境变量

```bash
cp .env.example .env
```

编辑 `.env`：

```env
FRONTEND_PORT=8080
VITE_API_BASE_URL=https://www.yangsihan.com
VITE_SITE_URL=https://blog.yangsihan.com
BACKEND_ORIGIN=https://www.yangsihan.com
```

- `FRONTEND_PORT`：前端容器映射到宿主机的端口（默认 `8080`）
- `VITE_API_BASE_URL`：浏览器访问的后端 API 地址，例如 `https://www.yangsihan.com`
  - 这是运行时变量，不能写 Docker 内部容器名，浏览器无法解析
- `VITE_SITE_URL`：新版前端站点地址，用于 canonical / OG / 默认 meta
- `BACKEND_ORIGIN`：前端容器 Nginx 代理 `/sitemap.xml`、`/robots.txt` 的后端地址
  - 这是容器内部请求，可以使用 Docker 网络地址，例如 `http://my_site:9000`

2. 启动服务

```bash
docker compose up -d --build
```

也可以直接拉取已推送镜像：

```bash
docker pull registry.cn-beijing.aliyuncs.com/yxf-blog/my_site_frontend:1.0.0
```

把 `docker-compose.yml` 的 `image` 改成对应镜像，或直接：

```bash
docker run -d \
  --name my_site_frontend \
  --restart unless-stopped \
  -p 5173:80 \
  -e VITE_API_BASE_URL=https://www.yangsihan.com \
  -e VITE_SITE_URL=https://blog.yangsihan.com \
  -e BACKEND_ORIGIN=https://www.yangsihan.com \
  registry.cn-beijing.aliyuncs.com/yxf-blog/my_site_frontend:1.0.0
```

3. 访问

默认访问：`http://127.0.0.1:8080`（或 `FRONTEND_PORT` 指定端口）。

### 方式二：本地开发

```bash
npm install
npm run dev
```

默认后端地址：`http://127.0.0.1:8000`，可在 `.env` 或 `.env.development` 中覆盖：

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_SITE_URL=https://blog.yangsihan.com
```

Vite 开发服务器会自动把 `/sitemap.xml`、`/robots.txt` 代理到后端。

### 方式三：静态托管

```bash
npm run build
```

生成的 `dist/` 可直接交给 Nginx 托管。需要注意：

- React Router 路由需要回退到 `index.html`
- `/sitemap.xml`、`/robots.txt` 需要反向代理到后端
- 如果使用外部 Nginx 直接托管 `dist`，运行时 `/config.js` 不会自动生成，需要在构建时配置 `VITE_API_BASE_URL` / `VITE_SITE_URL` 或在部署环境自行生成

## ⚙️ 运行时配置

Docker 镜像不再把 `VITE_API_BASE_URL`、`VITE_SITE_URL` 写死在构建产物里。

容器启动时 `deploy/docker/40-runtime-config.sh` 会生成 `/usr/share/nginx/html/config.js`：

```js
window.__MY_SITE_CONFIG__ = {
  API_BASE_URL: "https://www.yangsihan.com",
  SITE_URL: "https://blog.yangsihan.com",
};
```

同时会用它替换 `index.html` 中默认的 canonical / OG 地址。前端通过 `src/utils/runtimeConfig.js` 优先读取该配置，未提供时回退到 Vite 构建变量。

因此修改环境变量后只需要：

```bash
docker compose up -d --force-recreate frontend
```

不需要重新 `docker build`。

## 🐳 镜像与部署

### 镜像信息

- 镜像：`registry.cn-beijing.aliyuncs.com/yxf-blog/my_site_frontend:1.0.0`
- 架构：`linux/amd64`、`linux/arm64`
- 体积：约 21MB
- 构建方式：多阶段构建
  - 构建阶段：`node:20-alpine` 执行 `npm ci` + `npm run build`
  - 运行阶段：精简 Nginx 核心 + Alpine，只保留静态资源、Nginx 配置和启动脚本

### 容器端口与外层 Nginx

前端容器内部 Nginx 监听 80，生产环境建议只绑定本机端口：

```yaml
ports:
  - "127.0.0.1:5173:80"
```

外层 Nginx 负责 HTTPS 和域名转发，例如：

```nginx
upstream blog_frontend {
    server 127.0.0.1:5173;
    keepalive 16;
}

server {
    listen 80;
    listen [::]:80;
    server_name blog.yangsihan.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name blog.yangsihan.com;

    ssl_certificate     /etc/nginx/cert/blog.yangsihan.com.pem;
    ssl_certificate_key /etc/nginx/cert/blog.yangsihan.com.key;

    location / {
        proxy_pass http://blog_frontend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Connection "";
    }
}
```

前端容器内部 Nginx 已负责：

- `try_files $uri $uri/ /index.html` 的 SPA 路由回退
- `/assets/*`、`/emoji/*`、`/plugins/*` 等静态资源直接提供
- `/sitemap.xml`、`/robots.txt` 反向代理到 `BACKEND_ORIGIN`

如果使用当前服务器已有的 Docker Nginx 容器，也可以把上面的 `server` 块加进去，并把 `proxy_pass` 改成前端容器网络地址。

## 🔌 接口说明

后端由同仓库的 `my_site` 项目提供，接口前缀为 `/api/mysite/v1/`。

| 接口 | 方法 | 说明 |
| --- | --- | --- |
| `/api/mysite/v1/home/` | GET | 首页数据：文章分页、热门文章、分类列表、站点统计 |
| `/api/mysite/v1/meta/` | GET | 归档/友链/关于/留言页共用：热门文章、分类、标签、友链、站点统计 |
| `/api/mysite/v1/archive/` | GET | 按月份分组的文章归档 |
| `/api/mysite/v1/message/` | GET | 留言板主人寄语 |
| `/api/mysite/v1/articles/:id/` | GET | 文章详情、上下篇、相关文章 |
| `/api/mysite/v1/comments/` | GET | 评论列表（参数：`target`、`page_num`、`page_size`） |
| `/api/mysite/v1/comments/` | POST | 提交评论 |

首页筛选参数：`keyword`、`tag`、`classification`、`year`、`month`、`page_num`、`page_size`。

评论提交参数：

- `nickname`、`email`、`website`、`content`、`target`、`parent_comment_id`
- 防垃圾字段：
  - `contact_confirm`：蜜罐字段，正常用户保持为空
  - `form_opened_at`：表单打开时间戳（毫秒）

## 🔍 SEO

- 每个页面通过 `src/utils/seo.js` 动态更新：
  - `document.title`
  - `meta description`
  - `meta robots`
  - `link canonical`
  - Open Graph（`og:title`、`og:description`、`og:type`、`og:url`、`og:image`、`og:site_name`）
  - Twitter Card
- 文章详情页会使用文章标题、正文摘要、正文首图
- 404 页面输出 `noindex, nofollow`
- `GET /sitemap.xml`：由后端动态生成，包含静态页面和全部已发布文章
- `GET /robots.txt`：由后端动态生成，包含 sitemap 地址
- 本地开发由 Vite 代理 `/sitemap.xml`、`/robots.txt`；Docker 部署由前端 Nginx 代理到 `BACKEND_ORIGIN`

## 📝 注意事项

1. 前后端需要一起部署：首页接口和 `/meta/` 接口字段有调整
2. `VITE_API_BASE_URL` 是浏览器请求地址，不要写成 Docker 容器名或 `127.0.0.1`（除非用户浏览器就在同一台机器）
3. 后端需要允许前端来源的 CORS，例如 `.env` 中的 `CORS_ALLOWED_ORIGINS` 包含 `https://blog.yangsihan.com`
4. 如果修改了 `VITE_SITE_URL`，后端 `SITE_URL` 也应保持一致，避免 `sitemap.xml` 域名不一致
5. 外部 Nginx 不要重复添加 `Access-Control-Allow-Origin`，跨域头应只由后端返回一份，重复头会导致浏览器 CORS 报错
6. 评论需要审核通过后才会展示，待审核评论不会出现在前台列表

## 🧪 测试与检查

```bash
npm test
npm run lint
npm run build
```

## 💰 捐赠与联系

如果您觉得本项目对您有些许帮助，感谢您的捐赠

![微信](https://img.yangsihan.com/2019_02_11_1709097461.png) ![支付宝](https://img.yangsihan.com/2019_02_11_1710581136.png)

- 📧 邮箱：13552974161@163.com
- 🐧 QQ：1401358759
- 🌐 博客：[www.yangsihan.com](http://www.yangsihan.com)

## 🙏 致谢

开发工具由 [JetBrains <img src="https://img.yangsihan.com/jetbrains-variant-3.png" height="30px" width="30px">](https://www.jetbrains.com/?from=my_site) 赞助。
