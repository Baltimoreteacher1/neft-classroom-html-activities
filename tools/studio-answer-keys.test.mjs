// Right answers must be marked right. Two shipped defects:
// - Math studio "Apply" blanks keyed with a list of accepted forms rejected every one of them.
// - Studio table cells collapsed "-1 1/4" to "-11/4": the wrong value passed and -5/4 failed.
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { checkBlank } from "../assets/math-studio/core.mjs";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const read = (f) => readFileSync(join(REPO_ROOT, f), "utf8");

const blankKeys = globSync("math/studio/*/index.html", { cwd: REPO_ROOT }).flatMap((file) => {
  const html = read(file);
  const at = html.indexOf('"answers":[');
  if (at < 0) return [];
  const rest = html.slice(at + '"answers":'.length);
  // The array is JSON inside a larger JSON blob; take the shortest prefix that parses.
  for (let end = rest.indexOf("]"); end >= 0; end = rest.indexOf("]", end + 1)) {
    try {
      return JSON.parse(rest.slice(0, end + 1)).map((key, i) => ({ file, i, key }));
    } catch {}
  }
  throw new Error(`${file}: unreadable answers list`);
});

test("every accepted form of every math studio blank is marked right", () => {
  const keyed = blankKeys.filter((b) => b.key !== null);
  assert.ok(keyed.length > 250, `only ${keyed.length} blank keys found`);
  const rejected = keyed.flatMap((b) =>
    [b.key]
      .flat()
      .filter((form) => !checkBlank(b.key, String(form)))
      .map((form) => `${b.file} #${b.i}: ${form}`),
  );
  assert.deepEqual(rejected, []);
});

test("math studio blanks still reject wrong and empty answers", () => {
  for (const b of blankKeys.filter((x) => x.key !== null)) {
    assert.equal(checkBlank(b.key, ""), false, `${b.file} #${b.i} accepts an empty answer`);
    assert.equal(checkBlank(b.key, "987654321"), false, `${b.file} #${b.i} accepts 987654321`);
  }
  assert.equal(checkBlank(["9", "$9"], "8"), false);
  assert.equal(checkBlank("4 GB", "4"), true);
  assert.equal(checkBlank("4 GB", "6"), false);
});

test("math studio blanks tell a percent from a number, and the given fraction from the answer", () => {
  const decimal = ["0.6", "60/100", "60 percent", "60%"];
  const frame = "The friend who said ___% is correct because 3/5 = ___ = ___%.";
  assert.equal(checkBlank(decimal, "60", frame), false);
  assert.equal(checkBlank(decimal, "3/5", frame), false);
  for (const typed of ["0.6", ".6", "60/100", "60 / 100", "60%", "60 Percent"])
    assert.equal(checkBlank(decimal, typed, frame), true, typed);
});

test("math studio blanks accept phone punctuation, tight coordinates and unrounded values", () => {
  assert.equal(checkBlank(["Sal's", "Sals"], "Sal\u2019s"), true);
  assert.equal(checkBlank(["(-3, 2)"], "(-3,2)"), true);
  assert.equal(checkBlank(["(-3, 2)"], "( \u22123 , 2 )"), true);
  assert.equal(checkBlank(["(-3, 2)"], "(2,-3)"), false);
  const price = blankKeys.find((b) => Array.isArray(b.key) && b.key.includes("$8.33"));
  for (const typed of ["8.33", "8.333", "25/3", "8 1/3"])
    assert.equal(checkBlank(price.key, typed), true, typed);
  assert.equal(checkBlank(price.key, "8.3"), false);
});

test("a 'write it as an improper fraction' cell needs an improper fraction", () => {
  const { window: w } = new JSDOM("<!doctype html><body></body>", { runScripts: "outside-only" });
  for (const f of ["assets/studio-gen/core.js", "assets/studio/kinds-basic.js"]) w.eval(read(f));
  const ok = w.StudioRT.util.cellOk;
  for (const typed of ["10/3", "20/6", " 10 / 3 "])
    assert.equal(ok(typed, "10/3", 0.005, "improper"), true, typed);
  for (const typed of ["3 1/3", "3.333", "333/100", "1/3", ""])
    assert.equal(ok(typed, "10/3", 0.005, "improper"), false, typed);
  const flagged = ["6-2", "6-10"].flatMap((id) =>
    JSON.parse(read(`data/practice-studio/${id}.json`))
      .challenge.missions.filter((m) => /improper fraction/i.test(m.t || ""))
      .flatMap((m) => m.cells.filter((c) => String(c.a).includes("/"))),
  );
  assert.equal(flagged.length, 6);
  assert.ok(flagged.every((c) => c.form === "improper"));
});

test("studio table cells read mixed numbers as mixed numbers", () => {
  const { window: w } = new JSDOM("<!doctype html><body></body>", { runScripts: "outside-only" });
  for (const f of ["assets/studio-gen/core.js", "assets/studio/kinds-basic.js"]) w.eval(read(f));
  const ok = w.StudioRT.util.cellOk;
  for (const typed of ["-1 1/4", "−1 1/4", "-5/4", "-1.25"])
    assert.equal(ok(typed, "-1 1/4"), true, typed);
  for (const typed of ["-11/4", "1 1/4", "-1 3/4"]) assert.equal(ok(typed, "-1 1/4"), false, typed);
  for (const typed of ["2 1/2", "5/2", "2.5"]) assert.equal(ok(typed, "2 1/2"), true, typed);
  assert.equal(ok("21/2", "2 1/2"), false);
  assert.equal(ok("9:15", "9 to 15"), true);
  assert.equal(ok("9", "9 to 15"), false);
});

test("no studio choice list has an empty choice", () => {
  const empty = [];
  const walk = (node, where) => {
    if (Array.isArray(node)) return node.forEach((v, i) => walk(v, `${where}[${i}]`));
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node.c) && node.c.some((choice) => !String(choice ?? "").trim()))
      empty.push(where);
    for (const [k, v] of Object.entries(node)) walk(v, `${where}.${k}`);
  };
  const files = globSync("data/practice-studio/*.json", { cwd: REPO_ROOT });
  assert.ok(files.length > 30, `only ${files.length} studio files found`);
  for (const file of files) walk(JSON.parse(read(file)), file);
  assert.deepEqual(empty, []);
});

test("the shared studio-act kit keeps every helper, in the order the pages load it", () => {
  const scripts = [
    ...read("math/practice-studio/8-3/challenge/index.html").matchAll(
      /src="\/(assets\/studio-act\/(?:core|_kit89|kit)\.js)/g,
    ),
  ].map((m) => m[1]);
  assert.deepEqual(
    scripts.map((s) => s.split("/").pop()),
    ["core.js", "_kit89.js", "kit.js"],
  );
  const { window: w } = new JSDOM("<!doctype html><body></body>", { runScripts: "outside-only" });
  for (const f of ["assets/studio-gen/core.js", "assets/studio/kinds-basic.js", ...scripts])
    w.eval(read(f));
  for (const helper of ["start", "mount"])
    assert.equal(typeof w.StudioAct.kit[helper], "function", `StudioAct.kit.${helper}`);
});
