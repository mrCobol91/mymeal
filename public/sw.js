/* MyMeal — service worker minimal.
   Objectif : que l'app s'ouvre même sans réseau (la base reprend la main dès qu'il revient).
   Stratégie : network-first pour les pages et l'API, cache-first pour les fichiers statiques. */

const CACHE = 'mymeal-v1';
const ESSENTIELS = ['/', '/manifest.webmanifest', '/icons/icone.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ESSENTIELS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // L'API n'est jamais servie depuis le cache : on veut les vraies données.
  if (url.pathname.startsWith('/api/')) {
    e.respondWith(fetch(req).catch(() => new Response('{"base":false,"horsLigne":true}', {
      headers: { 'Content-Type': 'application/json' },
    })));
    return;
  }

  e.respondWith(
    fetch(req)
      .then((rep) => {
        const copie = rep.clone();
        caches.open(CACHE).then((c) => c.put(req, copie)).catch(() => {});
        return rep;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('/'))),
  );
});
