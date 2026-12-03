/* Worthub service worker — offline dictionary + app shell. */
const VERSION = 'worthub-v1';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/og-image.svg'];
const CACHE = `${VERSION}-shell`;
const DATA = `${VERSION}-data`;
const IMAGES = `${VERSION}-images`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()).catch(() => undefined)
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

const cacheFirst = (event, cacheName) => event.respondWith(
  caches.match(event.request).then((cached) => {
    if (cached) return cached;
    return fetch(event.request).then((response) => {
      if (response.ok && response.type === 'basic') {
        const copy = response.clone();
        caches.open(cacheName).then((cache) => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => caches.match('/index.html'));
  })
);

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Dictionary/level data stays available offline after the first visit.
  if (url.pathname.startsWith('/api/')) {
    if (url.pathname.includes('/auth/') || url.pathname.includes('/me/') || url.pathname.includes('/admin')) return;
    cacheFirst(event, DATA);
    return;
  }
  if (url.pathname.startsWith('/uploads/') || url.searchParams.has('query')) {
    cacheFirst(event, IMAGES);
    return;
  }
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put('/index.html', copy));
        return response;
      }).catch(() => caches.match('/index.html'))
    );
    return;
  }
  cacheFirst(event, CACHE);
});
