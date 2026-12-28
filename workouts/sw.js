/* Service worker for the Workouts app only. Scope is /workouts/, so it does not control Life OS. */
const VERSION = '20261228c';
const CACHE = `workouts-app-${VERSION}`;
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/icon.svg',
  `../styles.css?v=${VERSION}`,
  `../theme.js?v=${VERSION}`,
  `../workout-model.js?v=${VERSION}`,
  `../workout.js?v=${VERSION}`,
  `../assets/workout-alert.wav?v=${VERSION}`,
  '../config.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.116.0/dist/umd/supabase.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(ASSETS.map((url) => cache.add(url).catch(() => null)));
    try {
      const response = await fetch('../assets/exercises/index.json');
      if (response.ok) {
        const list = await response.clone().json();
        await cache.put('../assets/exercises/index.json', response);
        await Promise.all(list.map((url) => cache.add(`../${url.replace(/^\.\//, '')}`).catch(() => null)));
      }
    } catch (error) { /* photos can load from the network */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('workouts-app-') && key !== CACHE).map((key) => caches.delete(key)));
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
  if (!url.pathname.includes('/workouts/') && !url.pathname.includes('/assets/exercises/') && !pinnedLibrary && !url.pathname.endsWith('/styles.css') && !url.pathname.endsWith('/workout.js') && !url.pathname.endsWith('/workout-model.js') && !url.pathname.endsWith('/config.js') && !url.pathname.endsWith('/theme.js')) return;
  event.respondWith((async () => {
    const cached = await caches.match(request);
    try {
      const response = await fetch(request);
      if (response && response.ok && url.origin === self.location.origin) {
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
