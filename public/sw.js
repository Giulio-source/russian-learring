/*
 * Service worker of the PWA. The whole app (code + Excel) is a single
 * index.html, so the strategy is simple:
 * - the page: network first (with a timeout), so every launch with a
 *   connection gets the latest version from GitHub Pages; offline it falls
 *   back to the last copy saved here;
 * - Google Fonts: cache first, refreshed in the background;
 * - other files (manifest, icons): cache first.
 * Bump CACHE only to drop old caches; updates of the app don't need it.
 */
const CACHE = "ruapp-v1";
const CORE = ["./", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-180.png"];
const NETWORK_TIMEOUT = 4000;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/** Network with a timeout; saves a good response under `key`. */
function fromNetwork(request, key) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), NETWORK_TIMEOUT);
    fetch(request).then(res => {
      clearTimeout(timer);
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(key, copy));
      }
      resolve(res);
    }, err => { clearTimeout(timer); reject(err); });
  });
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // The app page: always try the latest version first.
  if (req.mode === "navigate" && url.origin === location.origin) {
    e.respondWith(
      fromNetwork(req, "./").catch(() => caches.match("./").then(r => r || Response.error())),
    );
    return;
  }

  // Google Fonts (CSS and font files): cached copy right away, refreshed in the background.
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; });
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net;
    }));
    return;
  }

  // Other files of the app: cache first.
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
  }
});
