// Minimal service worker: makes BreakAssist installable and shows the last-seen page offline.
// Firestore keeps its own offline cache, so data screens still work without a connection.
const CACHE = "breakassist-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.url.includes("/api/")) return;
  const isAsset = req.url.includes("/_next/static/");
  event.respondWith(
    (isAsset ? caches.match(req) : Promise.resolve(undefined)).then(
      (cached) =>
        cached ||
        fetch(req)
          .then((res) => {
            if (res.ok && (isAsset || req.mode === "navigate")) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          })
          .catch(() => caches.match(req).then((r) => r || caches.match("/home"))),
    ),
  );
});
