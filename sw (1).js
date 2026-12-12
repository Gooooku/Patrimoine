const CACHE_NAME = 'patrimoine-v31';
const ASSETS = [
  './',
  './index.html'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // Pour les appels d'API externes (Cloudflare worker, Yahoo, etc.) :
  // toujours passer par le réseau, ne jamais cacher.
  if (!sameOrigin) {
    event.respondWith(fetch(req));
    return;
  }

  // Pour les ressources de l'app (même origine) :
  // network-first pour avoir les dernières versions, fallback cache si offline.
  event.respondWith(
    fetch(req).then(res => {
      if (res.ok) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(req, clone));
      }
      return res;
    }).catch(() => caches.match(req))
  );
});
