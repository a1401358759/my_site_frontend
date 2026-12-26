function runtimeConfig() {
  if (typeof window !== 'undefined' && window.__MY_SITE_CONFIG__) {
    return window.__MY_SITE_CONFIG__;
  }
  return {};
}

export function getApiBaseUrl() {
  const config = runtimeConfig();
  const value = config.API_BASE_URL || import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
  return String(value).replace(/\/$/, '');
}

export function getSiteUrl() {
  const config = runtimeConfig();
  const value = config.SITE_URL || import.meta.env.VITE_SITE_URL || 'https://blog.yangsihan.com';
  return String(value).replace(/\/+$/, '');
}
