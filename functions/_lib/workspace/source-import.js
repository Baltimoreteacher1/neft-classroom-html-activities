// POST /api/workspace/source {url}: read one public page for a teacher who asked for it, as plain text. Off unless
// WORKSPACE_SOURCE_IMPORT is "1", and then only for the sites listed in source-import-address.js. It sends no cookie
// or sign-in, follows no more than three redirects (each checked again), and logs neither the address nor the text.
import { allowedHosts, checkAddress } from "./source-import-address.js";
import { htmlToText, tidy } from "./source-import-text.js";

const MAX_BYTES = 1_000_000;
const MAX_TEXT = 200_000;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 8000;
const TYPES = { "text/html": htmlToText, "text/plain": tidy, "text/csv": tidy };

const fail = (error, status) => ({ status, body: { ok: false, error } });

/** The body as bytes, stopped at the limit whatever Content-Length says. Null when it is too large. */
async function readLimited(res) {
  const reader = res.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BYTES) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

function decode(bytes, contentType) {
  const charset = /charset\s*=\s*"?([\w-]+)/i.exec(contentType)?.[1] || "utf-8";
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
}

async function open(url, hosts, fetcher, signal) {
  let at = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetcher(at.href, {
      method: "GET",
      redirect: "manual",
      headers: { Accept: "text/html, text/plain, text/csv" },
      signal,
    });
    if (res.status < 300 || res.status >= 400) return { res };
    await res.body?.cancel().catch(() => {});
    at = checkAddress(res.headers.get("Location") || "", hosts, at);
    if (!at) return { error: "address" };
  }
  return { error: "redirects" };
}

export async function handleSourceImport({
  env,
  url: page,
  body,
  fetcher = fetch,
  timeout = TIMEOUT_MS,
}) {
  if (env?.WORKSPACE_SOURCE_IMPORT !== "1") return fail("unavailable", 404);
  const hosts = allowedHosts(env);
  const url = checkAddress(body?.url, hosts);
  // This site never reads itself: that would let a page ask the server to call its own private routes.
  if (!url || url.hostname === page?.hostname) return fail("address", 400);

  const stop = new AbortController();
  let timer;
  const late = new Promise((resolve) => {
    timer = setTimeout(() => {
      stop.abort();
      resolve(fail("timeout", 504));
    }, timeout);
  });
  const read = async () => {
    const { res, error } = await open(url, hosts, fetcher, stop.signal);
    if (error) return fail(error, 400);
    const type = res.headers.get("Content-Type") || "";
    const toText = Object.hasOwn(TYPES, type.split(";")[0].trim().toLowerCase())
      ? TYPES[type.split(";")[0].trim().toLowerCase()]
      : null;
    if (!res.ok || !toText) {
      await res.body?.cancel().catch(() => {});
      return res.ok ? fail("type", 415) : fail("not-readable", 502);
    }
    const bytes = await readLimited(res);
    if (!bytes) return fail("size", 413);
    const text = toText(decode(bytes, type));
    if (!text) return fail("empty", 422);
    if (text.length > MAX_TEXT) return fail("size", 413);
    return { status: 200, body: { ok: true, text } };
  };
  try {
    return await Promise.race([read(), late]);
  } catch {
    return fail("not-readable", 502);
  } finally {
    clearTimeout(timer);
  }
}
