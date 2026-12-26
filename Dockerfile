# 1. 从官方 nginx 镜像提取干净的运行时文件（去掉未使用的动态模块和依赖）
FROM nginx:1.27-alpine AS nginx-base

RUN apk del --no-cache \
      nginx-module-geoip \
      nginx-module-image-filter \
      nginx-module-njs \
      nginx-module-xslt \
      curl \
    && rm -rf \
      /usr/lib/nginx/modules \
      /usr/share/nginx/html \
      /etc/nginx/conf.d/default.conf \
      /var/cache/apk/*

# 2. 构建前端静态资源
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .

RUN npm run build

# 3. 极简运行时镜像：只保留 Nginx 核心、配置、入口脚本和 dist
FROM alpine:3.21

ENV BACKEND_ORIGIN=https://www.yangsihan.com
ENV VITE_API_BASE_URL=http://127.0.0.1:8000
ENV VITE_SITE_URL=https://blog.yangsihan.com

RUN addgroup -g 101 -S nginx \
    && adduser -S -D -H -u 101 -h /var/cache/nginx -s /sbin/nologin -G nginx -g nginx nginx \
    && mkdir -p /etc/nginx/conf.d /etc/nginx/templates /var/cache/nginx /var/log/nginx /run /usr/share/nginx/html \
    && chown -R nginx:nginx /var/cache/nginx /var/log/nginx

COPY --from=nginx-base /usr/sbin/nginx /usr/sbin/nginx
COPY --from=nginx-base /usr/lib/libpcre2-8.so.0 /usr/lib/libpcre2-8.so.0
COPY --from=nginx-base /usr/lib/libintl.so.8 /usr/lib/libintl.so.8
COPY --from=nginx-base /usr/bin/envsubst /usr/bin/envsubst
COPY --from=nginx-base /etc/nginx /etc/nginx
COPY --from=nginx-base /docker-entrypoint.sh /docker-entrypoint.sh
COPY --from=nginx-base /docker-entrypoint.d /docker-entrypoint.d

RUN chmod +x /docker-entrypoint.sh \
    && mkdir -p /etc/nginx/conf.d /etc/nginx/templates

COPY deploy/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY deploy/docker/40-runtime-config.sh /docker-entrypoint.d/40-runtime-config.sh
RUN chmod +x /docker-entrypoint.d/40-runtime-config.sh
COPY --from=builder /app/dist /usr/share/nginx/html
RUN cp /usr/share/nginx/html/index.html /etc/nginx/site-index.template

EXPOSE 80
STOPSIGNAL SIGQUIT

ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -q -O - http://127.0.0.1/ > /dev/null || exit 1
