import { pfaResponse } from "../_lib/pfa/render.js";
import { withR2Media } from "../_lib/r2-media.js";

// R2 fallback for lesson downloads.
//
// Cloudflare Pages refuses a deployment over 20,000 files, and ~6,500 of ours are lesson downloads
// (`/lessons/<id>/downloads/*.docx|pdf|pptx|xlsx|zip`). Those live in the R2 bucket bound as DOWNLOADS
// instead, and the URL students and Canvas links already use keeps answering with the same bytes.
//
// STATIC ASSET FIRST: this only acts when the static file is missing (404). A download that is still
// in dist/ is served exactly as before, so deploying this Function with nothing uploaded changes nothing.
// Teacher-only downloads stay gated: functions/_middleware.js runs before this handler on every request.

// Same paths as OFFLOAD_RE in tools/lib/r2-offload.mjs (pinned by tools/offload-dist-downloads.test.mjs):
// lesson downloads, the lesson-level homework/slides binaries, and readiness worksheets.
const DOWNLOAD_PATH =
  /^\/lessons\/[^/]+\/(?:(?:downloads\/.+|readiness\/[^/]+|homework(?:-answer-key|-es)?|slides)\.(?:docx|pdf|pptx|xlsx|zip)|[a-z0-9-]+-answer-key\.html)$/i;
// Generated answer-key pages (teacher-only; the middleware gate answers first). Pages links them with or without
// `.html`, so the extensionless form maps to the same object.
const ANSWER_KEY_PAGE = /^\/lessons\/[^/]+\/[a-z0-9-]+-answer-key$/i;
// _headers rules do not apply to Function responses, so an HTML page from R2 carries the site-wide security
// headers (the `/*` block in _headers) itself, and is never cached by a shared cache.
const PAGE_HEADERS = {
  "referrer-policy": "strict-origin-when-cross-origin",
  "content-security-policy": "frame-ancestors 'self' https:",
  "permissions-policy": "camera=(), microphone=(self), geolocation=(), payment=(), usb=()",
};

const TYPES = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
  zip: "application/zip",
  html: "text/html; charset=utf-8",
};

/** The R2 key for a request path, or null when it is not a download path we serve. */
export function downloadKey(pathname) {
  let path;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (path.includes("..") || path.includes("\\")) return null;
  if (ANSWER_KEY_PAGE.test(path)) return `${path.slice(1)}.html`;
  if (!DOWNLOAD_PATH.test(path)) return null;
  return path.slice(1);
}

export async function onRequest({ request, env, next }) {
  const response = await next();
  if (response.status !== 404) return response;
  if (request.method !== "GET" && request.method !== "HEAD") return response;

  // Practice / Family / Assignments pages (/lessons/<id>/practice, /family-guide, /assignment,
  // /assignment-answer-key) are rendered from functions/_lib/pfa so they add no files to dist/.
  // Static first: this only runs when nothing on disk answers the path.
  const pfa = pfaResponse(new URL(request.url).pathname);
  if (pfa)
    return request.method === "HEAD"
      ? new Response(null, { status: pfa.status, headers: pfa.headers })
      : pfa;
  if (!env.DOWNLOADS) return response;

  const key = downloadKey(new URL(request.url).pathname);
  if (!key) return withR2Media({ request, env }, response);

  const object = await env.DOWNLOADS.get(key, {
    range: request.headers,
    onlyIf: request.headers,
  });
  if (!object) return response;

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  if (!headers.get("content-type")) {
    headers.set(
      "content-type",
      TYPES[key.split(".").pop().toLowerCase()] || "application/octet-stream",
    );
  }
  headers.set("etag", object.httpEtag);
  headers.set("accept-ranges", "bytes");
  headers.set("x-content-type-options", "nosniff");
  if (key.endsWith(".html")) {
    headers.set("cache-control", "private, max-age=0, must-revalidate");
    for (const [name, value] of Object.entries(PAGE_HEADERS)) headers.set(name, value);
  } else {
    headers.set("cache-control", "public, max-age=0, must-revalidate");
  }

  // onlyIf failed: R2 returns the object without a body.
  if (!("body" in object)) return new Response(null, { status: 304, headers });

  let status = 200;
  if (object.range && request.headers.has("range")) {
    const { offset = 0, length = object.size - offset } = object.range;
    headers.set("content-range", `bytes ${offset}-${offset + length - 1}/${object.size}`);
    headers.set("content-length", String(length));
    status = 206;
  } else {
    headers.set("content-length", String(object.size));
  }
  return new Response(request.method === "HEAD" ? null : object.body, { status, headers });
}
