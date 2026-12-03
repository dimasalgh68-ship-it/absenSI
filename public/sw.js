const STATIC_CACHE = 'absensi-static-v2';
const CDN_CACHE = 'absensi-cdn-v2';
const VALID_CACHES = [STATIC_CACHE, CDN_CACHE];

const APP_SHELL = [
  '/',
  '/manifest.webmanifest',
  '/favicon.svg?v=2',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
];

const CACHEABLE_CDN_HOSTS = new Set([
  'cdn.jsdelivr.net',
  'cdnjs.cloudflare.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
]);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => !VALID_CACHES.includes(k))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  const res = await fetch(request);
  if (res && (res.ok || res.type === 'opaque')) {
    cache.put(request, res.clone()).catch(() => {});
  }
  return res;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((res) => {
      if (res && (res.ok || res.type === 'opaque')) {
        cache.put(request, res.clone()).catch(() => {});
      }
      return res;
    })
    .catch(() => null);

  return cached || (await networkPromise) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Cache aset CDN penting (AdminLTE, FontAwesome, Google Fonts, Face-API models)
  if (url.origin !== self.location.origin) {
    if (CACHEABLE_CDN_HOSTS.has(url.hostname)) {
      event.respondWith(
        cacheFirst(request, CDN_CACHE).catch(() => caches.match(request))
      );
    }
    return;
  }

  // Jangan pernah cache API, SSE, atau file upload dinamis
  if (url.pathname.startsWith('/api') || url.pathname.startsWith('/uploads')) {
    return;
  }

  // Jangan cache sw.js agar update service worker selalu terdeteksi
  if (url.pathname === '/sw.js') {
    return;
  }

  // Navigasi halaman SPA: Network-First, fallback ke cache root '/'
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(STATIC_CACHE).then((c) => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(request).then((m) => m || caches.match('/')))
    );
    return;
  }

  // Bundle Vite ber-hash (/assets/*): Cache-First agar loading instan & offline-ready
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      cacheFirst(request, STATIC_CACHE).catch(() => caches.match(request))
    );
    return;
  }

  // Aset statis lain (ikon, manifest, dll): Stale-While-Revalidate
  event.respondWith(staleWhileRevalidate(request, STATIC_CACHE));
});
