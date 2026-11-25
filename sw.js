// Jolserik service worker: cache-first app shell (versioned) + park packs in a separate, persistent cache.
// VERSION = hash of all SHELL files, written by `python3 scripts/bump_sw.py`; scripts/check.py fails if it is stale.
// Packs are downloaded by the page into PACKS ("Скачать для офлайна") and checked against packs/index.json build hashes.
const VERSION = "499845ab6d";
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
  "js/theme.js",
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
  "packs/hero.json",
  "packs/kolsai-preview.svg",
  "packs/charyn-preview.svg",
  "packs/ilealatau-preview.svg",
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

// index.json and demo data change with every data build: network-first, fall back to the cache offline
const NETWORK_FIRST = [/\/packs\/(index|hero)\.json$/, /\/data\/[^/]+\.json$/];

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (req.cache === "no-store") return; // explicit pack download goes to the network
  if (NETWORK_FIRST.some((re) => re.test(url.pathname))) {
    // in the mountains a request can hang for a long time: give the network 3 s, then use the cache
    const net = fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(SHELL_CACHE).then((c) => c.put(req, copy)); }
      return res;
    });
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 3000));
    e.respondWith(
      Promise.race([net, timeout]).catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => hit || net.catch(() => Response.error())))
    );
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).catch(() => (req.mode === "navigate" ? caches.match("index.html") : Response.error()));
    })
  );
});
