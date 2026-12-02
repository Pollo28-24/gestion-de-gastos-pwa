const CACHE_VERSION = "v1";
const STATIC_CACHE = `gastos-static-${CACHE_VERSION}`;
const PAGES_CACHE = `gastos-pages-${CACHE_VERSION}`;
const ACTIVE_CACHES = new Set([STATIC_CACHE, PAGES_CACHE]);

const PRECACHE_ASSETS = [
  "/",
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon-72x72.png",
  "/icons/icon-96x96.png",
  "/icons/icon-128x128.png",
  "/icons/icon-144x144.png",
  "/icons/icon-152x152.png",
  "/icons/icon-192x192.png",
  "/icons/icon-384x384.png",
  "/icons/icon-512x512.png",
  "/icons/icon-maskable-192x192.png",
  "/icons/icon-maskable-512x512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_ASSETS.map((url) =>
            cache.add(new Request(url, { cache: "reload" })).catch(() => null),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("gastos-") && !ACTIVE_CACHES.has(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object") return;

  if (data.type === "CACHE_ASSETS" && Array.isArray(data.urls)) {
    const urls = data.urls.filter(
      (item) => typeof item === "string" && item.startsWith("/"),
    );
    if (urls.length === 0) return;

    event.waitUntil(
      caches.open(STATIC_CACHE).then((cache) =>
        Promise.allSettled(
          urls.map(async (url) => {
            const existing = await cache.match(url);
            if (existing) return;
            const res = await fetch(url);
            if (res.ok) {
              await cache.put(url, res);
            }
          }),
        ),
      ),
    );
    return;
  }

  if (data.type === "SHOW_BUDGET_ALERT" && data.payload) {
    const { title, body, tag } = data.payload;
    if (typeof title !== "string" || typeof body !== "string") return;

    event.waitUntil(
      self.registration.showNotification(title, {
        body,
        icon: "/icons/icon-192x192.png",
        badge: "/icons/icon-96x96.png",
        tag: typeof tag === "string" ? tag : "budget-threshold-alert",
        renotify: true,
        data: { url: "/" },
      }),
    );
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl =
    event.notification.data && typeof event.notification.data.url === "string"
      ? event.notification.data.url
      : "/";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ("focus" in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      }),
  );
});

async function networkFirst(request, cacheName, fallbackUrl) {
  const pageCache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) {
      pageCache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await pageCache.match(request);
    if (cached) return cached;

    const staticCache = await caches.open(STATIC_CACHE);
    const rootFallback = await staticCache.match(request.url);
    if (rootFallback) return rootFallback;

    const homeFallback = await staticCache.match("/");
    if (homeFallback) return homeFallback;

    if (fallbackUrl) {
      const offlinePage = await staticCache.match(fallbackUrl);
      if (offlinePage) return offlinePage;
    }

    return new Response("Sin conexión disponible", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) {
    cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, PAGES_CACHE, "/offline"));
    return;
  }

  const isStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest";

  if (isStaticAsset) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
  }
});
