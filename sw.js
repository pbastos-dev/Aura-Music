const CACHE = "aura-music-v1";
const SHELL = [
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// App-shell strategy: cache-first for our own files, network-first (no caching)
// for everything else (API calls, audio streams).
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  const isOwnFile = url.origin === self.location.origin;

  if (!isOwnFile) return; // let API/audio requests go straight to network

  e.respondWith(
    caches.match(e.request).then((cached) => {
      return (
        cached ||
        fetch(e.request)
          .then((res) => {
            const clone = res.clone();
            caches.open(CACHE).then((cache) => cache.put(e.request, clone));
            return res;
          })
          .catch(() => cached)
      );
    })
  );
});
