// Parity between the production JavaScript statistics and the independent Python reference in
// tools/wida-validation. Part 1 needs no Python: it recomputes everything in JavaScript and compares it with the
// committed Python expected values (fixtures/python-expected.json) within the pre-registered tolerances. Part 2 runs
// the Python live when the virtualenv exists (~/.cache/wida-validation/venv) and skips with a message otherwise.
// Fabricated data only: parity proves software correctness, not predictive accuracy on real students.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { VALIDATION_CONFIG } from "../access-practice-lab/src/predict/validate.js";
import { computeJs, loadAll, readFixture } from "./wida-validation/js_compute.mjs";

const criteria = readFixture("acceptance-criteria.json");
const rules = readFixture("tolerance-map.json");
const tol = criteria.parityTolerances;

const toleranceClass = (path) => {
  const norm = path.replace(/\[\d+\]/g, "[]");
  return rules.rules.find((r) => new RegExp(r.match).test(norm))?.class ?? rules.default;
};

/** Leaf-by-leaf comparison. Numeric leaves agree when |a - b| <= tolerance x max(1, |b|); everything else must be equal. */
export function compare(a, b, path = "", out = { leaves: 0, failures: [], byClass: {} }) {
  const note = (cls, diff, ok, p) => {
    out.leaves++;
    const row = (out.byClass[cls] ??= { leaves: 0, max: 0 });
    row.leaves++;
    row.max = Math.max(row.max, diff);
    if (!ok) out.failures.push(p);
  };
  if (
    a &&
    b &&
    typeof a === "object" &&
    typeof b === "object" &&
    Array.isArray(a) === Array.isArray(b)
  ) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) {
      const p = Array.isArray(a) ? `${path}[${k}]` : path ? `${path}.${k}` : k;
      if (!(k in a) || !(k in b)) note("exactCounts", Number.POSITIVE_INFINITY, false, p);
      else compare(a[k], b[k], p, out);
    }
  } else if (typeof a === "number" && typeof b === "number") {
    const cls = toleranceClass(path);
    const diff = Math.abs(a - b) / Math.max(1, Math.abs(b));
    note(cls, diff, diff <= tol[cls].tolerance, path);
  } else note("exactCounts", a === b ? 0 : Number.POSITIVE_INFINITY, a === b, path);
  return out;
}

const { cases, forecastFixtures } = loadAll();
const js = computeJs(cases, forecastFixtures);
const expected = readFixture("python-expected.json");

test("the committed fixtures are fabricated and the acceptance criteria were not edited after the Python run", () => {
  for (const f of Object.values(forecastFixtures)) {
    assert.equal(f.synthetic, true);
    assert.ok(f.cohort.every((s) => s.synthetic === true && s.student.startsWith("SYN-")));
  }
  const text = readFileSync(
    fileURLToPath(new URL("./wida-validation/fixtures/acceptance-criteria.json", import.meta.url)),
    "utf8",
  );
  assert.equal(expected.meta.criteriaSha256, createHash("sha256").update(text).digest("hex"));
  assert.equal(criteria.preRegisteredOn, "2026-12-01");
  assert.match(criteria.dataScope, /Synthetic cohorts only/);
});

test("pre-registered forecast gate equals VALIDATION_CONFIG in production", () => {
  assert.deepEqual(criteria.forecastGate.config, JSON.parse(JSON.stringify(VALIDATION_CONFIG)));
  assert.deepEqual(
    Object.keys(tol)
      .filter((k) => k !== "note")
      .sort(),
    [...new Set([...rules.rules.map((r) => r.class), rules.default, "theilSen"])].sort(),
  );
});

test("comparator detects a tampered value, a missing key and a changed length", () => {
  const copy = JSON.parse(JSON.stringify(js));
  copy.descriptive["small-n7"].mean += 1e-6;
  assert.ok(compare(copy, js).failures.includes("descriptive.small-n7.mean"));
  const gone = JSON.parse(JSON.stringify(js));
  delete gone.forecast.randomWalk.models.ridge.mae;
  assert.ok(compare(gone, js).failures.some((p) => p.endsWith("ridge.mae")));
  const longer = JSON.parse(JSON.stringify(js));
  longer.tDistribution.quantiles.push(1);
  assert.ok(compare(longer, js).failures.length > 0);
  const probOk = JSON.parse(JSON.stringify(js));
  probOk.forecast.levelDependent.models.ridge.brier["3"] += 1e-7; // inside the normalProbability tolerance
  assert.equal(compare(probOk, js).failures.length, 0);
  probOk.forecast.levelDependent.models.ridge.brier["3"] += 1e-4;
  assert.equal(compare(probOk, js).failures.length, 1);
});

test("production JavaScript agrees with the independent Python reference on every compared statistic", () => {
  const out = compare(js, expected.results);
  assert.deepEqual(out.failures, []);
  assert.ok(out.leaves > 1400, `only ${out.leaves} leaves compared`);
  for (const [cls, row] of Object.entries(out.byClass))
    assert.ok(row.max <= tol[cls].tolerance, `${cls} max deviation ${row.max}`);
});

test("every section of the statistics is covered by the Python expected values", () => {
  assert.deepEqual(Object.keys(js).sort(), Object.keys(expected.results).sort());
  for (const k of Object.keys(js))
    assert.deepEqual(Object.keys(js[k]).sort(), Object.keys(expected.results[k]).sort(), k);
});

test("the committed JavaScript snapshot (js-production.json) is current", () => {
  assert.deepEqual(compare(js, readFixture("js-production.json")).failures, []);
});

test("forecast parity: split isolation, selected model and gate decisions match", () => {
  for (const k of ["levelDependent", "randomWalk"]) {
    assert.equal(js.forecast[k].selected, expected.results.forecast[k].selected);
    assert.equal(js.forecast[k].status, expected.results.forecast[k].status);
    assert.deepEqual(js.forecast[k].splitIsolation, { overlap: 0, testAfterTraining: true });
    for (const [id, m] of Object.entries(js.forecast[k].models))
      assert.equal(m.passes, expected.results.forecast[k].models[id].passes, `${k} ${id}`);
  }
  assert.equal(js.forecast.levelDependent.status, "validated");
  assert.ok(
    Object.entries(js.forecast.randomWalk.models).every(
      ([id, m]) => id === "persistence" || m.passes === false,
    ),
  );
});

const venvPython = join(homedir(), ".cache", "wida-validation", "venv", "bin", "python");
test("live parity: run the Python reference now and compare (skipped without the virtualenv)", (t) => {
  if (!existsSync(venvPython)) {
    t.skip(
      `virtualenv not found at ${venvPython}; see tools/wida-validation/README.md to create it. Part 1 above already checks the committed Python values.`,
    );
    return;
  }
  const dir = mkdtempSync(join(tmpdir(), "wida-parity-"));
  const outFile = join(dir, "python-live.json");
  const script = fileURLToPath(new URL("./wida-validation/run_validation.py", import.meta.url));
  const run = spawnSync(venvPython, [script, "--skip-lab", "--expected", outFile], {
    encoding: "utf8",
    env: {
      ...process.env,
      PYTHONDONTWRITEBYTECODE: "1",
      PYTHONPATH: fileURLToPath(new URL("./wida-validation", import.meta.url)),
    },
    timeout: 120000,
  });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  const live = JSON.parse(readFileSync(outFile, "utf8"));
  assert.deepEqual(compare(js, live.results).failures, []);
});
