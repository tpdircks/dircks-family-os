/* Caches the app shell so a gym with a dropped signal can still open the page.
 * Workout rows are not stored here. The signed-in tab keeps its own outbox. */
const VERSION = '20261224a';
const CACHE = `family-os-${VERSION}`;
const ASSETS = [
  './',
  './index.html',
  `./styles.css?v=${VERSION}`,
  `./app.js?v=${VERSION}`,
  './config.js',
  './favicon.svg',
  `./theme.js?v=${VERSION}`,
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/icon.svg',
  `./health-model.js?v=${VERSION}`,
  `./physical.js?v=${VERSION}`,
  `./calendar-model.js?v=${VERSION}`,
  `./calendar.js?v=${VERSION}`,
  `./book-model.js?v=${VERSION}`,
  `./book.js?v=${VERSION}`,
  `./content-model.js?v=${VERSION}`,
  `./content.js?v=${VERSION}`,
  `./workout-model.js?v=${VERSION}`,
  `./workout-summary.js?v=${VERSION}`,
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.116.0/dist/umd/supabase.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(ASSETS.map((url) => cache.add(url).catch(() => null)));
    try {
      const response = await fetch('./assets/exercises/index.json');
      if (response.ok) {
        const list = await response.clone().json();
        await cache.put('./assets/exercises/index.json', response);
        await Promise.all(list.map((url) => cache.add(url).catch(() => null)));
      }
    } catch (error) { /* the shell still works without the photos */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const pinnedLibrary = url.href.includes('supabase-js@2.116.0');
  if (url.origin !== self.location.origin && !pinnedLibrary) return;
  if (url.hostname.endsWith('supabase.co')) return;
  if (url.pathname.includes('/workouts/')) return;
  event.respondWith((async () => {
    if (url.pathname.includes('/assets/exercises/')) {
      const photo = await caches.match(request);
      if (photo) return photo;
    }
    const cached = await caches.match(request);
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => null);
      }
      return response;
    } catch (error) {
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const home = await caches.match('./index.html');
        if (home) return home;
      }
      throw error;
    }
  })());
});
