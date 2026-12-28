/* Monster Math Academy — service worker (offline app shell) */
const CACHE = "mma-studio-v6";

/* Stable shell assets. Hashed Vite build files (JS/CSS) change every build, so
   they are not listed: install reads their names from the game page, because the
   first visit loads them before this worker is in control. */
const SHELL = [
  "./",
  "./offline.html",
  "./rematch.js",
  "./rematch.css",
  "./manifest.webmanifest",
  "/assets/game-studio.js?v=20261016",
  "/assets/game-studio.css?v=20261002",
  "/assets/fonts/atkinson-hyperlegible-fredoka-bba435.css",
  "./art/char-sprout.png",
  "./art/char-ember.png",
  "./art/char-frost.png",
  "./art/world-bg.png",
];

/* The host redirects .html addresses, and a browser will not answer a page load
   with a redirected response, so keep a plain copy instead. */
async function keep(cache, url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const { headers } = response;
  await cache.put(
    url,
    response.redirected ? new Response(await response.blob(), { headers }) : response,
  );
}

async function precache() {
  const cache = await caches.open(CACHE);
  await Promise.all(SHELL.map((url) => keep(cache, url)));
  const page = await (await cache.match("./")).text();
  const built = [...page.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)];
  await Promise.all(built.map((match) => keep(cache, match[1])));
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("mma-") && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only handle same-origin GET requests.
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Save-code sync is network-only — never cache or intercept API responses.
  if (url.pathname.startsWith("/api/")) return;

  // Network-first for navigations; fall back to the cached app shell offline,
  // and to a friendly static offline page if even that isn't cached yet
  // (a corrupted/never-populated cache shouldn't dead-end into a browser
  // error page).
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const shell = await caches.match("./");
        return shell || (await caches.match("./offline.html"));
      }),
    );
    return;
  }

  // Cache-first for other same-origin static assets; populate cache on miss.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        // Only cache successful, basic (same-origin) responses.
        if (response && response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
