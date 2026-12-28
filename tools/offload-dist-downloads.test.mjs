// The R2 offload only drops what is provably in R2, and the Function and the build agree on which paths count.
import assert from "node:assert/strict";
import { basename } from "node:path";
import { isMedia, mediaKey } from "../functions/_lib/r2-media.js";
import { downloadKey } from "../functions/lessons/[[path]].js";
import { LESSONS_DIR } from "./lib/curriculum-source.mjs";
import { holdDate, isOffloadable, planOffload } from "./lib/r2-offload.mjs";

const L = basename(LESSONS_DIR);
const P = (rest) => `${L}/${rest}`;
const keep = [
  P("1-1/downloads/1-1-notes-l1.docx"),
  P("2-3-group1/downloads/reveal/x.pdf"),
  P("5-6/downloads/deck.PPTX"),
  // Lesson-level binaries the build copies beside index.html, and readiness worksheets.
  P("1-1/homework.docx"),
  P("1-1/homework-answer-key.docx"),
  P("1-1/homework-es.docx"),
  P("1-1/slides.pptx"),
  P("2-1/readiness/2-1-readiness-practice.docx"),
  // Generated answer-key pages (teacher-only; the middleware gate answers first).
  P("2-1/worksheet-answer-key.html"),
  P("2-1/worksheet-2-answer-key.html"),
  P("2-1-group1/practice-answer-key.html"),
  P("2-1/mstar-worksheet-answer-key.html"),
  // Not lesson downloads by name, but media: served from R2 by the same rule as the rest of the site.
  P("1-1/handout.docx"),
  P("2-1/readiness/nested/x.docx"),
];
const notOffloadable = [
  P("1-1/index.html"),
  P("1-1/config.json"),
  P("1-1/homework.html"), // a page, never a download
  P("2-1/readiness/index.html"),
  P("1-1/downloads/readme.txt"),
  "curriculum/x/downloads/a.txt",
  P("1-1/downloads/../../secret.pdf"),
  P("2-1/worksheet.html"), // the student sheet stays static
  P("2-1/teacher-notes/answer-key.html"), // one level only
  P("2-1/answer-key.js"),
];
for (const p of keep) assert.ok(isOffloadable(p), p);
for (const p of notOffloadable) assert.ok(!isOffloadable(p), p);

// The Function and the build must answer the same question for every path.
for (const p of [...keep, ...notOffloadable]) {
  const served = downloadKey(`/${p}`) ?? mediaKey(`/${p}`);
  assert.equal(served !== null, isOffloadable(p), `function/build disagree on ${p}`);
}
assert.equal(downloadKey(`/${P("1-1/downloads/a%20b.pdf")}`), P("1-1/downloads/a b.pdf"));
// Pages links a page without `.html`; the extensionless answer key maps to the same object.
assert.equal(downloadKey(`/${P("2-1/worksheet-answer-key")}`), P("2-1/worksheet-answer-key.html"));
assert.equal(downloadKey(`/${P("2-1/worksheet")}`), null);
assert.equal(downloadKey(`/${P("1-1/downloads/%2e%2e/x.pdf")}`), null);
assert.equal(downloadKey(`/${P("1-1/downloads/%E0%A4%A.pdf")}`), null); // malformed escape

// planOffload: no manifest entry -> keep; same hash -> drop; changed bytes -> keep and report stale.
const files = [
  { rel: P("1-1/downloads/a.pdf"), hash: "h1" },
  { rel: P("1-1/downloads/b.pdf"), hash: "h2" },
  { rel: P("1-1/downloads/c.pdf"), hash: "h3" },
  { rel: P("1-1/index.html"), hash: "h4" },
];
const uploaded = {
  [P("1-1/downloads/a.pdf")]: { sha256: "h1" },
  [P("1-1/downloads/b.pdf")]: { sha256: "OLD" },
  [P("1-1/index.html")]: { sha256: "h4" }, // never droppable even if listed
};
const { drop, stale } = planOffload(files, uploaded);
assert.deepEqual(drop, [P("1-1/downloads/a.pdf")]);
assert.deepEqual(stale, [P("1-1/downloads/b.pdf")]);
assert.deepEqual(planOffload(files, {}).drop, [], "empty manifest drops nothing");

console.log(
  "offload-dist-downloads: 3 invariants hold (path agreement, hash gate, empty manifest).",
);

// An answer-key page served from R2 is an inline HTML page with the site-wide security headers (the static copy got
// them from _headers, which does not apply to Function responses) and is never stored by a shared cache.
{
  const { onRequest } = await import("../functions/lessons/[[path]].js");
  const body = "<!doctype html><title>key</title>";
  const seen = [];
  const env = {
    DOWNLOADS: {
      get: async (key) => {
        seen.push(key);
        return {
          size: body.length,
          httpEtag: '"e"',
          body,
          writeHttpMetadata: () => {},
        };
      },
    },
  };
  const next = async () => new Response("missing", { status: 404 });
  const res = await onRequest({
    request: new Request("https://example.test/lessons/2-1/worksheet-answer-key"),
    env,
    next,
  });
  assert.equal(res.status, 200);
  assert.deepEqual(seen, ["lessons/2-1/worksheet-answer-key.html"]);
  assert.equal(res.headers.get("content-type"), "text/html; charset=utf-8");
  assert.match(res.headers.get("cache-control"), /^private/);
  assert.equal(res.headers.get("content-security-policy"), "frame-ancestors 'self' https:");
  assert.ok(res.headers.get("referrer-policy") && res.headers.get("permissions-policy"));
  assert.equal(await res.text(), body);
  // A download keeps its public caching and gets no page headers.
  const pdf = await onRequest({
    request: new Request("https://example.test/lessons/1-1/downloads/a.pdf"),
    env,
    next,
  });
  assert.match(pdf.headers.get("cache-control"), /^public/);
  assert.equal(pdf.headers.get("content-security-policy"), null);
}

// Site media: what may leave the deployment, and what must stay a static file.
for (const p of [
  "curriculum/x/a.pdf",
  "assets/vocab-images/cat.svg",
  "access-practice-lab/pictures/a b.webp",
])
  assert.ok(isMedia(p), p);
for (const p of [
  "favicon.svg",
  "logo.png",
  "assets/design/favicon-32.png",
  "pictures/og-the-language-page.png",
  "assets/vendor/x/a.png",
  "assets/rive/studio/a.svg",
  "assets/fonts/a.woff2",
  "lessons/1-1/index.html",
  "curriculum/../secret.pdf",
])
  assert.ok(!isMedia(p), p);

// The catch-all answers only a missing file, from R2, and leaves every other response alone.
{
  const { onRequest } = await import("../functions/[[path]].js");
  const env = { DOWNLOADS: { get: async () => ({ size: 3, httpEtag: '"e"', body: "abc" }) } };
  const ask = (path, status, method = "GET") =>
    onRequest({
      request: new Request(`https://example.test${path}`, { method }),
      env,
      next: async () => new Response("static", { status }),
    });
  const hit = await ask("/curriculum/x/a.webp", 404);
  assert.equal(hit.status, 200);
  assert.equal(hit.headers.get("content-type"), "image/webp");
  assert.equal(await (await ask("/curriculum/x/a.webp", 200)).text(), "static");
  assert.equal((await ask("/curriculum/x/a.html", 404)).status, 404);
  assert.equal((await ask("/curriculum/x/a.webp", 404, "POST")).status, 404);
}
console.log("offload-dist-downloads: site media rules and fallback hold.");

// An edited file stays static until its hold passes.
{
  const file = [{ rel: "curriculum/x/a.webp", hash: "new" }];
  const at = (holdUntil) =>
    planOffload(file, { [file[0].rel]: { sha256: "new", holdUntil } }).drop.length;
  assert.equal(at(holdDate()), 0, "held");
  assert.equal(at("2000-01-01"), 1, "hold passed");
}
console.log("offload-dist-downloads: recently edited files stay static.");
