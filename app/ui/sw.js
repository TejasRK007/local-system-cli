/**
 * Service Worker for Attendance Check-in PWA.
 *
 * Strategy: Network-first for all attendance routes.
 * Attendance requires a live server connection (rotating tokens),
 * so we never serve stale cached responses for API or check-in pages.
 * Static assets (icons, fonts) are cached for performance.
 */

const CACHE_NAME = "attendance-pwa-v2";
const STATIC_ASSETS = [
  "/attendance/student",
  "/attendance/checkin",
  "/ui/assets/icon-192.png",
  "/ui/assets/icon-512.png",
  "/manifest.json",
];

// Install: pre-cache static shell assets
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch(() => {
        // Non-fatal: some assets may not exist yet during first install
      });
    })
  );
});

// Activate: clean up old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Fetch: network-first for API and check-in; cache-first for static assets
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Always network-first for API and dynamic attendance endpoints
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/attendance/")
  ) {
    event.respondWith(
      fetch(event.request).catch(() => {
        return new Response(
          JSON.stringify({
            success: false,
            error: "No network connection. Attendance requires a live connection.",
          }),
          {
            status: 503,
            headers: { "Content-Type": "application/json" },
          }
        );
      })
    );
    return;
  }

  // Cache-first for static assets (icons, manifest)
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request);
    })
  );
});

