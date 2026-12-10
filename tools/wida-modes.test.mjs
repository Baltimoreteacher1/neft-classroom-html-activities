// WIDA Practice Tests modes & sandbox tests: MODES, MODE_INFO, loadMode/saveMode, quickRouteFor, coachTipFor,
// and sandboxDialogHTML markup verification.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PREFIX } from "../access-practice-lab/src/store.js";
import { toHtml } from "../access-practice-lab/src/util.js";
import { routeFor } from "../access-practice-lab/src/wida/engine.js";
import {
  coachTipFor,
  loadMode,
  MODE_INFO,
  MODE_KEY,
  MODES,
  quickRouteFor,
  saveMode,
} from "../access-practice-lab/src/wida/modes.js";
import { sandboxDialogHTML } from "../access-practice-lab/src/wida/sandbox.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// ---------- MODES & MODE_INFO ----------
assert.deepEqual(MODES, ["test", "coach", "quick"]);
assert.equal(MODE_KEY, `${PREFIX}:wida:mode`);
for (const m of MODES) {
  const info = MODE_INFO[m];
  assert.ok(info, `MODE_INFO missing "${m}"`);
  assert.equal(info.label.length, 2, `MODE_INFO.${m}.label must be [en, es]`);
  assert.equal(info.desc.length, 2, `MODE_INFO.${m}.desc must be [en, es]`);
  assert.ok(info.label[0] && info.label[1], `MODE_INFO.${m}.label must be non-empty`);
  assert.ok(info.desc[0] && info.desc[1], `MODE_INFO.${m}.desc must be non-empty`);
}

// ---------- loadMode / saveMode ----------
// Safe in Node without localStorage.
assert.equal(loadMode(), "test");
assert.equal(saveMode("coach"), false);

// Round-trip with a mock Storage object.
function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    dump: () => Object.fromEntries(map),
  };
}
const mem = makeStorage();
assert.equal(loadMode(mem), "test");
for (const m of MODES) {
  assert.equal(saveMode(m, mem), true);
  assert.equal(loadMode(mem), m);
  assert.equal(mem.dump()[MODE_KEY], m);
}
// Invalid stored or saved values fall back to "test".
mem.setItem(MODE_KEY, "invalid-mode");
assert.equal(loadMode(mem), "test");
assert.equal(saveMode("bogus", mem), true);
assert.equal(loadMode(mem), "test");

// Throwing storage never crashes.
const broken = {
  getItem() {
    throw new Error("blocked");
  },
  setItem() {
    throw new Error("quota");
  },
};
assert.equal(loadMode(broken), "test");
assert.equal(saveMode("quick", broken), false);

// ---------- quickRouteFor ----------
const LADDER = { A: [1, 2, 3], B: [2, 3, 4], C: [3, 4, 5] };
const ENTRY = { 1: [1, 2, 3], 2: [2, 3, 4] };
const routed = (d, stages) => {
  const out = [];
  for (let stage = 1; stage <= stages; stage += 1)
    for (const level of stage <= 2 ? ["entry"] : ["A", "B", "C"]) {
      const lv = level === "entry" ? ENTRY[stage] : LADDER[level];
      out.push({
        id: `${d}${stage}${level}`,
        stage,
        level,
        standard: "SIL",
        items: lv.map((t, k) => ({
          id: `${d}${stage}${level}-${k}`,
          type: "mc",
          targetLevel: t,
          answer: "a",
          options: [{ id: "a" }, { id: "b" }, { id: "c" }],
        })),
      });
    }
  return out;
};
const form = {
  listening: { folders: routed("l", 8) },
  reading: { folders: routed("r", 10) },
};

function runQuick(f, domain, right) {
  const a = {};
  for (let guard = 0; guard < 10; guard += 1) {
    const r = quickRouteFor(f, domain, a);
    let added = false;
    for (const fo of r.folders)
      for (const it of fo.items)
        if (a[it.id] == null) {
          a[it.id] = right(it, fo) ? it.answer : it.options.find((o) => o.id !== it.answer).id;
          added = true;
        }
    if (!added) return { answers: a, route: quickRouteFor(f, domain, a) };
  }
  throw new Error("quick route never settled");
}

// Shape parity with routeFor().
const emptyQuick = quickRouteFor(form, "listening", {});
const emptyFull = routeFor(form, "listening", {});
assert.deepEqual(Object.keys(emptyQuick).sort(), Object.keys(emptyFull).sort());
assert.deepEqual(
  emptyQuick.folders.map((f) => f.id),
  ["l1entry"],
);
assert.equal(emptyQuick.complete, false);
assert.equal(emptyQuick.stopped, false);

// Step-by-step progression: 1 folder -> 2 folders (Stage 3) -> 3 folders (Stage 5) -> complete.
const step1Answers = { "l1entry-0": "a", "l1entry-1": "a", "l1entry-2": "a" };
const afterS1 = quickRouteFor(form, "listening", step1Answers);
assert.equal(afterS1.folders.length, 2);
assert.equal(afterS1.folders[1].stage, 3);
assert.equal(afterS1.folders[1].level, "C");
assert.equal(afterS1.complete, false);
assert.equal(afterS1.stopped, false);

const step2Answers = { ...step1Answers, "l3C-0": "a", "l3C-1": "a", "l3C-2": "a" };
const afterS3 = quickRouteFor(form, "listening", step2Answers);
assert.equal(afterS3.folders.length, 3);
assert.equal(afterS3.folders[2].stage, 5);
assert.equal(afterS3.folders[2].level, "C");
assert.equal(afterS3.complete, false);
assert.equal(afterS3.stopped, false);

// Strong student -> entry -> C -> C (3 folders, 9 items, complete: true, stopped: false).
const strong = runQuick(form, "listening", () => true);
assert.equal(strong.route.complete, true);
assert.equal(strong.route.stopped, false);
assert.equal(strong.route.folders.length, 3);
assert.deepEqual(
  strong.route.folders.map((f) => [f.stage, f.level]),
  [
    [1, "entry"],
    [3, "C"],
    [5, "C"],
  ],
);
assert.equal(
  strong.route.folders.reduce((n, f) => n + f.items.length, 0),
  9,
);

// Weak student -> entry -> A -> A (3 folders, 9 items, complete: true, stopped: false).
const weak = runQuick(form, "reading", () => false);
assert.equal(weak.route.complete, true);
assert.equal(weak.route.stopped, false);
assert.equal(weak.route.folders.length, 3);
assert.deepEqual(
  weak.route.folders.map((f) => [f.stage, f.level]),
  [
    [1, "entry"],
    [3, "A"],
    [5, "A"],
  ],
);
assert.equal(
  weak.route.folders.reduce((n, f) => n + f.items.length, 0),
  9,
);

// Mid student (right on PL <= 2) -> entry -> B -> B (3 folders, 9 items).
const mid = runQuick(form, "reading", (it) => it.targetLevel <= 2);
assert.equal(mid.route.complete, true);
assert.equal(mid.route.stopped, false);
assert.equal(mid.route.folders.length, 3);
assert.deepEqual(
  mid.route.folders.map((f) => [f.stage, f.level]),
  [
    [1, "entry"],
    [3, "B"],
    [5, "B"],
  ],
);

// Mid-high student (right on PL <= 3) -> adapts down to B at Stage 5.
const midHigh = runQuick(form, "listening", (it) => it.targetLevel <= 3);
assert.equal(midHigh.route.complete, true);
assert.equal(midHigh.route.folders.length, 3);
assert.equal(midHigh.route.folders[2].level, "B");

// Every shipped form routes cleanly in Quick Check mode (3 folders, 9 items).
let shipped = 0;
for (const cluster of ["1", "2-3", "4-5", "6-8"]) {
  const dir = join(ROOT, "access-practice-lab", "content", "wida", cluster);
  const f = {};
  for (const d of ["listening", "reading"]) {
    const file = join(dir, `${d}.json`);
    if (existsSync(file)) f[d] = JSON.parse(readFileSync(file, "utf8"));
  }
  for (const domain of Object.keys(f)) {
    const hi = runQuick(f, domain, () => true).route;
    const lo = runQuick(f, domain, () => false).route;
    const m = runQuick(f, domain, (it) => it.targetLevel <= 2).route;
    for (const [label, r, wantLast] of [
      ["strong", hi, "C"],
      ["weak", lo, "A"],
      ["mid", m, "B"],
    ]) {
      assert.equal(r.complete, true, `${cluster} ${domain} ${label} did not complete`);
      assert.equal(r.stopped, false, `${cluster} ${domain} ${label} stopped unexpectedly`);
      assert.equal(r.folders.length, 3, `${cluster} ${domain} ${label} should be 3 folders`);
      assert.equal(r.folders[2].level, wantLast, `${cluster} ${domain} ${label} final level`);
      assert.equal(
        r.folders.reduce((n, fo) => n + fo.items.length, 0),
        9,
        `${cluster} ${domain} ${label} item count`,
      );
    }
    shipped += 1;
  }
}

// ---------- coachTipFor ----------
for (const keyUse of ["narrate", "inform", "explain", "argue", "NARRATE", "unknown", ""]) {
  for (const domain of ["listening", "reading", "speaking", "writing", undefined]) {
    const tip = coachTipFor(keyUse, domain);
    assert.ok(
      Array.isArray(tip) && tip.length === 2,
      `tip for ${keyUse}/${domain} must be [en, es]`,
    );
    assert.ok(
      typeof tip[0] === "string" && tip[0].length > 10,
      `en tip non-empty for ${keyUse}/${domain}`,
    );
    assert.ok(
      typeof tip[1] === "string" && tip[1].length > 10,
      `es tip non-empty for ${keyUse}/${domain}`,
    );
    assert.notEqual(tip[0], tip[1], `en and es tips should differ for ${keyUse}/${domain}`);
  }
}
assert.deepEqual(coachTipFor("NARRATE", "reading"), coachTipFor("narrate", "reading"));
assert.notDeepEqual(coachTipFor("narrate", "reading"), coachTipFor("argue", "reading"));

// ---------- sandboxDialogHTML ----------
const I = { T: (en) => en, S: (en) => en };
const markup = toHtml(sandboxDialogHTML(I));
assert.ok(markup.includes('class="wt-dialog wt-sandbox"'));
assert.ok(markup.includes('aria-labelledby="wtSandboxTitle"'));
assert.ok(markup.includes("0 / 4 tried"));
for (const step of ["1", "2", "3", "4"]) {
  assert.ok(markup.includes(`data-sb-step="${step}"`), `missing sandbox step ${step}`);
}
assert.ok(markup.includes('aria-live="polite"'));
assert.ok(markup.includes("Preview 10s countdown"));
assert.ok(markup.includes("Done"));

console.log(
  `wida-modes: ok (${shipped} shipped domain(s) quick-routed, modes + tips + sandbox verified)`,
);
