/**
 * Manuscript Formatter · 独立子路径 Service Worker（专属前缀 formatter-pwa-）
 * 严格遵循同仓多应用缓存隔离规范：只清理 formatter-pwa- 前缀旧缓存，绝不触碰微泵/血气/超声缓存！
 */
const CACHE_PREFIX = 'formatter-pwa-';
const APP_CACHE_NAME = `${CACHE_PREFIX}20261228011107`;
const PYODIDE_CACHE_NAME = `${CACHE_PREFIX}pyodide-v0.27.5`;

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './pyodide-bridge.js',
  './pyodide-worker.js',
  './bootstrap-data.json',
  './manifest.webmanifest',
  './assets/favicon.png',
  './assets/icon-192.png',
  './assets/official-wechat-qr.jpg',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(APP_CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter(
            (k) =>
              k.startsWith(CACHE_PREFIX) &&
              k !== APP_CACHE_NAME &&
              k !== PYODIDE_CACHE_NAME
          )
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 1) Pyodide CDN 静态运行时与 wheel 包（版本不可变，Cache First 永久加速二次秒开）
  if (
    (url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'fastly.jsdelivr.net') &&
    url.pathname.includes('/pyodide/v0.27.5/')
  ) {
    event.respondWith(
      caches.open(PYODIDE_CACHE_NAME).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const resp = await fetch(req);
        if (resp && resp.ok) cache.put(req, resp.clone()).catch(() => {});
        return resp;
      })
    );
    return;
  }

  // 2) 同源本应用静态资源（invite-slots.json 与 HTML 强制穿透 HTTP 磁盘缓存，防止刚改周码/重置密钥后卡在旧缓存）
  if (url.origin === self.location.origin && !url.pathname.includes('/api/')) {
    const isInviteSlots = url.pathname.endsWith('/invite-slots.json');
    const isHtmlNav = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
    const fetchInit = isInviteSlots ? { cache: 'no-store' } : (isHtmlNav ? { cache: 'no-cache' } : undefined);
    event.respondWith(
      fetch(fetchInit ? new Request(req, fetchInit) : req)
        .then((resp) => {
          if (resp && resp.ok) {
            caches.open(APP_CACHE_NAME).then((c) => c.put(req, resp.clone())).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match(req))
    );
  }
});
