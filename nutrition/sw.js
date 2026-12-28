/* eslint-disable no-restricted-globals */
/**
 * 临床营养助手 PWA 离线缓存服务脚本（构建时自动生成）
 * 缓存版本：yingyang-pwa-v1.0.0-0d74ef510c
 */
const CACHE_PREFIX = 'yingyang-pwa-';
const CACHE_NAME = "yingyang-pwa-v1.0.0-0d74ef510c";
const PRECACHE_URLS = [
  "./",
  "./apple-touch-icon.png",
  "./assets/index-CRntXEjE.js",
  "./assets/index-DlrHZoua.css",
  "./assets/official-account-qr-B9XUR0YP.png",
  "./assets/official-wechat-qr-CGNWvuZ8.jpg",
  "./favicon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./index.html",
  "./manifest.webmanifest"
];
const PRECACHE_SET = new Set(PRECACHE_URLS);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const scopePath = new URL(self.registration.scope).pathname;
  const subPath = url.pathname.startsWith(scopePath) ? url.pathname.slice(scopePath.length) : '';
  if (request.mode === 'navigate') {
    if (subPath !== '' && subPath !== 'index.html') return;
  } else {
    const isOwnRootFile = !subPath.includes('/') && PRECACHE_SET.has('./' + subPath);
    const isOwnAsset = subPath.startsWith('assets/');
    if (!isOwnRootFile && !isOwnAsset) return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      new Promise((resolve) => {
        let settled = false;
        const fallbackToCache = () => {
          caches
            .match('./index.html')
            .then((cached) => cached || caches.match('./'))
            .then((res) => {
              if (!settled && res) {
                settled = true;
                resolve(res);
              }
            });
        };
        const timer = setTimeout(fallbackToCache, 3500);
        fetch(request)
          .then((response) => {
            clearTimeout(timer);
            if (response && response.ok) {
              const copy1 = response.clone();
              const copy2 = response.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put('./index.html', copy1);
                cache.put('./', copy2);
              });
            }
            if (!settled) {
              settled = true;
              resolve(response);
            }
          })
          .catch(() => {
            clearTimeout(timer);
            fallbackToCache();
          });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
