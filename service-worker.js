// =============================================
//  TaskFamily — Service Worker
//  Stratégie : Cache First + mise à jour réseau
// =============================================

const CACHE_NAME = 'taskfamily-v1';

// Fichiers à mettre en cache au premier chargement
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json'
];

// ── Installation : mise en cache des ressources ──
self.addEventListener('install', (event) => {
  console.log('[ServiceWorker] Installation...');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[ServiceWorker] Mise en cache des fichiers');
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting(); // Activation immédiate
});

// ── Activation : nettoyage des anciens caches ──
self.addEventListener('activate', (event) => {
  console.log('[ServiceWorker] Activation...');
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => {
            console.log('[ServiceWorker] Suppression ancien cache :', name);
            return caches.delete(name);
          })
      )
    )
  );
  self.clients.claim(); // Prise de contrôle immédiate
});

// ── Fetch : Cache First, fallback réseau ──
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Ressource trouvée dans le cache → on la retourne
        return cachedResponse;
      }
      // Sinon on va chercher sur le réseau
      return fetch(event.request).then((networkResponse) => {
        // On met en cache la nouvelle ressource pour la prochaine fois
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === 'basic'
        ) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      }).catch(() => {
        // Hors-ligne et pas en cache : page de fallback
        return caches.match('./index.html');
      });
    })
  );
});
