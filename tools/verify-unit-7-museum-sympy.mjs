#!/usr/bin/env node
// Zero Point answer keys, decided by SymPy. Samples every generator (default 210 items each), reads each English
// prompt with tools/lib/zero-point-solver.mjs and hands the resulting statements to the local edu-ai checker
// (~/hf-lab, the engine behind edu_ai_math_verify). Exit 3 = SKIP when that checker is not on this machine;
// tools/unit-7-museum.test.mjs judges the same statements with exact fractions everywhere else.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { LESSONS, makeItem } from "../curriculum/unit-7-museum/src/problems/index.mjs";
import { derive } from "./lib/zero-point-solver.mjs";

const lab = join(homedir(), "hf-lab");
const python = join(lab, ".venv/bin/python");
if (!existsSync(python)) {
  console.log("SKIP verify-unit-7-museum-sympy: the local SymPy checker is not installed");
  process.exit(3);
}
const per = Number(process.argv[2] ?? 210);
const rows = [];
for (const [lesson, set] of Object.entries(LESSONS))
  for (const gen of Object.keys(set))
    for (let i = 0; i < per; i++) {
      const item = makeItem(lesson, gen, 1 + (i % 3), `sympy${i}`);
      rows.push({ id: item.id, statements: derive(item) });
    }
// SymPy reads "6.8" as a binary float. A printed decimal is an exact number, so send 68/10.
const exact = (s) =>
  s.replace(/(\d+)\.(\d+)/g, (_, w, d) => `(${BigInt(w + d)}/${10n ** BigInt(d.length)})`);
const input = JSON.stringify(rows, (k, v) =>
  (k === "a" || k === "b") && typeof v === "string" ? exact(v) : v,
);
const program = String.raw`
import json, sys
from functools import lru_cache
from hflab.mathcheck import check, _parse
@lru_cache(maxsize=None)
def val(s): return _parse(s)
def holds(s):
    if s["op"] in ("==", "!="):
        ok = check("equal", a=s["a"], b=s["b"])["ok"]
        return ok if s["op"] == "==" else not ok
    d = val(s["a"]) - val(s["b"])
    return bool(d < 0) if s["op"] == "<" else bool(d > 0)
def judge(s):
    if "some" in s: return any(judge(x) for x in s["some"])
    if "every" in s: return all(judge(x) for x in s["every"]) == s["truth"]
    return holds(s) == s["truth"]
rows = json.load(sys.stdin)
bad = [r["id"] for r in rows if not all(judge(s) for s in r["statements"])]
print(json.dumps({"items": len(rows), "bad": bad[:20], "failed": len(bad)}))
`;
const run = spawnSync(python, ["-c", program], {
  cwd: lab,
  input,
  encoding: "utf8",
  maxBuffer: 1 << 28,
});
if (run.status !== 0) {
  console.error(run.stderr.slice(-1500));
  process.exit(1);
}
const out = JSON.parse(run.stdout.trim().split("\n").at(-1));
console.log(
  `SymPy judged ${out.items} items (${per} for each generator): ${out.failed} wrong keys`,
  out.bad,
);
process.exit(out.failed ? 1 : 0);
