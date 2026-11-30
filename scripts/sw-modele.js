/* Service worker Laurier — généré au build (voir vite.config.ts). Hors ligne complet. */
const CACHE = 'laurier-__HASH__';
const FICHIERS = __FICHIERS__;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k.startsWith('laurier-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // Réseau d'abord pour la page (mises à jour rapides), cache en secours.
    e.respondWith(fetch(req).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./app/'))));
    return;
  }
  e.respondWith(caches.match(req).then((r) => r || fetch(req)));
});
