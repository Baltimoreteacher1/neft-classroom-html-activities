// Pre-rendered read-aloud clips, served from the R2 bucket bound as DOWNLOADS (prefix audio/).
//
// WHY R2: ~30,000 clips (assets/tts/clip-player.js, tools/tts/) cannot live in dist/, which sits at
// Cloudflare Pages' 20,000-file limit. The name is a content hash of the voice and the exact text
// (assets/tts/tts-key.js), so a URL can never start answering with different audio: every hit is
// cached for a year as immutable. A missing clip is a plain 404, and the player then uses the
// device voice exactly as before.

const NAME = /^([0-9a-f]{32})\.(mp3|marks\.json|dialogue\.json)$/;
const JSON_TYPE = "application/json; charset=utf-8";
const TYPES = { mp3: "audio/mpeg", "marks.json": JSON_TYPE, "dialogue.json": JSON_TYPE };

/** The R2 key for a clip file name, or null when the name is not one we serve. */
export function audioKey(name) {
  const m = NAME.exec(String(name || ""));
  return m ? { key: `audio/${m[1]}.${m[2]}`, type: TYPES[m[2]] } : null;
}

const notFound = () =>
  new Response("Not found", {
    status: 404,
    headers: {
      "cache-control": "public, max-age=300",
      "content-type": "text/plain; charset=utf-8",
    },
  });

export async function onRequest({ request, env, params }) {
  if (request.method !== "GET" && request.method !== "HEAD")
    return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
  const target = audioKey(params.name);
  if (!target || !env.DOWNLOADS) return notFound();

  const object = await env.DOWNLOADS.get(target.key, {
    range: request.headers,
    onlyIf: request.headers,
  });
  if (!object) return notFound();

  const headers = new Headers();
  headers.set("content-type", target.type);
  headers.set("etag", object.httpEtag);
  headers.set("accept-ranges", "bytes");
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("x-content-type-options", "nosniff");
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
