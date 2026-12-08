const CACHE_NAME = "kabisa-scanner-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./scanner.css",
  "./scanner.js",
  "../css/style.css",
  "../js/config.js",
  "../js/logic.js",
  "../js/vendor/jsQR.js"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          return k !== CACHE_NAME ? caches.delete(k) : Promise.resolve();
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (event) {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Biarkan panggilan ke Apps Script / domain eksternal langsung ke jaringan
  if (url.origin !== self.location.origin) return;

  // Network-first agar update Vercel selalu masuk saat online, fallback ke cache saat offline
  event.respondWith(
    fetch(req)
      .then(function (networkRes) {
        if (networkRes && networkRes.ok) {
          const copy = networkRes.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, copy);
          });
        }
        return networkRes;
      })
      .catch(function () {
        return caches.match(req);
      })
  );
});