// Rhema Foundation service worker.
// Pages always come from the network so new posts show at once; when there is
// no connection the last copy (or offline.html) is shown instead.
// Site files are kept for quick repeat visits, and photos from the database
// are kept in their own cache, capped so the phone does not fill up.

const VERSION = 'v3';
const STATIC_CACHE = `rhema-static-${VERSION}`;
const PAGE_CACHE = `rhema-pages-${VERSION}`;
const IMAGE_CACHE = `rhema-images-${VERSION}`;
const IMAGE_LIMIT = 40;

const PRECACHE = [
  '/offline.html',
  '/css/style.css',
  '/css/screen.css',
  '/assets/icons/rhemalogo.png',
  '/assets/icons/app/icon-192.png',
];

const SUPABASE_IMAGES = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\//;
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = [STATIC_CACHE, PAGE_CACHE, IMAGE_CACHE];
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('rhema-') && !keep.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function trimCache(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await caches.match(fallbackUrl);
      if (fallback) return fallback;
    }
    throw err;
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const update = fetch(request).then((response) => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  });
  if (cached) {
    update.catch(() => {});
    return cached;
  }
  return update;
}

async function cacheFirst(request, cacheName, limit) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  // opaque responses (status 0) are fine to keep for <img> tags
  if (response.ok || response.type === 'opaque') {
    cache.put(request, response.clone());
    if (limit) trimCache(cacheName, limit);
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (url.pathname === '/sw.js' || url.pathname.endsWith('.webmanifest')) return;

    if (request.mode === 'navigate') {
      event.respondWith(networkFirst(request, PAGE_CACHE, '/offline.html'));
      return;
    }
    if (url.pathname.startsWith('/assets/')) {
      event.respondWith(staleWhileRevalidate(request, STATIC_CACHE));
      return;
    }
    if (url.pathname.startsWith('/css/') || url.pathname.startsWith('/js/')) {
      event.respondWith(networkFirst(request, STATIC_CACHE));
      return;
    }
    return;
  }

  // Photos stored in Supabase never change at the same address, so keep them.
  if (SUPABASE_IMAGES.test(request.url)) {
    event.respondWith(cacheFirst(request, IMAGE_CACHE, IMAGE_LIMIT));
    return;
  }
  if (FONTS.test(request.url)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
  }
  // Everything else (database, sign in, Paystack, forms) goes straight to the network.
});
