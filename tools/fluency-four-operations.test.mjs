// 4 Operations (math/fluency-lab/four-operations): answers are recomputed here in exact fractions from the printed
// prompt, so the generator is not checking itself. Also: hints, traps, Spanish, packets and saved data.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  decimalDivisionItem,
  diagnose,
  errorTask,
  LEVELS,
  make,
  makeSet,
  rng,
  SKILLS,
  sameAnswer,
  skillById,
} from "../math/fluency-lab/four-operations/core.js";
import {
  allFacts,
  asked,
  bringBack,
  factTop,
  nextRound,
  noteFact,
  status,
  suggest,
  tip,
} from "../math/fluency-lab/four-operations/facts.js";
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

// Targeted Grade 6 decimal bridges and the bilingual, deterministic packet.
const worked = decimalDivisionItem(1.2, 3, 0.4);
assert.ok(sameAnswer("0.4", worked.answer));
assert.ok(sameAnswer("2/5", worked.answer));
assert.ok(!sameAnswer("4", worked.answer));
assert.ok(!sameAnswer("0.4xyz", worked.answer));
assert.equal(diagnose(worked, "4").code, "placeShift");
assert.ok(worked.steps.some((s) => s.en.includes("12 tenths") && s.es.includes("12 décimos")));
assert.ok(worked.steps.some((s) => s.en.includes("4/10 = 2/5")));
for (const [a, b, answer] of [
  [0.84, 4, 0.21],
  [0.04, 2, 0.02],
  [0.15, 3, 0.05],
  [2.4, 0.6, 4],
]) {
  const it = decimalDivisionItem(a, b, answer);
  assert.ok(sameAnswer(String(answer), it.answer));
  assert.ok(!sameAnswer(String(answer * 10), it.answer));
}
for (const id of ["div-decimal-quotient", "div-decimal-divisor"]) {
  assert.equal(skillById(id).grade, 6);
  assert.equal(skillById(id).bank, "6:decimal-ops");
}
const decimalPacket = (lang) => buildPacket("division", 3, lang);
const signature = (packet) =>
  packet.sections.flatMap((s) => s.items).map(({ prompt, answer }) => [prompt, answer]);
assert.deepEqual(signature(decimalPacket("en")), signature(decimalPacket("es")));
assert.deepEqual(signature(decimalPacket("en")), signature(decimalPacket("en")));
for (const id of ["div-decimal-quotient", "div-decimal-divisor"])
  assert.ok(
    decimalPacket("es")
      .sections.flatMap((s) => s.items)
      .some((it) => it.skillId === id),
  );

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

// Basic facts: every answer recomputed from the printed prompt, rounds stay inside their limits.
let facts = 0;
for (const op of ops)
  for (const f of allFacts(op, 12)) {
    for (const missing of [false, true]) {
      const q = asked(f, missing);
      const filled = q.prompt.includes("= ?")
        ? q.prompt.replace("?", q.answer)
        : q.prompt.replace("?", q.answer);
      const m = /^(\d+) ([+−×÷]) (\d+) = (\d+)$/.exec(filled);
      assert.ok(m, `unreadable fact ${q.prompt}`);
      const [, x, sign, y, z] = m;
      assert.equal(
        APPLY[sign](exact(x), exact(y))[0],
        BigInt(z) * APPLY[sign](exact(x), exact(y))[1],
      );
      assert.ok(!missing || q.prompt.split("?").length === 2);
      facts += 1;
    }
    const help = tip(f);
    assert.ok(help.en && help.es && !/NaN|undefined/.test(help.en + help.es), `tip ${f.key}`);
    // A make-ten tip must break the addend into two parts that are both real.
    if (op === "addition")
      assert.ok(!/ -\d| 0 = |other 0\b/.test(help.en), `odd tip for ${f.prompt}`);
  }
assert.equal(factTop("addition", 0), 5);
assert.equal(factTop("multiplication", 3), 10);
assert.equal(factTop("multiplication", null), 12);
assert.ok(allFacts("division", 12).every((f) => f.a > 0));
assert.ok(allFacts("multiplication", 12, 7).every((f) => f.a === 7 || f.b === 7));

let state = noteFact(undefined, false);
assert.equal(status(state), "shaky");
for (const want of ["growing", "growing", "solid"]) {
  state = noteFact(state, true);
  assert.equal(status(state), want);
}
assert.equal(status(noteFact(state, false)), "shaky");

for (const op of ops)
  for (let seed = 1; seed <= 50; seed += 1) {
    const round = nextRound(op, { "7,8": [1, 0, 0] }, { top: 12, random: rng(seed) });
    assert.equal(round.length, 12);
    assert.equal(new Set(round.map((f) => f.key)).size, 12);
    assert.ok(
      round.some((f) => f.key === "7,8"),
      "a missed fact is in the next round",
    );
  }
const small = nextRound("addition", {}, { top: 5, family: 0, random: rng(2) });
assert.equal(small.length, new Set(small.map((f) => f.key)).size);
assert.ok(small.length > 0 && small.length <= 12);
const queue = nextRound("multiplication", {}, { top: 12, random: rng(9) });
const again = bringBack(queue, 0);
assert.equal(again[4].key, queue[0].key);
assert.equal(bringBack(again, 0).length, again.length, "a fact returns only once");

assert.equal(suggest({ missed: 3 }), "review");
assert.equal(suggest({ tries: 2, right: 2 }), "guided");
assert.equal(suggest({ tries: 10, right: 9 }), "independent");
assert.equal(suggest({ tries: 20, right: 19, hasNext: true }), "next");

const kept = emptyOps();
kept.facts.division = { "3,4": [2, 1, 0] };
assert.deepEqual(cleanOps(JSON.parse(JSON.stringify(kept))), kept);
assert.deepEqual(
  cleanOps({ version: 1, facts: { division: { "<b>": [1, 1, 1], "3,4": "x" } } }),
  emptyOps(),
);

console.log(
  `fluency-four-operations: ${checked} generated problems verified, ${ops.length * LEVELS.length * 2} packets checked, ${facts} fact questions.`,
);
