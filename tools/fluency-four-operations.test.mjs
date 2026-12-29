// 4 Operations (math/fluency-lab/four-operations): answers are recomputed here in exact fractions from the printed
// prompt, so the generator is not checking itself. Also: hints, traps, Spanish, packets and saved data.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  errorTask,
  LEVELS,
  make,
  makeSet,
  rng,
  SKILLS,
  sameAnswer,
} from "../math/fluency-lab/four-operations/core.js";
import {
  cleanOps,
  emptyOps,
  noteAnswer,
  noteReviewed,
} from "../math/fluency-lab/four-operations/store.js";
import { buildPacket, packetHtml, printHtml } from "./lib/fluency-ops-packet.mjs";

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (n, d = 1n) => {
  const s = d < 0n ? -1n : 1n;
  return [s * n, s * d];
};
function exact(text) {
  const t = text.replace(/[()\s]/g, "").replace(/−/g, "-");
  if (t.includes("/")) return frac(...t.split("/").map(BigInt));
  const [whole, dec = ""] = t.split(".");
  return frac(BigInt(whole + dec), 10n ** BigInt(dec.length));
}
const APPLY = {
  "+": ([a, b], [c, d]) => frac(a * d + c * b, b * d),
  "−": ([a, b], [c, d]) => frac(a * d - c * b, b * d),
  "×": ([a, b], [c, d]) => frac(a * c, b * d),
  "÷": ([a, b], [c, d]) => frac(a * d, b * c),
};

let checked = 0;
for (const skill of SKILLS) {
  for (let seed = 1; seed <= 300; seed += 1) {
    const it = make(skill, rng(seed));
    const m = /^(.+?) ([+−×÷]) (.+)$/.exec(it.prompt);
    assert.ok(m, `${skill.id}: unreadable prompt ${it.prompt}`);
    const [, left, sign, right] = m;
    if (it.kind === "remainder") {
      const a = Number(left);
      const b = Number(right);
      const [q, r = "0"] = it.answer.split(" R ");
      assert.equal(Number(q) * b + Number(r), a, `${skill.id}: ${it.prompt} = ${it.answer}`);
      assert.ok(Number(r) < b, `${skill.id}: remainder too big in ${it.prompt}`);
    } else {
      const want = APPLY[sign](exact(left), exact(right));
      const got = exact(it.answer);
      assert.equal(got[0] * want[1], want[0] * got[1], `${skill.id}: ${it.prompt} = ${it.answer}`);
      if (it.kind === "fraction" && it.answer.includes("/")) {
        const [n, d] = it.answer.split("/").map(Number);
        assert.equal(gcd(n, d), 1, `${skill.id}: not in lowest terms ${it.answer}`);
      }
    }
    assert.ok(sameAnswer(it.answer, it.answer, it.kind), `${skill.id}: answer not accepted`);
    for (const trap of it.traps)
      assert.ok(
        !sameAnswer(trap.value, it.answer, it.kind),
        `${skill.id}: trap equals answer in ${it.prompt}`,
      );
    const task = errorTask(it, rng(seed));
    if (task) {
      assert.ok(task.choices.includes(task.code));
      assert.equal(new Set(task.choices).size, task.choices.length);
    }
    for (const text of [it.hint1, it.hint2, ...it.steps])
      assert.ok(text.en && text.es, `${skill.id}: missing English or Spanish`);
    checked += 1;
  }
  const set = makeSet([skill], 8, 42);
  assert.equal(
    new Set(set.map((i) => i.prompt)).size,
    set.length,
    `${skill.id}: repeated problem in a set`,
  );
  assert.ok(set.length >= 6, `${skill.id}: set too small (${set.length})`);
}

const ops = ["addition", "subtraction", "multiplication", "division"];
for (const op of ops)
  for (const level of LEVELS)
    for (const lang of ["en", "es"]) {
      const packet = buildPacket(op, level.id, lang);
      const html = packetHtml(packet);
      for (const part of [...packet.sections.map((x) => x.items), packet.stories, packet.mistakes])
        assert.ok(part.length >= 2, `${op} ${level.id} ${lang}: empty packet section`);
      for (const page of [html, printHtml(packet)])
        assert.ok(
          !/answer[- ]key|data-answer|data-a=/i.test(page),
          `${op} ${level.id} ${lang}: key in student page`,
        );
      for (const ext of ["docx", "pdf", "html"]) {
        const file = `math/fluency-lab/four-operations/downloads/${op}/${op}-${level.slug}-${lang}.${ext}`;
        assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `missing download ${file}`);
      }
    }

const record = emptyOps();
noteAnswer(record, "add-20", { correct: false, helped: true, itemSeed: 7 });
noteAnswer(record, "add-20", { correct: true, helped: false, itemSeed: 8 });
assert.deepEqual(cleanOps(JSON.parse(JSON.stringify(record))), record);
noteReviewed(record, "add-20", 7);
assert.equal(record.missed.length, 0);
assert.deepEqual(
  cleanOps({
    version: 1,
    skills: { "<x>": {} },
    missed: [{ skillId: "a b", seed: -1 }],
    resume: { op: "addition" },
  }),
  emptyOps(),
);

console.log(
  `fluency-four-operations: ${checked} generated problems verified, ${ops.length * LEVELS.length * 2} packets checked.`,
);
