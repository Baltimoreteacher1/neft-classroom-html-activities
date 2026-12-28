// Pictures, audio, video and downloads that live in R2 instead of the Pages deployment.
//
// Cloudflare Pages refuses a deployment over 20,000 files. tools/offload-dist-downloads.mjs leaves these files out
// of dist/ once tools/upload-downloads-to-r2.mjs has stored the same bytes, and the fallback here answers their
// URLs from the DOWNLOADS bucket. STATIC ASSET FIRST: it acts only when nothing on disk answers (404).
// functions/_middleware.js runs before every handler, so teacher-only files stay gated.

/** What may leave the deployment. The build and this Function share this one rule. */
export const MEDIA_RE = /\.(?:docx|pdf|pptx|xlsx|zip|imscc|mp3|mp4|vtt|webp|png|jpg|jpeg|svg)$/i;
// Stay as static files: root files, icons and share images (fetched by browsers and crawlers on every visit), and
// the folders whose _headers rules mark them immutable or noindex (_headers does not apply to a Function's own response).
const KEEP_RE =
  /^[^/]+$|(?:^|\/)[^/]*(?:favicon|apple-touch|icon|og[-_])[^/]*$|^assets\/(?:vendor|rive)\/|^access-practice-lab\/family-tour\//i;

const TYPES = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
  zip: "application/zip",
  imscc: "application/zip",
  mp3: "audio/mpeg",
  mp4: "video/mp4",
  vtt: "text/vtt; charset=utf-8",
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  svg: "image/svg+xml",
};
export const mediaType = (key) => TYPES[key.split(".").pop().toLowerCase()];

/** Is this dist-relative path one that may be served from R2? */
export const isMedia = (rel) => MEDIA_RE.test(rel) && !KEEP_RE.test(rel) && !rel.includes("..");

/** The R2 key for a request path, or null. */
export function mediaKey(pathname) {
  let path;
  try {
    path = decodeURIComponent(pathname).slice(1);
  } catch {
    return null;
  }
  return !path.includes("\\") && isMedia(path) ? path : null;
}

/** `response` as it is, unless it is a 404 for a file held in R2. */
export async function withR2Media({ request, env }, response) {
  if (response.status !== 404 || !env.DOWNLOADS) return response;
  if (request.method !== "GET" && request.method !== "HEAD") return response;
  const key = mediaKey(new URL(request.url).pathname);
  if (!key) return response;
  const object = await env.DOWNLOADS.get(key, { range: request.headers, onlyIf: request.headers });
  if (!object) return response;

  // _headers does not apply here, so the site-wide headers travel with the file.
  const headers = new Headers({
    "content-type": mediaType(key),
    etag: object.httpEtag,
    "accept-ranges": "bytes",
    "cache-control": "public, max-age=0, must-revalidate",
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
    "content-security-policy": "frame-ancestors 'self' https:",
    "permissions-policy": "camera=(), microphone=(self), geolocation=(), payment=(), usb=()",
    "access-control-allow-origin": "*",
  });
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
