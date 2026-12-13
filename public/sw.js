/* Gym App – Offline-App-Shell.
 * HTML: Netzwerk zuerst, offline die zuletzt gespeicherte Seite (Updates kommen sofort an).
 * Gehashte Build-Dateien, Icons, Bilder: Cache zuerst (Dateinamen aendern sich bei neuen Builds).
 * Nie gecacht: /api (z. B. Open-Food-Facts-Proxy) und fremde Hosts – Lebensmittelsuche braucht Netz.
 */
const CACHE_NAME = 'gymapp-shell-v1';
const SHELL_URLS = ['/', '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_URLS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('gymapp-shell-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

const isStaticAsset = (url) => (
  url.pathname.startsWith('/_expo/')
  || url.pathname.startsWith('/assets/')
  || url.pathname.startsWith('/icons/')
  || /\.(?:js|css|png|webp|jpg|jpeg|svg|ttf|woff2?|ico)$/.test(url.pathname)
);

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy));
          }
          return response;
        })
        .catch(() => caches.match('/').then((cached) => cached || Response.error())),
    );
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })),
    );
  }
});
