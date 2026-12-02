/**
 * Origin allowlist for endpoints that write without a credential.
 *
 * These endpoints used `Access-Control-Allow-Origin: *`, so any web page could script writes
 * against them from a visitor's browser. This module answers one question: is the request's Origin
 * one of this site's own? CORS is a browser-side control only. A non-browser client can send any
 * Origin or none, so this narrows who can write from a page; it is not authentication.
 *
 * Allowed: eduwonderlab.com and thelanguagepage.com (with and without www, https only), Pages previews
 * of THIS project (`<project>.pages.dev` and `<hash>.<project>.pages.dev`, https only), and
 * localhost / 127.0.0.1 on any port for development.
 */

const PROJECT = "neft-classroom-html-activities";
const SITE_HOSTS = new Set([
  "eduwonderlab.com",
  "www.eduwonderlab.com",
  "thelanguagepage.com",
  "www.thelanguagepage.com",
]);
const PREVIEW_ROOT = `${PROJECT}.pages.dev`;

/** True for an Origin header value that belongs to this site. A missing or "null" origin is false. */
export function originAllowed(origin) {
  if (!origin || typeof origin !== "string") return false;
  let url;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  // An Origin is scheme://host[:port] with nothing else.
  if (url.origin !== origin) return false;
  const host = url.hostname;
  if (host === "localhost" || host === "127.0.0.1")
    return url.protocol === "http:" || url.protocol === "https:";
  if (url.protocol !== "https:" || url.port) return false;
  return SITE_HOSTS.has(host) || host === PREVIEW_ROOT || host.endsWith(`.${PREVIEW_ROOT}`);
}

/**
 * CORS response headers for one request. An allowed Origin is echoed with `Vary: Origin`; any other
 * request gets no Access-Control-Allow-Origin header at all (never a wildcard).
 */
export function corsHeaders(
  request,
  { methods = "GET, POST, OPTIONS", headers = "Content-Type" } = {},
) {
  const origin = request.headers.get("Origin") || "";
  const out = { Vary: "Origin" };
  if (originAllowed(origin)) {
    out["Access-Control-Allow-Origin"] = origin;
    out["Access-Control-Allow-Methods"] = methods;
    out["Access-Control-Allow-Headers"] = headers;
    out["Access-Control-Max-Age"] = "600";
  }
  return out;
}

/** True when the request names an Origin that is not ours (a request with no Origin is not refused here). */
export const foreignOrigin = (request) => {
  const origin = request.headers.get("Origin");
  return origin !== null && !originAllowed(origin);
};
