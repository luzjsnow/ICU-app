/* eslint-disable no-restricted-globals */
/**
 * 微泵助手 PWA 离线缓存服务脚本（构建时自动生成）
 * 缓存版本：weibeng-pwa-v2.2.9-f308467ca6
 * 策略：
 *  1. install 阶段全量预缓存 HTML、JS、CSS、药库数据与图标，首次打开即具备 100% 离线能力；
 *  2. 导航请求（页面打开）采用 Network-First，联网优先同步最新药库，断网秒级回退本地缓存；
 *  3. 静态资源采用 Cache-First，确保病房/手术室弱网或无网环境下零延迟启动。
 */
const CACHE_PREFIX = 'weibeng-pwa-';
const CACHE_NAME = "weibeng-pwa-v2.2.9-f308467ca6";
const PRECACHE_URLS = [
  "./",
  "./apple-touch-icon.png",
  "./assets/index-Cf9FN0O-.js",
  "./assets/index-DblSSTjE.css",
  "./assets/official-account-qr-B9XUR0YP.png",
  "./assets/official-wechat-qr-CGNWvuZ8.jpg",
  "./favicon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./index.html",
  "./manifest.webmanifest"
];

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

  // 若请求落入同仓库其他子应用子路径（如 /ICU-app/pocus/），直接放行，绝不污染微泵助手缓存
  const scopePath = new URL(self.registration.scope).pathname;
  const subPath = url.pathname.startsWith(scopePath) ? url.pathname.slice(scopePath.length) : '';
  if (/^(pocus|abg|vent|abx|ie|score|talk)(/|$)/i.test(subPath)) return;

  // 页面导航：联网优先拉取最新版本，带 3.5 秒弱网超时熔断，电梯/手术室弱网立即秒切本地离线缓存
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

  // 静态资源：缓存优先，未命中则走网络并写入缓存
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
