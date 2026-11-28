/**
 * Service Worker — SKSJ Annual Dinner 2026 Digital Photobooth (v3.0.0)
 * Precaches application shell, school crest, and all 6 ArtCraft VectorCraft WebP frames.
 * Never caches user photographs, POST uploads, or external API calls.
 */

const CACHE_VERSION = 'sksj-photobooth-v3.2.0';

const CORE_SHELL = [
  './',
  './index.html',
  './config.js',
  './manifest.webmanifest',
  './assets/textures/hero-editorial.webp',
  './assets/textures/paper-ivory-texture.webp',
  './assets/icons/sksj-logo.png',
  './assets/icons/favicon-32.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/frames/midnight-noir-portrait.webp',
  './assets/frames/midnight-noir-group.webp',
  './assets/frames/midnight-noir-strip.webp',
  './assets/frames/timeless-ivory-portrait.webp',
  './assets/frames/timeless-ivory-group.webp',
  './assets/frames/timeless-ivory-strip.webp',
  './assets/frames/midnight-navy-portrait.webp',
  './assets/frames/midnight-navy-group.webp',
  './assets/frames/midnight-navy-strip.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) =>
        Promise.allSettled(
          CORE_SHELL.map((url) => cache.add(new Request(url, { cache: 'reload' })))
        )
      )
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
            .filter((key) => key.startsWith('sksj-photobooth-') && key !== CACHE_VERSION)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put('./index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  if (url.pathname.endsWith('/config.js')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
