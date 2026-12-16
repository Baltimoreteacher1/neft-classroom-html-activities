// Offline support for The Language Page front layer. Registered with scope "/" (the page is served with
// Service-Worker-Allowed: /), but it only ever answers front-layer URLs; every other request (the Practice Lab, the
// Teacher Hub, /api/...) goes to the network untouched because this worker does not call respondWith for it.
// Pages: network first, cached copy when offline. Assets and fonts: cached copy first, refreshed in the background.
const CACHE = "lp-front-v34";
const FRONT = /^\/(?:$|practice\/|tools\/|content\/|access-guide\/|about\/|search\/|styleguide\/|family\/postcard\/)/;
const ASSET = /^\/(?:lp\/assets\/|shared\/qr\/qr-code\.mjs$|assets\/fonts\/|assets\/rive\/rive-stage\.js$|access-practice-lab\/pictures\/atlas\/)/;
const CATALOG = "/lp/assets/teachback/catalog.json";
const PRECACHE = [
  "/",
  "/practice/",
  "/tools/",
  "/content/",
  "/access-guide/",
  // Teach-Back Postcard family view and builder: the page and everything they need, so a postcard opens offline.
  // The postcard itself is the URL fragment, which is never part of a request or a cache key.
  "/family/postcard/",
  "/lp/assets/teachback/family.js",
  "/lp/assets/teachback/codec.js",
  "/lp/assets/teachback/teachback.css",
  "/lp/assets/teachback/catalog.json",
  "/shared/qr/qr-code.mjs",
  "/lp/assets/teachback/builder.js",
  "/lp/assets/teachback/builder.css",
  "/lp/assets/site.css",
  "/lp/assets/a11y-profile.css",
  "/lp/assets/a11y-profile.js",
  "/lp/assets/a11y-panel.js",
  "/lp/assets/a11y-panel.css",
  "/lp/assets/a11y-extras.js",
  "/lp/assets/a11y-lowdata.js",
  "/lp/assets/prefs.js",
  "/lp/assets/site.js",
  "/lp/assets/lib.js",
  "/lp/assets/lang.js",
  "/lp/assets/practice.js",
  "/lp/assets/my-level.js",
  "/shared/activity-tools/activity-tools.js",
  "/shared/activity-tools/activity-tools.css",
  "/shared/activity-tools/dom.js",
  "/shared/activity-tools/level.js",
  "/shared/activity-tools/recorder.js",
  "/shared/activity-tools/sketch-pad.js",
  "/lp/assets/retell.js",
  "/lp/assets/retell-model.js",
  "/lp/assets/retell.css",
  "/lp/assets/wordlab.js",
  "/lp/assets/tryit.js",
  "/lp/assets/wordlab.css",
  "/lp/assets/pathfinder.js",
  "/lp/assets/language-lens.js",
  // Language Worlds: the Idea Architect panel and its blueprint work offline; the 3D view needs three.js, which is
  // fetched (and HTTP-cached) only when a world opens.
  "/lp/assets/worlds/architect.js",
  "/lp/assets/worlds/architect-model.js",
  "/lp/assets/worlds/architect-text.js",
  "/lp/assets/worlds/architect-3d.js",
  "/lp/assets/worlds/stage3d.js",
  "/lp/assets/worlds/worlds.css",
  "/lp/assets/search-core.js",
  "/lp/assets/search-filters.js",
  "/lp/assets/palette.js",
  "/lp/assets/class-profile.js",
  "/lp/assets/icons.svg",
  "/lp/assets/luma/luma.js",
  "/lp/assets/luma/entry.js",
  "/lp/assets/luma/family-visuals.js",
  "/lp/assets/luma/practice-loop.js",
  "/lp/assets/luma/practice-moves.js",
  "/lp/assets/luma/luma.css",
  "/lp/assets/luma/panel.js",
  "/lp/assets/luma/agent.js",
  "/lp/assets/luma/avatar.js",
  "/lp/assets/luma/contract.js",
  "/lp/assets/luma/knowledge.js",
  "/lp/assets/luma/ui.js",
  "/assets/rive/rive-stage.js",
  "/lp/assets/luma/es-key.js",
  "/lp/assets/luma/es-approved.generated.js",
  "/lp/assets/luma/find.js",
  "/lp/assets/luma/practice-index.generated.js",
  "/lp/assets/luma/voice.js",
  "/lp/assets/luma/actions.js",
  "/lp/assets/luma/canvas.js",
  "/lp/assets/luma/canvas-art.js",
  "/lp/assets/luma/lessons.js",
  "/lp/assets/luma/studio.js",
  "/lp/assets/luma/scenarios.js",
  "/lp/assets/luma/together.js",
  "/lp/assets/luma/activities.js",
  "/lp/assets/luma/school.js",
  "/lp/assets/luma/settings.js",
  "/lp/assets/luma/icons.js",
  "/lp/assets/luma/chat.js",
"/lp/assets/luma/demos.js",
"/lp/assets/luma/demo-art.js",
"/lp/assets/luma/demo-player.js",
  "/lp/assets/luma/hub.js",
  "/lp/assets/luma/journey.js",
  "/lp/assets/luma/mic.js",
  "/lp/assets/luma/phrases.js",
  "/lp/assets/luma/phrasebook.js",
  "/lp/assets/luma/letter.js",
  "/lp/assets/luma/letterview.js",
  "/lp/assets/luma/meeting.js",
  "/lp/assets/luma/readalong.js",
  "/lp/assets/luma/stories.js",
  "/lp/assets/luma/report.js",
  "/lp/assets/luma/week.js",
  "/lp/assets/luma/homework.js",
  "/lp/assets/luma/talk.js",
  "/lp/assets/luma/files.js",
  "/lp/assets/luma/upload.js",
  "/lp/assets/luma/wordquiz.js",
  "/access-guide/families/luma/",
  "/lp/assets/game/runtime.js",
  "/lp/assets/game/game.css",
  "/lp/assets/activity/runtime.js",
  "/lp/assets/activity/activity.css",
  "/access-practice-lab/pictures/atlas/scene-home.svg",
  "/access-practice-lab/pictures/atlas/scene-listening.svg",
  "/access-practice-lab/pictures/atlas/scene-reading.svg",
  "/access-practice-lab/pictures/atlas/scene-speaking.svg",
  "/access-practice-lab/pictures/atlas/scene-writing.svg",
  "/access-practice-lab/pictures/atlas/scene-educators.svg",
  "/access-practice-lab/pictures/atlas/scene-families.svg",
  "/access-practice-lab/pictures/atlas/aud-student.svg",
  "/access-practice-lab/pictures/atlas/aud-educator.svg",
  "/access-practice-lab/pictures/atlas/aud-esol-educator.svg",
  "/access-practice-lab/pictures/atlas/grade-2-3.svg",
  "/access-practice-lab/pictures/atlas/grade-4-5.svg",
  "/access-practice-lab/pictures/atlas/grade-6-8.svg",
  "/access-practice-lab/pictures/atlas/subject-math.svg",
  "/access-practice-lab/pictures/atlas/subject-science.svg",
  "/access-practice-lab/pictures/atlas/subject-ela.svg",
  "/access-practice-lab/pictures/atlas/subject-social.svg",
  "/access-practice-lab/pictures/atlas/emblem-listening.svg",
  "/access-practice-lab/pictures/atlas/emblem-reading.svg",
  "/access-practice-lab/pictures/atlas/emblem-speaking.svg",
  "/access-practice-lab/pictures/atlas/emblem-writing.svg",
  "/access-practice-lab/pictures/atlas/state-complete.svg",
  "/access-practice-lab/pictures/atlas/tool-game.svg",
  "/access-practice-lab/pictures/atlas/tool-activity.svg",
  "/access-practice-lab/pictures/atlas/tool-frames.svg",
  "/access-practice-lab/pictures/atlas/tool-scaffold.svg",
  "/access-practice-lab/pictures/atlas/tool-scores.svg",
  "/access-practice-lab/pictures/atlas/tool-cards.svg",
  "/access-practice-lab/pictures/atlas/tool-organizer.svg",
  "/access-practice-lab/pictures/atlas/tool-readiness.svg",
  "/access-practice-lab/pictures/atlas/tool-warmup.svg",
  "/access-practice-lab/pictures/atlas/tool-playlist.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // "reload": a new version must not be filled from the browser's HTTP cache (assets are cached for hours),
      // or a returning family gets new pages driving old modules.
      // One by one, not addAll: addAll is all-or-nothing, so one missing file would leave the whole cache empty.
      .then((c) =>
        Promise.allSettled(PRECACHE.map((u) => c.add(new Request(u, { cache: "reload" })))),
      )
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith("lp-front-") && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // The postcard catalog changes when teachers' activities change: network first, so a new postcard's key is found,
  // and the cached copy when offline.
  if (url.pathname === CATALOG) {
    event.respondWith(
      fetch(req, { cache: "no-cache" })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(CATALOG, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(CATALOG)) || Response.error()),
    );
    return;
  }
  if (ASSET.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        // Stored without a fragment (an SVG sprite's "#i-search", never part of the request), so Cache Storage
        // holds no fragment at all.
        const key = url.origin + url.pathname + url.search;
        const hit = await cache.match(key);
        const fresh = fetch(req, { cache: "no-cache" }) // revalidate, never write an HTTP-cached old copy back
          .then((res) => {
            if (res.ok) cache.put(key, res.clone());
            return res;
          })
          .catch(() => hit);
        return hit || fresh;
      }),
    );
    return;
  }
  if (req.mode === "navigate" && FRONT.test(url.pathname)) {
    const pageKey = url.origin + url.pathname;
    event.respondWith(
      fetch(req)
        .then((res) => {
          // Clone before returning: the page consumes the body, so a later clone would throw and nothing is cached.
          // The key is origin + path only: never a query and never a fragment (a postcard lives in the fragment).
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(pageKey, copy));
          }
          return res;
        })
        .catch(
          async () =>
            (await caches.match(pageKey)) ||
            (await caches.match(req, { ignoreSearch: true })) ||
            (await caches.match("/")) ||
            Response.error(),
        ),
    );
  }
});
