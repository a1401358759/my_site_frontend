#!/bin/sh
set -eu

API_BASE_URL="${VITE_API_BASE_URL:-http://127.0.0.1:8000}"
SITE_URL="${VITE_SITE_URL:-https://blog.yangsihan.com}"
API_BASE_URL="${API_BASE_URL%/}"
SITE_URL="${SITE_URL%/}"

escape_js() {
  printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'
}

API_JS="$(escape_js "$API_BASE_URL")"
SITE_JS="$(escape_js "$SITE_URL")"

cat > /usr/share/nginx/html/config.js <<CONFIG
window.__MY_SITE_CONFIG__ = {
  API_BASE_URL: "${API_JS}",
  SITE_URL: "${SITE_JS}"
};
CONFIG

if [ -f /etc/nginx/site-index.template ]; then
  ESCAPED_SITE_URL="$(printf '%s' "$SITE_URL" | sed 's/[&|]/\\&/g')"
  sed "s|https://blog.yangsihan.com|${ESCAPED_SITE_URL}|g" \
    /etc/nginx/site-index.template > /usr/share/nginx/html/index.html
fi
