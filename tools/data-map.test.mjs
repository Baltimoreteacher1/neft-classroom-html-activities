// Tests for data/data-map.json, its scanner and the generated page /about/data-map/.
// Negative controls: an injected in-memory file with a storage write, an AI call or an outside request must fail the
// same check the gate runs; a flow missing a required field must fail; a sweep that finds nothing must fail.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { PAGE, renderPage } from "./generate-data-map-page.mjs";
import { scanClient, scanServer } from "./lib/data-map-scan.mjs";
import { checkRoot, floorProblems, MAP_PATH } from "./validate-data-map.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const baseline = checkRoot(ROOT);

test("the real tree passes: every write, AI call and outside request is declared", () => {
  assert.deepEqual(baseline.errors, []);
  assert.ok(baseline.map.flows.length >= 60, "flows");
});

test("the sweep is wide enough to mean something", () => {
  const kinds = new Set(baseline.scans.server.map((f) => f.kind));
  for (const k of ["d1-write", "kv-write", "ai-call", "host"])
    assert.ok(kinds.has(k), `server scan finds ${k}`);
  assert.ok(
    baseline.scans.client.some((f) => f.kind === "host"),
    "client scan finds outside hosts",
  );
  assert.ok(
    baseline.scans.client.some((f) => f.kind === "api-route"),
    "client scan finds /api calls",
  );
  assert.ok(baseline.scans.server.filter((f) => f.kind === "d1-write").length >= 40);
});

const injected = (files) => checkRoot(ROOT, { extraFiles: files }).errors;
const has = (errors, re) =>
  assert.ok(
    errors.some((e) => re.test(e)),
    `expected ${re} in:\n${errors.join("\n")}`,
  );

test("negative control: a new D1 write in an undeclared file fails", () => {
  has(
    injected({
      "functions/api/zz-new.js":
        'export const f = (env) => env.DB.prepare("INSERT INTO t (a) VALUES (?1)").bind(1).run();',
    }),
    /UNDECLARED d1-write .*zz-new\.js/,
  );
});

test("negative control: a new KV write and an R2 write fail", () => {
  has(
    injected({
      "functions/api/zz-kv.js": "export const f = (env) => env.PLAN_DOCS.put('k', 'v');",
    }),
    /UNDECLARED kv-write .*zz-kv\.js/,
  );
  has(
    injected({
      "functions/api/zz-r2.js": "export const f = (env) => env.DOWNLOADS.put('k', 'v');",
    }),
    /UNDECLARED r2-write .*zz-r2\.js/,
  );
});

test("negative control: a new AI call fails, whichever way it is written", () => {
  has(
    injected({ "functions/api/zz-ai.js": "export const f = (env) => env.AI.run('m', {});" }),
    /UNDECLARED ai-call .*zz-ai\.js/,
  );
  has(
    injected({
      "functions/api/zz-ai2.js": "const r = await fetch('https://api.openai.com/v1/x');",
    }),
    /UNDECLARED ai-call .*zz-ai2\.js/,
  );
  has(
    injected({
      "functions/api/zz-ai3.js":
        "import { callModel } from '../_lib/model-call.js'; await callModel(env, {});",
    }),
    /UNDECLARED ai-call .*zz-ai3\.js/,
  );
});

test("negative control: a request to a new host fails on the server and in client code", () => {
  has(
    injected({ "functions/api/zz-host.js": "await fetch('https://tracker.example.org/collect');" }),
    /UNDECLARED host tracker\.example\.org/,
  );
  has(
    injected({
      "assets/zz-client.js": "fetch('https://tracker.example.org/collect', { method: 'POST' });",
    }),
    /UNDECLARED host tracker\.example\.org .*zz-client\.js/,
  );
  has(
    injected({
      "zz-page/index.html":
        '<html><body><script src="https://cdn.example.org/x.js"></script></body></html>',
    }),
    /UNDECLARED host cdn\.example\.org/,
  );
});

test("negative control: a client call to an undeclared /api route fails", () => {
  has(
    injected({ "assets/zz-route.js": "fetch('/api/zz-secret-route/save', { method: 'POST' });" }),
    /UNDECLARED route \/api\/zz-secret-route/,
  );
});

test("a link a user clicks is not a request; a namespace is not a host", () => {
  const errors = injected({
    "zz-links/index.html":
      '<a href="https://www.example.org/page">a link</a> <svg xmlns="http://www.w3.org/2000/svg"></svg>',
    "assets/zz-links.js": "link.href = 'https://www.example.org/page';",
  });
  assert.deepEqual(errors, []);
});

test("a declared source that no longer exists fails", () => {
  const errors = checkRoot(ROOT, {
    mutate: (m) => m.flows[0].sources.push("functions/api/does-not-exist.js"),
  }).errors;
  has(errors, /source file does not exist: functions\/api\/does-not-exist\.js/);
});

test("removing a file from a flow's sources exposes the write it covered", () => {
  const errors = checkRoot(ROOT, {
    mutate: (m) => {
      const f = m.flows.find((x) => x.id === "monster-save");
      f.sources = f.sources.filter((s) => !s.includes("monster-save"));
      f.sources.push("functions/api/health.js");
    },
  }).errors;
  has(errors, /UNDECLARED d1-write .*monster-save/);
});

test("a flow without retention, deletion or processor fails", () => {
  for (const [field, re] of [
    ["retention", /missing retention/],
    ["deletion", /missing deletion/],
    ["processor", /missing processor/],
  ]) {
    const errors = checkRoot(ROOT, { mutate: (m) => delete m.flows[3][field] }).errors;
    has(errors, re);
  }
  has(
    checkRoot(ROOT, { mutate: (m) => (m.flows[3].retention = { summary: "ok" }) }).errors,
    /retention\.summary must say what the code does today/,
  );
});

test("a D1 table no flow lists fails, and so does a flow naming a table that does not exist", () => {
  has(
    checkRoot(ROOT, { mutate: (m) => (m.flows.find((f) => f.id === "monster-save").tables = []) })
      .errors,
    /UNDECLARED D1 table monster_saves/,
  );
  has(
    checkRoot(ROOT, {
      mutate: (m) => m.flows.find((f) => f.id === "monster-save").tables.push("no_such_table"),
    }).errors,
    /unknown D1 table no_such_table/,
  );
});

test("a device flow naming a key the inventory does not annotate fails", () => {
  has(
    checkRoot(ROOT, {
      mutate: (m) =>
        m.flows
          .find((f) => f.channel === "device" && f.inventoryFields)
          .inventoryFields.push("zz_not_a_key"),
    }).errors,
    /zz_not_a_key is not an annotated device key/,
  );
});

test("a sweep that finds zero call sites fails", () => {
  assert.ok(floorProblems({ server: [], client: [] }, 5000).length >= 2);
  assert.ok(floorProblems({ server: scanServer({}), client: scanClient({}) }, 0).length >= 3);
  assert.deepEqual(floorProblems(baseline.scans, 5000), []);
});

test("the generated page is fresh, grouped, and states the retention caveats", () => {
  const map = JSON.parse(readFileSync(join(ROOT, MAP_PATH), "utf8"));
  const page = readFileSync(join(ROOT, PAGE), "utf8");
  assert.equal(page, renderPage(map), "run node tools/generate-data-map-page.mjs");
  for (const g of Object.values(map.groups)) assert.ok(page.includes(g.title), g.title);
  for (const f of map.flows) assert.ok(page.includes(`id="flow-${f.id}"`), f.id);
  assert.match(page, /Nothing deletes on a schedule/);
  assert.match(page, /not a legal compliance statement/);
  assert.equal((page.match(/<h1\b/g) || []).length, 1);
  assert.doesNotMatch(
    page,
    /<a [^>]*href="https?:\/\/(?!eduwonderlab)/,
    "no outside links on the page",
  );
});

test("every flow has the plain-language fields the page prints", () => {
  const map = JSON.parse(readFileSync(join(ROOT, MAP_PATH), "utf8"));
  for (const f of map.flows) {
    assert.ok(f.summary.length >= 20, `${f.id} summary`);
    assert.ok(f.retention.summary.length >= 12, `${f.id} retention`);
    assert.ok(f.deletion.summary.length >= 12, `${f.id} deletion`);
    assert.ok(Array.isArray(f.audience) && f.audience.length, `${f.id} audience`);
  }
});
