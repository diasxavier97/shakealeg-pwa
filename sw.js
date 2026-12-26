// Minimal service worker so the app can be installed. It does not store anything,
// and clears any cache left by the earlier version of this app.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => { e.respondWith(fetch(e.request)); });
