// The opening investigations: every picture, prediction and answer is worked out from the numbers in the data file, and
// nothing on the cover or before a commitment gives an answer away. node --test tools/math-studio-discover.test.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { readDiscover } from "../assets/math-studio/discover.mjs";
import {
  fillTo,
  judgeTransfer,
  SCENES,
  transferAnswer,
} from "../assets/math-studio/discover-scenes.mjs";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const DIR = join(REPO_ROOT, "data/math-studio/discover");
const registry = JSON.parse(
  readFileSync(join(REPO_ROOT, "data/math-studio/registry.json"), "utf8"),
);
const all = readdirSync(DIR).map((f) => ({
  file: f,
  d: JSON.parse(readFileSync(join(DIR, f), "utf8")),
}));
/** Settings that solve, and that miss, each lesson's hands-on task. */
const SOLVED = {
  "2-8": { h: [5, 5, 5, 5], held: -1 },
  "3-1": { juice: 3, water: 2 },
  "5-1": { w: 7, h: 4 },
  "7-3": { diver: 7, bird: 4 },
  "8-1": { x: 7 },
};
const MISSED = {
  "2-8": [{ h: [2, 5, 9, 4], held: -1 }],
  "3-1": [
    { juice: 2, water: 3 },
    { juice: 4, water: 3 },
    { juice: 0, water: 2 },
  ],
  "5-1": [
    { w: 7, h: 5 },
    { w: 6, h: 4 },
    { w: 7, h: 3 },
  ],
  "7-3": [
    { diver: -7, bird: 4 },
    { diver: 5, bird: 4 },
    { diver: 7, bird: 6 },
  ],
  "8-1": [{ x: 1 }, { x: 11 }],
};
const pairs = (v, out = []) => {
  if (Array.isArray(v) && v.length === 2 && v.every((s) => typeof s === "string")) out.push(v);
  else if (v && typeof v === "object") for (const x of Object.values(v)) pairs(x, out);
  return out;
};

for (const { file, d } of all)
  describe(`investigation ${d.lesson}`, () => {
    const scene = SCENES[d.scene];
    const { play, predict, transfer } = d;

    it("belongs to a lab lesson outside Units 1 and 10 and names a real scene", () => {
      assert.equal(file, `${d.lesson}.json`);
      assert.ok(registry.lessons.some((l) => l.id === d.lesson));
      assert.ok(!/^(1|10)-/.test(d.lesson));
      assert.ok(scene);
    });
    it("has one right prediction, and each choice shows what it claims", () => {
      assert.equal(predict.choices.filter((c) => scene.isRight(predict.task, c)).length, 1);
      for (const c of predict.choices) {
        const ok = scene.isRight(predict.task, c);
        assert.equal(/^Yes!/.test(c.why[0]), ok, c.label[0]);
        assert.equal(/^¡Sí!/.test(c.why[1]), ok, c.label[1]);
      }
    });
    it("accepts the solution and explains each miss", () => {
      assert.equal(scene.check(play.task, SOLVED[d.lesson]).ok, true);
      const start = scene.start(play.task);
      assert.equal(scene.check(play.task, start).ok, false, "must not start solved");
      for (const v of MISSED[d.lesson]) {
        const r = scene.check(play.task, v);
        assert.equal(r.ok, false, JSON.stringify(v));
        assert.ok(r.text[0] && r.text[1]);
      }
    });
    it("does not solve the task on its cover", () => {
      const front = scene.front(play.task);
      assert.equal(scene.check(play.task, front.v).ok, false);
    });
    it("gives nothing away in words while the prediction is open", () => {
      const v = scene.from(predict.task, predict.choices[0]);
      for (const lang of ["en", "es"])
        assert.doesNotMatch(
          scene.alt({ task: predict.task, v, t: 0, covered: true, mood: "wait" }, lang),
          /match|exactly|level\.|nivelada|igual al|exactamente/,
        );
    });
    it("checks the new problem from its own numbers", () => {
      const want = transferAnswer(transfer);
      assert.ok(transfer.rule !== "solution" || want >= 0);
      assert.equal(judgeTransfer(transfer, want).ok, true);
      for (const m of transfer.mistakes || []) {
        const r = judgeTransfer(transfer, m.answer);
        assert.equal(r.ok, false);
        assert.deepEqual(r.slip, m.text);
      }
      if (transfer.rule === "solution")
        assert.equal(
          transfer.choices.filter((c) => c.a * transfer.numbers[0] + c.b === c.right).length,
          1,
        );
      const shown = transfer.rule === "ratio" ? want : transfer.rule === "solution" ? [15] : [want];
      for (const text of transfer.explain)
        for (const n of shown) assert.ok(text.includes(String(n)), `${text} misses ${n}`);
    });
    it("draws finite numbers at every moment, in both languages", () => {
      for (const c of predict.choices)
        for (const t of [0, 0.3, 0.55, 1])
          for (const lang of ["en", "es"]) {
            const view = { task: predict.task, v: scene.to(predict.task, c), t, mood: "wait" };
            assert.doesNotMatch(scene.draw(view, lang), /NaN|undefined|Infinity/);
            assert.doesNotMatch(scene.alt({ ...view, tested: true }, lang), /NaN|undefined/);
          }
    });
    it("is fully bilingual", () => {
      for (const [en, es] of pairs(d)) {
        assert.ok(en.trim() && es.trim());
        // Every number in the English is in the Spanish.
        const nums = (s) => (s.match(/\d+(?:\.\d+)?/g) || []).sort().join();
        assert.equal(nums(en), nums(es), en);
      }
    });
  });

describe("investigation rules", () => {
  it("shares crates without losing any", () => {
    for (const h of [5, 8, 25])
      assert.equal(
        fillTo(25, 5, h).reduce((a, b) => a + b, 0),
        25,
      );
  });
  it("accepts an equivalent batch but not the same difference", () => {
    const task = { juice: 3, water: 2 };
    assert.equal(SCENES.mix.check(task, { juice: 6, water: 4 }).ok, true);
    assert.equal(SCENES.mix.check(task, { juice: 4, water: 3 }).ok, false);
  });
  it("cleans a damaged record instead of trusting it", () => {
    const { d } = all[0];
    for (const bad of [null, [], "x", 7, { phase: "zzz" }, { phase: "found" }, { guess: 99 }])
      assert.equal(readDiscover(bad, d).phase, "cover");
    const used = readDiscover({ phase: "predict", guess: 1, tried: [0, 1, 2] }, d);
    assert.equal(used.phase, "transfer", "no list with every choice used up");
    assert.equal(readDiscover({ phase: "transfer" }, d).phase, "predict");
    assert.equal(readDiscover({ phase: "found", guess: 0, result: "first" }, d).phase, "found");
  });
});
