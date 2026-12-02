import assert from "node:assert/strict";
import { execFileSync, execSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runPack } from "../../bedrock/run.mjs";
import { createMockAws, testGuard } from "../lib/mock-bedrock.mjs";
import { cleanGitEnv } from "../lib/privacy.mjs";
import { buildRequests, PACK, permutationFor, SAMPLES } from "./build-input.mjs";
import { enumerateItems, normalizeNode } from "./enumerate-items.mjs";
import { judgeItem, readSample, sameAnswer } from "./judge.mjs";
import { parseResults } from "./parse-results.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

/** A throwaway git repo shaped like the curriculum: bank, lesson config, numeric bank, and paths that must never be read. */
function fixtureRepo() {
  const root = mkdtempSync(join(tmpdir(), "akbs-"));
  const w = (rel, data) => {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), JSON.stringify(data));
  };
  const bank = [];
  for (let k = 2; k < 36; k++)
    bank.push({
      stem: `What is ${k} + ${k}?`,
      choices: [String(2 * k), String(2 * k + 1), String(k), String(k * k)],
      correctIndex: 0,
      explanation: "SECRET_EXPLANATION_TOKEN",
    });
  bank.push({ stem: "What is 40 + 40?", choices: ["79", "80", "81", "82"], correctIndex: 0 }); // miskeyed: 80 is right
  bank.push({
    stem: "Look at the picture. How many dots are there?",
    choices: ["3", "4", "5", "6"],
    correctIndex: 1,
  });
  bank.push({ stem: "Which is a prime number?", choices: ["9", "15", "7", "21"], correctIndex: 2 });
  w("spiral-review/bank.json", { items: bank });
  // lesson-config style: `answer` is the index; the same question appears in a group copy
  const cfg = {
    practice: [
      {
        stem: "What is 100 - 1?",
        choices: ["99", "101", "98", "90"],
        answer: 0,
        explanation: "SECRET_EXPLANATION_TOKEN",
      },
    ],
  };
  w("lessons/9-9/config.json", cfg);
  w("lessons/9-9-group1/config.json", cfg);
  const numeric = [];
  for (let k = 2; k < 36; k++)
    numeric.push({ prompt: `Compute ${k} times 10 exactly.`, answer: String(k * 10) });
  w("data/numeric-bank.json", { problems: numeric });
  w("data/roster-export/items.json", [
    { stem: "PRIVATE roster question", choices: ["a", "b"], correctIndex: 0 },
  ]);
  w("audit/raw/dump.json", [
    { stem: "raw audit dump question", choices: ["a", "b"], correctIndex: 0 },
  ]);
  w("data/unkeyed.json", [{ stem: "Which one has no key here?", choices: ["a", "b"] }]);
  execSync("git init -q && git add -A", { cwd: root, env: cleanGitEnv() });
  return root;
}

// Truth for the fixture: solve what the question says, independent of the key.
const truth = (stem) => {
  let m = /What is (\d+) \+ (\d+)\?/.exec(stem);
  if (m) return String(Number(m[1]) + Number(m[2]));
  if (/100 - 1/.test(stem)) return "99";
  if (/prime number/.test(stem)) return "7";
  m = /Compute (\d+) times 10/.exec(stem);
  return m ? String(Number(m[1]) * 10) : null;
};

function respond(text) {
  const stem = /Question: (.*)/.exec(text)[1];
  if (/picture/.test(stem))
    return JSON.stringify({
      work: "",
      answerable: false,
      answer_index: null,
      correct_indices: [],
      answer_text: "",
      ambiguity: "missing figure or passage",
      confidence: 1,
    });
  const t = truth(stem);
  const shown = [...text.matchAll(/^(\d+): (.*)$/gm)];
  if (shown.length) {
    const hit = shown.find((x) => x[2] === t);
    return JSON.stringify({
      work: "solved",
      answerable: true,
      answer_index: Number(hit[1]),
      correct_indices: [Number(hit[1])],
      answer_text: t,
      ambiguity: "none",
      confidence: 5,
    });
  }
  return JSON.stringify({
    work: "solved",
    answerable: true,
    answer_index: null,
    correct_indices: [],
    answer_text: t,
    ambiguity: "none",
    confidence: 5,
  });
}

test("enumeration: reads public JSON only, merges group copies, resolves every key style, skips unkeyed", () => {
  const root = fixtureRepo();
  const { items, stats } = enumerateItems(root);
  const stems = items.map((i) => i.stem);
  assert.ok(
    !stems.some((s) => /PRIVATE|raw audit/.test(s)),
    "privacy and audit paths are never read",
  );
  assert.equal(stats.unkeyed, 1);
  const lesson = items.find((i) => i.stem === "What is 100 - 1?");
  assert.equal(lesson.sources.length, 2, "group copy merged into one item with both sources");
  assert.equal(lesson.keyIndex, 0);
  assert.equal(items.filter((i) => i.kind === "numeric").length, 34);
});

test("normalizeNode handles answer-as-text and q/options shapes", () => {
  const a = normalizeNode({
    q: "Which color is the sky today?",
    options: ["red", "blue"],
    answer: "Blue",
  });
  assert.equal(a.keyIndex, 1);
  assert.equal(
    normalizeNode({ stem: "What is the area of the box?", choices: ["1", "2"], answer: "7" })
      .unkeyed,
    true,
  );
});

test("the enumerator sees every item the answer-key gate sees (correctIndex subset parity)", () => {
  const gateOut = execFileSync("node", ["tools/validate-bank-answers.mjs"], {
    cwd: REPO,
    env: cleanGitEnv(),
    encoding: "utf8",
  });
  const gateCount = Number(/(\d+) multiple-choice items/.exec(gateOut)[1]);
  const files = execSync("git ls-files '*.json'", {
    cwd: REPO,
    env: cleanGitEnv(),
    maxBuffer: 1 << 29,
  })
    .toString()
    .trim()
    .split("\n")
    .filter((f) => !/^(node_modules|dist|reports|output|canvas-packages|lumen-harbor)\//.test(f))
    .filter((f) => !f.endsWith("package.json") && !f.endsWith("package-lock.json"));
  const { stats } = enumerateItems(REPO, { files });
  assert.equal(stats.gateChoiceNodes, gateCount);
});

test("requests: 3 samples per item, later samples reorder choices, no key or explanation is ever sent", async () => {
  const root = fixtureRepo();
  const reqs = await buildRequests({ root });
  const { items } = enumerateItems(root);
  assert.equal(reqs.length, items.length * SAMPLES);
  assert.ok(
    reqs.every((r) => !/SECRET_EXPLANATION_TOKEN|correctIndex|authored/i.test(r.system + r.user)),
  );
  const one = reqs.filter((r) => r.meta.item.stem === "What is 40 + 40?");
  assert.equal(one.length, 3);
  assert.notEqual(one[0].user, one[1].user, "sample 2 shows a different order");
  assert.deepEqual(one[0].meta.perm, [0, 1, 2, 3]);
  assert.ok(new Set(one.map((r) => r.id)).size === 3);
});

test("permutations are deterministic, valid and never the identity after sample 0", () => {
  for (const n of [2, 3, 4, 5]) {
    for (let s = 1; s < 4; s++) {
      const p = permutationFor("abc", s, n);
      assert.deepEqual([...p].sort(), [...Array(n).keys()]);
      assert.deepEqual(p, permutationFor("abc", s, n));
      assert.notDeepEqual(p, [...Array(n).keys()]);
    }
  }
});

test("judging: the findings and their order", () => {
  const item = { itemId: "x", kind: "choice", keyIndex: 0, keyText: "a", choices: ["a", "b", "c"] };
  const S = (answer, extra = {}) => ({
    valid: true,
    answerable: true,
    answer,
    multi: [answer],
    ambiguity: "none",
    confidence: 4,
    note: "",
    ...extra,
  });
  assert.equal(judgeItem(item, [S(1), S(1), S(1)]).finding, "KEY_DISAGREE_UNANIMOUS");
  assert.equal(judgeItem(item, [S(1), S(1), S(0)]).finding, "KEY_DISAGREE_MAJORITY");
  assert.equal(judgeItem(item, [S(1), S(2), S(1)]).finding, "KEY_DISAGREE_MAJORITY");
  assert.equal(judgeItem(item, [S(1), S(2), S(2)]).finding, "KEY_DISAGREE_MAJORITY");
  assert.equal(judgeItem(item, [S(1), S(2), S(0)]).finding, "AMBIGUOUS_SPLIT");
  assert.equal(judgeItem(item, [S(0), S(0), S(0)]).finding, "AGREE");
  assert.equal(
    judgeItem(item, [S(0, { multi: [0, 1] }), S(0, { multi: [0, 1] }), S(0)]).finding,
    "MULTIPLE_CORRECT",
  );
  assert.equal(
    judgeItem(item, [
      S(0, { ambiguity: "no correct choice" }),
      S(1, { ambiguity: "no correct choice" }),
      S(1),
    ]).finding,
    "NO_CORRECT_CHOICE",
  );
  assert.equal(
    judgeItem(item, [S(null, { answerable: false }), S(null, { answerable: false }), S(0)]).finding,
    "NEEDS_CONTEXT",
  );
  assert.ok(judgeItem(item, [S(1), S(1), S(1)]).score > judgeItem(item, [S(1), S(1), S(0)]).score);
});

test("numeric answers compare by value", () => {
  assert.ok(sameAnswer("1/2", "0.5"));
  assert.ok(sameAnswer("$4.50", "4.5"));
  assert.ok(!sameAnswer("12", "13"));
});

test("a garbled model reply is a skipped sample, not a crash", () => {
  const s = readSample({ text: "I cannot do this" }, { perm: [0, 1] }, { kind: "choice" });
  assert.equal(s.valid, false);
});

test("mocked end to end: one command's worth of work produces a ranked review sheet", async () => {
  const root = fixtureRepo();
  const requests = await buildRequests({ root });
  assert.ok(requests.length >= 100);
  const { guard } = testGuard(PACK.workload, 60);
  const aws = createMockAws({ respond });
  const outDir = mkdtempSync(join(tmpdir(), "akbs-out-"));
  const out = await runPack({
    meta: PACK,
    requests,
    modelKey: PACK.model,
    aws,
    guard,
    runDir: mkdtempSync(join(tmpdir(), "akbs-run-")),
    sleep: async () => {},
    pollMs: 1,
    parseResults: (a) => parseResults({ ...a, outDir, options: {} }),
  });
  const csv = readFileSync(join(outDir, "answer-key-review.csv"), "utf8").split("\n");
  assert.match(csv[0], /^"rank","priority_score","finding"/);
  assert.match(csv[1], /"KEY_DISAGREE_UNANIMOUS"/, "the miskeyed item ranks first");
  assert.match(csv[1], /What is 40 \+ 40\?/);
  assert.ok(
    csv.some((l) => /missing figure|picture/.test(l) && /NEEDS_CONTEXT/.test(l)),
    "needs-context item flagged",
  );
  assert.ok(!csv.some((l) => /"What is 7 \+ 7\?"/.test(l)), "agreeing items are not listed");
  assert.ok(csv.every((l) => !l.includes("human_verified")));
  assert.ok(csv.slice(1, 3).every((l) => /ai_flag_unreviewed/.test(l) || l === ""));
  assert.equal(out.summary.byFinding.KEY_DISAGREE_UNANIMOUS, 1);
  assert.equal(out.summary.byFinding.AGREE, out.summary.items - 2);
});
