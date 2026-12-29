// سيرفس وركر بسيط: HTML شبكة أولًا (عشان التحديثات توصل)، والأصول من الكاش
var CACHE = "learn75-v2";
var CORE = [
  "/learn/",
  "/learn/index.html",
  "/learn/library.html",
  "/learn/manifest.webmanifest",
  "/learn/icons/icon-192.png",
  "/learn/icons/icon-512.png",
  "/learn/icons/icon-maskable-512.png",
  "/learn/icons/apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(CORE).catch(function () {});
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  var accept = req.headers.get("accept") || "";
  var isManifest = req.destination === "manifest" || url.pathname.indexOf("manifest.webmanifest") !== -1;
  var isHTML = req.mode === "navigate" || accept.indexOf("text/html") !== -1 || isManifest;

  if (isHTML) {
    // شبكة أولًا، والكاش احتياطي لو مفيش نت
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match("/learn/index.html");
        });
      })
    );
    return;
  }

  // الأصول: كاش أولًا
  event.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      });
    })
  );
});
