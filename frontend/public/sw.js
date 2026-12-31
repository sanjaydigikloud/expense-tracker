// Service worker: saves the whole app on the phone so it opens with no internet.
// (Your expenses are stored separately, on the device, by the app itself.)

const CACHE = "ex-tracker-v3.1";
const CORE = [
  "/",
  "/logo.svg",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
];

// On install, save the page plus the script and style files it uses.
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(CORE);
      const html = await (await cache.match("/")).text();
      const assets = [...new Set(html.match(/\/assets\/[^"')\s]+/g) || [])];
      await cache.addAll(assets);
    })()
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;

  // Pages: use the network when online (to pick up updates), otherwise the saved copy.
  // Only a real copy of this app is accepted: error pages (e.g. "service suspended")
  // fall back to the saved copy, so the app keeps opening even if the website goes away.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(async (res) => {
          const html = res.ok && (res.headers.get("content-type") || "").includes("text/html") ? await res.clone().text() : "";
          if (html.includes('<div id="root">')) {
            caches.open(CACHE).then((c) => c.put("/", res.clone()));
            return res;
          }
          return (await caches.match("/")) || res;
        })
        .catch(() => caches.match("/"))
    );
    return;
  }

  // Everything else: saved copy first, refreshed in the background.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
