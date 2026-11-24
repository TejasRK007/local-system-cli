/**
 * PWA Web Manifest and Service Worker templates.
 */

export function getManifestJson() {
  return JSON.stringify({
    name: "Live Attendance Check-in",
    short_name: "Attendance",
    start_url: "/student",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#2563eb",
    description: "Verified classroom live dynamic attendance check-in",
    icons: [
      {
        src: "/ui/assets/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any maskable"
      },
      {
        src: "/ui/assets/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable"
      },
      {
        src: "/ui/assets/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any"
      }
    ]
  }, null, 2);
}

export function getServiceWorkerJs() {
  return `
const CACHE_NAME = 'attendance-sw-v60';
const PRECACHE_ASSETS = [
  '/student',
  '/manifest.json',
  '/ui/assets/icon-192.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Network-only for API requests and Lecturer portal pages
  if (url.pathname.startsWith('/api/') || url.pathname === '/' || url.pathname.startsWith('/lecturer') || url.pathname.startsWith('/ledger')) {
    return event.respondWith(fetch(event.request));
  }

  // Network-first for student pages, fallback to cache
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && event.request.method === 'GET') {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            return caches.match('/student');
          }
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        });
      })
  );
});
`;
}

export function getAppIconSvg(size = 192) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="22" fill="#2563eb" />
  <circle cx="50" cy="50" r="36" fill="#1d4ed8" />
  <path d="M30 52 L43 65 L70 38" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />
  <circle cx="50" cy="22" r="4" fill="#60a5fa" />
</svg>`;
}

