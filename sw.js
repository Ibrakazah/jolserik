// Jolserik service worker: cache-first app shell (versioned) + park packs in a separate, persistent cache.
// Bump VERSION on every release; packs are downloaded by the page into PACKS ("Скачать для офлайна").
const VERSION = "v2";
const SHELL_CACHE = "jolserik-shell-" + VERSION;
const PACKS = "jolserik-packs-v1";
const SHELL = [
  "./",
  "index.html",
  "admin.html",
  "manifest.webmanifest",
  "css/style.css",
  "js/app.js",
  "js/admin.js",
  "js/i18n.js",
  "js/geo.js",
  "js/map.js",
  "js/graph.js",
  "js/sun.js",
  "js/cluster.js",
  "js/reports.js",
  "vendor/qrcode.js",
  "vendor/jsQR.js",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "packs/index.json",
  "data/demo_reports.json",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("jolserik-shell-") && k !== SHELL_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  if (req.cache === "no-store") return; // explicit pack download goes to the network
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).catch(() => (req.mode === "navigate" ? caches.match("index.html") : Response.error()));
    })
  );
});
