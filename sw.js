// Offline-Speicher: Die App funktioniert nach dem ersten Öffnen auch ohne Internet.
// Seiten kommen zuerst aus dem Netz (neueste Version), ohne Netz aus dem Speicher.
const CACHE = "flaechenwaechter-v3";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./icon.svg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, { cache: "reload" })))));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    const old = keys.filter(k => k !== CACHE);
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim();
    // Nach einem Update offene Fenster einmal neu laden, damit die neue Version sofort sichtbar ist.
    if (old.length) {
      const wins = await self.clients.matchAll({ type: "window" });
      wins.forEach(w => { if (w.navigate) w.navigate(w.url).catch(() => {}); });
    }
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put("./index.html", copy)); }
      return res;
    }).catch(() => caches.match("./index.html")));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (new URL(req.url).origin === location.origin && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })).catch(() => Response.error()));
});
