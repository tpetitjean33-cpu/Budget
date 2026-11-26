/*
  Transition hors Service Worker.

  Cette version remplace l'ancien Service Worker, supprime ses caches
  et se désinscrit immédiatement. L'application utilisera ensuite les
  fichiers directement depuis GitHub Pages : les mises à jour seront
  visibles après un simple rechargement, sans cache applicatif persistant.
*/
self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    // On supprime uniquement les caches de Mes enveloppes.
    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames
        .filter(name => name.startsWith("mes-enveloppes-"))
        .map(name => caches.delete(name))
    );

    // On retire le Service Worker : il ne sera plus utilisé.
    await self.registration.unregister();

    // On laisse les pages ouvertes terminer leur transition.
    await self.clients.claim();
  })());
});
