// FLOWA — service worker : l'application s'ouvre même sans réseau (dernière version chargée).
// Stratégie "réseau d'abord" : on sert toujours la version en ligne si possible, jamais d'API en cache.
const CACHE = "flowa-v1.1";
const SHELL = ["/app", "/app.js", "/app.css", "/theme.css", "/supabase.js", "/icon.svg", "/manifest.json"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request).then((m) => m || caches.match("/app"))));
});
