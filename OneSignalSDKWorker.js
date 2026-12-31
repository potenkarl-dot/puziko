/* One scope /puziko/: OneSignal handles push + notificationclick;
 * this code handles only the app's offline cache. Do not register another SW. */
importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');

const PUZIKO_CACHE = 'puziko-v8-quiz-polish';
const PUZIKO_BASE = new URL('/puziko/', self.location.origin);
// The shell is installed atomically. Missing images must never block push.
const PUZIKO_CORE = ['', 'index.html', 'style.css?v=8', 'app.js?v=8', 'mahjong.js?v=8', 'quiz-data.js?v=8', 'quiz-core.js?v=8', 'quiz-media.js?v=8', 'quiz.js?v=8', 'manifest.webmanifest']
  .map(path => new URL(path, PUZIKO_BASE).href);
const PUZIKO_OPTIONAL = ['bird.png', 'icon.png', 'icon-192.png', 'meme-stickers.png']
  .map(path => new URL(path, PUZIKO_BASE).href);
const PUZIKO_ASSETS = [...PUZIKO_CORE, ...PUZIKO_OPTIONAL];
const PUZIKO_URLS = new Set(PUZIKO_ASSETS);
const PUZIKO_HOME = new URL('index.html', PUZIKO_BASE).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(PUZIKO_CACHE);
    await cache.addAll(PUZIKO_CORE.map(url => new Request(url, {cache:'reload'})));
    await Promise.allSettled(PUZIKO_OPTIONAL.map(url => cache.add(new Request(url, {cache:'reload'}))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('puziko-') && key !== PUZIKO_CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Never intercept OneSignal API/CDN requests or files outside this PWA.
  if (url.origin !== PUZIKO_BASE.origin || !url.pathname.startsWith(PUZIKO_BASE.pathname)) return;
  const isHome = request.mode === 'navigate' &&
    (url.pathname === PUZIKO_BASE.pathname || url.pathname === PUZIKO_BASE.pathname + 'index.html');
  if (!isHome && !PUZIKO_URLS.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(PUZIKO_CACHE);
    const key = isHome ? PUZIKO_HOME : url.href;
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        // Wait for essential cache writes; no background cache race.
        try { await cache.put(key, response.clone()); } catch (_) {}
      }
      return response;
    } catch (error) {
      return (await cache.match(key)) || Response.error();
    }
  })());
});
