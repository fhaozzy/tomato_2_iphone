const STATIC_CACHE = "td-static-v1";
const RUNTIME_CACHE = "td-runtime-v1";
const APP_SHELL = ["/", "/index.html", "/manifest.webmanifest", "/apple-touch-icon.png"];

self.addEventListener("install", (event: Event) => {
  const installEvent = event as ExtendableEvent;
  installEvent.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event: Event) => {
  const activateEvent = event as ExtendableEvent;
  activateEvent.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== STATIC_CACHE && k !== RUNTIME_CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event: Event) => {
  const fetchEvent = event as FetchEvent;
  const req = fetchEvent.request;
  if (req.method !== "GET") return;

  if (req.mode === "navigate") {
    fetchEvent.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(req, clone));
          return res;
        })
        .catch(async () => (await caches.match(req)) ?? (await caches.match("/index.html")) ?? Response.error())
    );
    return;
  }

  fetchEvent.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (new URL(req.url).origin === self.location.origin) {
            const clone = res.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => Response.error());
    })
  );
});

export {};
