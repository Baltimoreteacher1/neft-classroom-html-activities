// Serve the ACCESS Practice Lab app shell for clean activity URLs such as
// /access-practice-lab/Listening/A/classroom-directions while leaving static
// assets (src/*.js, content/*.json, pictures/*.svg, styles.css) untouched.
//
// IMPORTANT: `app-shell` is an extensionless mirror of index.html — fetching it
// via ASSETS returns 200 directly, whereas fetching `/index.html` 308-redirects
// to `/` and loops. `app-shell` MUST be kept byte-identical to index.html (the
// build does this via tools/sync-access-shell.mjs). It previously drifted to a
// stale "6 activities" build with an empty panel while the hub was current.

/**
 * A module or stylesheet requested as `?v=<hash>` is addressed by the hash of its own bytes
 * (tools/sync-access-shell.mjs writes the first 6 hex of their SHA-256; tools/access-module-cache.test.mjs pins it;
 * 7-, 8- and 12-hex versions from older shells and offline caches are still checked the same way),
 * so the URL changes whenever the file does and the browser may keep it for a year without asking. The year is
 * granted only after the served bytes are checked against that hash: while a deploy switches over, a new page can
 * ask for a new hash and still receive the previous build's file, and an unchecked `immutable` would pin those old
 * bytes at the edge for a year (2026-11-12: thelanguagepage.com kept old intro-tour.css under the new hash). A
 * mismatch is sent `no-store` so the next request fetches again. Anything without a 5-, 6-, 7-, 8- or 12-hex version keeps the Pages
 * default (revalidate on every load): it is not content-addressed.
 */
import { withR2Media } from "../_lib/r2-media.js";
import { withCameraSelf } from "../_lib/security/csp.js";

/** The Home Word Hunt route: the only lab shell served with camera=(self). */
const WORD_HUNT = /^\/access-practice-lab\/word-hunt(?:\/|$)/i;

const CONTENT_HASH = /^(?:[0-9a-f]{5}|[0-9a-f]{6}|[0-9a-f]{7}|[0-9a-f]{8}|[0-9a-f]{12})$/;

async function sha12(buffer) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", buffer));
  return Array.from(digest.slice(0, 6), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Bundled lab chunks (tools/bundle-access-js.mjs) carry their hash in the file name instead of a query:
 * /access-practice-lab/js/<name>.<first 12 hex of SHA-256 of the bytes>.js. The same check applies.
 */
const BUNDLE_CHUNK = /^\/access-practice-lab\/js\/[\w-]+\.([0-9a-f]{12})\.js$/;

// A dot alone does not make a route a file: Math Literacy skill ids such as
// `g6.equations` are app routes. Keep actual file formats out of the shell.
// webp: the Meet the Artists images (access-practice-lab/masterworks/) must reach the file, not the app shell.
const STATIC_ASSET =
  /\.(?:avif|css|docx|html|jpg|js|json|md|mjs|mp3|pdf|png|svg|tflite|txt|wasm|wav|webp)$/i;

async function withImmutableCaching(url, response) {
  const version = BUNDLE_CHUNK.exec(url.pathname)?.[1] ?? (url.searchParams.get("v") || "");
  if (!response.ok || !CONTENT_HASH.test(version) || !/\.(?:js|css)$/i.test(url.pathname))
    return response;
  const body = await response.arrayBuffer();
  const headers = new Headers(response.headers);
  headers.set(
    "Cache-Control",
    (await sha12(body)).startsWith(version) ? "public, max-age=31536000, immutable" : "no-store",
  );
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/** The WorldQuest AI Studio export is a real static page with its own index.html, not a lab route. */
const STATIC_APP = /^\/access-practice-lab\/future-language\/worldquest(?:\/|$)/;

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  // These standalone pages use relative paths and require a trailing slash.
  if (
    url.pathname === "/access-practice-lab/arcade" ||
    url.pathname === "/access-practice-lab/audio-practice" ||
    url.pathname === "/access-practice-lab/living-evidence"
  ) {
    url.pathname += "/";
    return Response.redirect(url, 308);
  }

  // The Language Museum & TWR Studio export is now the museum's native Studio Wing (src/views/language-museum.js).
  // Its old standalone app URL, and anything under it, moves there. This function runs before _redirects, so the
  // move lives here.
  if (
    url.pathname === "/access-practice-lab/future-language/language-museum" ||
    url.pathname.startsWith("/access-practice-lab/future-language/language-museum/")
  ) {
    return Response.redirect(new URL("/access-practice-lab/language-museum", url.origin), 301);
  }

  // Static assets (known file extensions), the generated printable packets (under /printables/, real
  // .html/.docx files) and the video hub (/videos/, generated from data/studio-videos.json) bypass the SPA shell.
  if (
    STATIC_ASSET.test(url.pathname) ||
    url.pathname.startsWith("/access-practice-lab/printables/") ||
    url.pathname === "/access-practice-lab/videos" ||
    url.pathname.startsWith("/access-practice-lab/videos/") ||
    // The Family Tour is its own static page (family-tour/index.html), not an app route.
    url.pathname === "/access-practice-lab/family-tour" ||
    url.pathname === "/access-practice-lab/family-tour/" ||
    url.pathname === "/access-practice-lab/audio-practice/" ||
    // The Activity Arcade is its own static page (arcade/index.html, hash-routed), not an app route.
    url.pathname === "/access-practice-lab/arcade/" ||
    // Flag-gated prototypes are standalone static pages (prototypes/<name>/index.html), not app routes.
    url.pathname.startsWith("/access-practice-lab/prototypes/") ||
    // Living Evidence Worlds pilot is a standalone static page (living-evidence/index.html), not an app route.
    url.pathname.startsWith("/access-practice-lab/living-evidence/") ||
    // The WorldQuest AI Studio export is a standalone static page with their own index.html.
    STATIC_APP.test(url.pathname)
  ) {
    const asset = await env.ASSETS.fetch(request);
    return withImmutableCaching(url, await withR2Media(context, asset));
  }

  const shellUrl = new URL("/access-practice-lab/app-shell", url.origin);
  const response = await env.ASSETS.fetch(new Request(shellUrl, request));
  const headers = new Headers(response.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  // Never cache the HTML shell so a new deploy is seen immediately on deep links.
  headers.set("Cache-Control", "no-store");
  // Home Word Hunt is the one lab page that may ask for the camera (on-device object naming; no frame leaves the
  // device). Only the camera directive changes, and the browser still asks before the camera turns on.
  if (WORD_HUNT.test(url.pathname)) {
    headers.set("Permissions-Policy", withCameraSelf(headers.get("Permissions-Policy")));
    // While the camera is on, the browser itself refuses any connection to another host, so a vendored library
    // can never send data out even if a future upgrade misses the telemetry patch (vendor/mediapipe/README.md).
    headers.set("Content-Security-Policy", "connect-src 'self'");
  }
  return new Response(response.body, { status: response.status, headers });
}
