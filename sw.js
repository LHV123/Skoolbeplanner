/* Bump CACHE_VERSION when a new version is deployed. */
var CACHE_VERSION = "v14";
var CACHE_NAME = "skoolbeplanner-" + CACHE_VERSION;
var ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-192.png",
  "./icon-maskable-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE_NAME).then(function (cache) {
    return cache.addAll(ASSETS);
  }));
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) {
      return key !== CACHE_NAME;
    }).map(function (key) {
      return caches.delete(key);
    }));
  }).then(function () {
    return self.clients.claim();
  }));
});

function sameOrigin(url) {
  return url.origin === self.location.origin;
}

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (!sameOrigin(url)) return; /* workers.dev and other APIs stay network-only */
  if (url.pathname.slice(-6) === "/sw.js" || url.pathname === "/sw.js") return;

  event.respondWith(caches.open(CACHE_NAME).then(function (cache) {
    return cache.match(req).then(function (cached) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(function () {
        if (cached) return cached;
        if (req.mode === "navigate") return cache.match("./index.html");
        return cached;
      });
      if (cached) return cached;
      return network;
    });
  }));
});
