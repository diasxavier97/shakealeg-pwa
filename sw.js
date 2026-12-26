// Clears any old service worker/cache from the earlier version of this app, then removes itself.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  (await self.clients.matchAll()).forEach(c => c.navigate(c.url));
})()));
