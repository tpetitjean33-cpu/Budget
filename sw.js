/*
  Désactive l'ancien Service Worker et supprime les anciens caches de l'application.
*/
self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames
        .filter(name => name.startsWith("mes-enveloppes-"))
        .map(name => caches.delete(name))
    );
    await self.registration.unregister();
    await self.clients.claim();
  })());
});
