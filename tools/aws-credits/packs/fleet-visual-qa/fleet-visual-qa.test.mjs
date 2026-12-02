import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { runPack } from "../../bedrock/run.mjs";
import { parseCsv } from "../lib/csv.mjs";
import { createMockAws, testGuard, userTextOf } from "../lib/mock-bedrock.mjs";
import { cleanGitEnv } from "../lib/privacy.mjs";
import { buildRequests, PACK } from "./build-input.mjs";
import { captureFleet, serveDir } from "./capture-shots.mjs";
import { listPages, urlFor } from "./pages.mjs";
import { domDefects, parseResults, readReply } from "./parse-results.mjs";

// A valid 1x1 PNG, so the header reader and the base64 encoder have a real image.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

function repo(files) {
  const root = mkdtempSync(join(tmpdir(), "fvq-"));
  for (const [rel, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), body);
  }
  execSync("git init -q && git add -A", { cwd: root, env: cleanGitEnv() });
  return root;
}

test("page list: public student pages only, as site URLs", () => {
  const root = repo({
    "lessons/1-1/index.html": "<h1>a</h1>",
    "lessons/1-1/worksheet-answer-key.html": "<h1>key</h1>",
    "math/games/x.html": "<h1>g</h1>",
    "docs/internal.html": "<h1>d</h1>",
    "data/roster-export/page.html": "<h1>private</h1>",
    "tools/t.html": "<h1>t</h1>",
    "node_modules/x/index.html": "<h1>n</h1>",
    ".qa-logs/run/index.html": "<h1>q</h1>",
    "lessons/_template/index.html": "<h1>tpl</h1>",
  });
  assert.deepEqual(
    listPages(root).map((p) => p.url),
    ["/lessons/1-1/", "/math/games/x.html"],
  );
  assert.equal(urlFor("index.html"), "/");
});

test("reply parsing keeps known types and viewports only", () => {
  const r = readReply(
    JSON.stringify({
      defects: [
        {
          viewport: "390",
          type: "cut_off_text",
          severity: 3,
          where: "title",
          what: "title runs off",
        },
        { viewport: "999", type: "overlap", severity: 1 },
        { viewport: "1280", type: "bogus", severity: 1 },
      ],
      page_looks_ok: false,
    }),
  );
  assert.equal(r.defects.length, 1);
  assert.equal(readReply("nope"), null);
});

test("the browser's own measurements become defects", () => {
  const d = domDefects({
    390: { ok: true, overflowX: true, brokenImages: ["a.png"], textLength: 10, consoleErrors: [] },
    1280: { ok: false, error: "timeout" },
  });
  assert.deepEqual(
    d.map((x) => `${x.viewport}:${x.type}`),
    ["390:layout", "390:broken_image", "1280:empty_state"],
  );
});

test("without screenshots the pack explains the first step; a dry run still estimates", async () => {
  const root = repo({ "lessons/1-1/index.html": "<h1>a</h1>" });
  await assert.rejects(() => buildRequests({ root, options: {} }), /capture-shots\.mjs/);
  const est = await buildRequests({ root, options: {}, dryRun: true });
  assert.equal(est.length, 1);
  assert.equal(est[0].user.filter((p) => p.image).length, 2);
});

/** A manifest of n pages with tiny real PNGs, some with browser-measured defects. */
function fakeFleet(n) {
  const root = mkdtempSync(join(tmpdir(), "fvq-fleet-"));
  const shots = join(root, "shots");
  mkdirSync(shots, { recursive: true });
  const pages = {};
  for (let i = 0; i < n; i++) {
    const slug = `lessons_${i}`;
    const mk = (vp, extra = {}) => {
      const file = join(shots, `${slug}@${vp}.png`);
      writeFileSync(file, PNG);
      return {
        ok: true,
        status: 200,
        file,
        overflowX: false,
        brokenImages: [],
        textLength: 400,
        consoleErrors: [],
        ...extra,
      };
    };
    pages[`lessons/${i}/index.html`] = {
      url: `/lessons/${i}/`,
      slug,
      shots: {
        390: mk("390", i === 3 ? { overflowX: true } : {}),
        1280: mk("1280", i === 5 ? { brokenImages: ["hero.png"] } : {}),
      },
    };
  }
  writeFileSync(join(shots, "manifest.json"), JSON.stringify({ pages }));
  return { root, shots };
}

test("mocked end to end: both screenshots travel in each record; defects are ranked with screenshot paths", async () => {
  const { root } = fakeFleet(120);
  const requests = await buildRequests({ root, options: { shots: "shots" } });
  assert.equal(requests.length, 120);
  const { guard } = testGuard(PACK.workload, 20);
  let n = 0;
  const aws = createMockAws({
    respond: (text) => {
      const i = n++;
      assert.match(text, /Screenshot 1, phone 390px/);
      return JSON.stringify(
        i % 10 === 0
          ? {
              defects: [
                {
                  viewport: "390",
                  type: "cut_off_text",
                  severity: 3,
                  where: "heading",
                  what: "heading clipped at right edge",
                },
                {
                  viewport: "1280",
                  type: "cut_off_text",
                  severity: 2,
                  where: "heading",
                  what: "heading clipped",
                },
              ],
              page_looks_ok: false,
            }
          : { defects: [], page_looks_ok: true },
      );
    },
  });
  const outDir = mkdtempSync(join(tmpdir(), "fvq-out-"));
  const out = await runPack({
    meta: PACK,
    requests,
    modelKey: PACK.model,
    aws,
    guard,
    runDir: mkdtempSync(join(tmpdir(), "fvq-run-")),
    sleep: async () => {},
    pollMs: 1,
    parseResults: (a) => parseResults({ ...a, outDir }),
  });
  assert.equal(aws.store.size, 0, "S3 emptied");
  assert.equal(out.summary.pages, 120);
  const rows = parseCsv(readFileSync(join(outDir, "fleet-defects.csv"), "utf8"));
  const pr = rows.map((r) => Number(r.priority));
  assert.deepEqual(
    pr,
    [...pr].sort((a, b) => b - a),
  );
  assert.ok(
    rows.some(
      (r) => r.origin === "dom_probe" && r.type === "broken_image" && r.page === "/lessons/5/",
    ),
  );
  assert.ok(
    rows.some((r) => r.origin === "dom_probe" && r.type === "layout" && r.page === "/lessons/3/"),
  );
  const modelRow = rows.find((r) => r.origin === "ai_triage");
  assert.ok(
    existsSync(modelRow.screenshot) && modelRow.screenshot.endsWith(".png"),
    "the row points at a real screenshot",
  );
  assert.ok(rows.every((r) => r.review_state === "unreviewed"));
  assert.equal(out.summary.byType.cut_off_text, 24);
});

test("record carries two base64 images", async () => {
  const { root } = fakeFleet(2);
  const [r] = await buildRequests({ root, options: { shots: "shots" } });
  const { toModelInput } = await import("../../bedrock/records.mjs");
  const m = toModelInput("anthropic", r);
  assert.equal(m.messages[0].content.filter((c) => c.type === "image").length, 2);
  assert.ok(userTextOf({ messages: [{ content: [{ text: "x" }] }] }));
});

test("capture: real browser, a clean page, a wide page and a page with a broken image", async (t) => {
  const root = repo({
    "ok/index.html": "<!doctype html><title>ok</title><h1>Hello family</h1><p>Short and fine.</p>",
    "wide/index.html":
      "<!doctype html><title>wide</title><div style='width:2000px;height:20px;background:#ccc'>wide</div><p>text</p>",
    "broken/index.html":
      "<!doctype html><title>b</title><h1>Broken image</h1><img src='/missing.png' width='100' height='100' alt=''>",
  });
  const { server, origin } = await serveDir(root);
  try {
    const out = join(root, "..", `shots-${Date.now()}`);
    const r = await captureFleet({ pages: listPages(root), origin, outDir: out, concurrency: 2 });
    if (r.skipped) return t.skip(r.skipped);
    const m = JSON.parse(readFileSync(join(out, "manifest.json"), "utf8")).pages;
    assert.equal(m["ok/index.html"].shots["390"].overflowX, false);
    assert.equal(m["wide/index.html"].shots["390"].overflowX, true);
    assert.deepEqual(m["broken/index.html"].shots["390"].brokenImages, ["/missing.png"]);
    assert.ok(existsSync(m["ok/index.html"].shots["1280"].file));
    const again = await captureFleet({ pages: listPages(root), origin, outDir: out });
    assert.equal(again.captured, 0, "a second run skips pages already captured");
  } finally {
    server.close();
  }
});
