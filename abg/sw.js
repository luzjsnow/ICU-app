/* eslint-disable no-restricted-globals */
/**
 * 血气助手 PWA 离线服务脚本（构建时自动生成）
 * 应用壳缓存：xueqi-pwa-v1.4.0-ac3f00d991
 * OCR 模型专用持久缓存：xueqi-ocr-models-v2
 */
const APP_CACHE_PREFIX = 'xueqi-pwa-';
const APP_CACHE_NAME = "xueqi-pwa-v1.4.0-ac3f00d991";
const OCR_MODEL_CACHE_PREFIX = 'xueqi-ocr-models-';
const OCR_MODEL_CACHE_NAME = 'xueqi-ocr-models-v2';
const PRECACHE_URLS = [
  "./",
  "./apple-touch-icon.png",
  "./assets/index-5ASUpIf6.js",
  "./assets/index-d5ggdMAA.css",
  "./assets/official-account-qr-B9XUR0YP.png",
  "./assets/official-wechat-qr-CGNWvuZ8.jpg",
  "./assets/ort.wasm.min-CjztsyGi.js",
  "./favicon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./index.html",
  "./manifest.webmanifest"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_CACHE_NAME)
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
            .filter(
              (key) =>
                (key.startsWith(APP_CACHE_PREFIX) && key !== APP_CACHE_NAME) ||
                (key.startsWith(OCR_MODEL_CACHE_PREFIX) && key !== OCR_MODEL_CACHE_NAME)
            )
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

  // 1. 端侧离线 OCR 模型与 WASM 运行时：Cache-First 持久复用（跨版本不重复下载）
  if (url.pathname.includes('/ocr-models/')) {
    event.respondWith(
      caches.open(OCR_MODEL_CACHE_NAME).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request).then((resp) => {
            if (resp && resp.ok) {
              cache.put(request, resp.clone());
            }
            return resp;
          });
        })
      )
    );
    return;
  }

  // 2. 页面导航：联网优先 + 3.5 秒弱网超时熔断，病房/电梯无网秒切本地缓存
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
              caches.open(APP_CACHE_NAME).then((cache) => {
                cache.put('./index.html', copy1);
                cache.put('./', copy2);
              });
              if (!settled) {
                settled = true;
                resolve(response);
              }
            } else {
              fallbackToCache();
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

  // 3. 常规静态资源：Cache-First
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(APP_CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
