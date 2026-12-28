// The rules of the six 3D games, checked without a browser: every mission can be solved, every island has a route,
// every fusion is a true equation, and no question can show two right answers.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ALL_SKILLS, seededRandom, validateAnswer } from "../../problem-bank.js";
import * as B from "../models/builder-model.js";
import * as C from "../models/claim-model.js";
import * as F from "../models/fusion-model.js";
import * as H from "../models/hopper-model.js";
import * as Q from "../models/quest-model.js";

const GRADES = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const both = (v, where) => {
  assert.ok(v.en && v.es, `${where} needs English and Spanish`);
  assert.doesNotMatch(`${v.en}${v.es}`, /undefined|NaN|null/, where);
};

test("questions: every skill deals fair choices, one right answer, both languages", () => {
  for (const skill of ALL_SKILLS)
    for (let seed = 1; seed <= 60; seed += 1) {
      const where = `${skill.grade}:${skill.id} seed ${seed}`;
      const q = Q.askFrom(skill, seededRandom(seed));
      assert.ok(q, `${where} made no question`);
      both(q.text, where);
      assert.equal(q.choices.filter((c) => c.right).length, 1, where);
      assert.ok(q.choices.length >= 2 && q.choices.length <= 3, where);
      assert.equal(new Set(q.choices.map((c) => c.text.en)).size, q.choices.length, where);
      for (const c of q.choices) {
        both(c.text, where);
        const typed = c.text.en.replaceAll("−", "-");
        assert.equal(Boolean(validateAnswer(typed, q.item)), c.right, `${where}: ${c.text.en} for ${q.text.en}`);
      }
      if (/dots|counters/.test(q.text.en) && skill.grade === 0 && ["subitize", "count-cardinality"].includes(skill.id)) {
        const n = q.picture?.dots?.length ?? q.picture?.count;
        assert.equal(String(n), q.item.displayAnswer, `${where}: the picture must match the count`);
      }
    }
});

test("questions: a missed skill comes back within a few turns", () => {
  const deck = Q.createDeck({ grade: 3, rng: seededRandom(4) });
  const first = deck.next();
  deck.missed(first);
  const later = [deck.next(), deck.next(), deck.next()];
  assert.ok(later.some((q) => q.comeback && q.skill === first.skill));
  assert.equal(deck.waiting, 0);
});

test("builder: every mission has a build that passes, and an empty floor never does", () => {
  for (const grade of GRADES)
    for (let seed = 1; seed <= 200; seed += 1) {
      let before = null;
      const list = B.missionsFor(grade, seededRandom(seed));
      assert.equal(list.length, 5);
      for (const m of list) {
        const where = `grade ${grade} seed ${seed} ${m.kind}(${m.args})`;
        both(m.text, where);
        both(m.hint, where);
        const floor = m.solution(before);
        assert.ok(floor.flat().every((h) => h <= B.MAX_H) && floor.length === B.SIZE, where);
        const now = B.measure(floor);
        assert.deepEqual(m.check(now, before), { ok: true }, where);
        const empty = m.check(B.measure(B.emptyFloor()), before);
        assert.equal(empty.ok, false, where);
        both(empty.note, where);
        if (/Again$/.test(m.kind)) assert.equal(m.check(before, before).ok, false, `${where}: the same shape must not count twice`);
        before = now;
      }
    }
});

test("builder: volume, surface and perimeter are counted right", () => {
  const m = B.measure(B.prismFloor(2, 3, 4));
  assert.deepEqual([m.cubes, m.surface, m.perimeter], [24, 52, 10]);
  assert.equal(B.measure(B.floorOf([[0, 0, 2], [1, 1, 2]])).box, null);
});

test("hopper: every level has a route that avoids storms and never starts on the goal", () => {
  for (const grade of GRADES)
    for (let number = 0; number < H.LEVELS; number += 1)
      for (let seed = 1; seed <= 40; seed += 1) {
        const level = H.makeLevel(grade, number, seededRandom(seed * 31 + number));
        const where = `grade ${grade} level ${number} seed ${seed}`;
        const best = H.solutions(level)[0];
        assert.ok(best?.length >= 2, where);
        assert.equal(H.travel(level, best).end, "goal", where);
        assert.notEqual(level.start, level.goal, where);
        assert.ok(!level.storms.includes(level.goal) && !level.storms.includes(level.start), where);
        for (const c of level.cards) both(H.cardSpoken(c, level), where);
      }
});

test("hopper: a card's label says exactly how far it jumps", () => {
  const frac = (s) => { const [n, d] = s.split("/").map(Number); return n / (d || 1); };
  for (const [grade, per] of [[4, 8], [5, 12]])
    for (const c of H.lineFor(grade).cards) {
      const [, sign, size] = c.label.match(/^([+−]) (.+)$/);
      assert.equal(c.v, (sign === "−" ? -1 : 1) * frac(size) * per, c.label);
    }
  for (const c of H.lineFor(3, () => 0).cards) {
    const [, sign, n] = c.label.match(/^([+−]) (\d+) × 3$/);
    assert.equal(c.v, (sign === "−" ? -1 : 1) * n);
  }
  const value = (label) => {
    const js = label.replace(/√(\d+)/g, (_, n) => Math.sqrt(n)).replace("2³", "8").replace("3²", "9").replaceAll("−", "-").replaceAll("×", "*");
    return Function(`return 0 ${js.startsWith("*") ? "+ 1 " : ""}${js}`)();
  };
  for (const grade of [0, 1, 2, 7, 8]) for (const c of H.lineFor(grade).cards) assert.equal(value(c.label), c.v * (grade === 2 ? 5 : 1), c.label);
});

// The number a block's label shows, worked out from the label alone.
const read = (label) => {
  const s = label.replaceAll("−", "-");
  if (s.startsWith("√")) return Math.sqrt(Number(s.slice(1)));
  if (s === "3²") return 9;
  if (s === "2³") return 8;
  if (s.endsWith("%")) return Number(s.slice(0, -1)) / 100;
  if (s.includes("/")) { const [n, d] = s.split("/").map(Number); return n / d; }
  return Number(s);
};
test("fusion: every rule can be completed and every pair is a true equation", () => {
  for (const grade of GRADES)
    for (const rule of F.roundsFor(grade))
      for (const p of rule.pieces) {
        const partners = F.partnersIn(rule, p);
        assert.ok(partners.length, `grade ${grade}: ${p.label} has no partner for ${rule.goalText}`);
        if (rule.exponents) continue;
        for (const q of partners) {
          const made = rule.op === "×" ? read(p.label) * read(q.label) : read(p.label) + read(q.label);
          assert.ok(Math.abs(made - read(rule.goalText)) < 1e-9, `${p.label} ${rule.op} ${q.label} is not ${rule.goalText}`);
        }
      }
  assert.equal(F.roundsFor(8)[0].pieces[0].label, "10¹");
  assert.equal(F.roundsFor(8)[1].pieces[0].label, "10⁻²");
});

test("fusion: drops land, fuse, fall and chain", () => {
  const rule = F.roundsFor(1)[0];
  const block = (value) => ({ value, label: String(value) });
  let board = F.emptyBoard();
  board = F.drop(board, 0, block(4), rule).board;
  const hit = F.drop(board, 0, block(6), rule);
  assert.equal(hit.fusions.length, 1);
  assert.deepEqual(hit.board, F.emptyBoard());
  // 6 sits on 3 in column 1. A 7 lands beside the 3; when both vanish the 6 falls next to the 4.
  const set = [[block(4)], [block(3), block(6)], [], [], []];
  const chain = F.drop([[block(7)], [block(8), block(7)], [], [], []], 0, block(3), rule);
  assert.equal(chain.fusions.length, 1);
  assert.equal(F.drop(set, 2, block(7), rule).fusions.length, 2, "7 takes the 3, then the 6 falls beside the 4");
  assert.equal(F.isFull(Array.from({ length: F.COLS }, () => Array(F.ROWS).fill(block(1)))), true);
});

test("claim: rolls fit the grade, footprints cover the area, the robot only plays legal moves", () => {
  for (const grade of GRADES)
    for (let seed = 1; seed <= 60; seed += 1) {
      const rng = seededRandom(seed);
      let city = C.emptyCity();
      for (let turn = 0; turn < C.turnsFor(grade) * 2; turn += 1) {
        const roll = C.rollFor(grade, rng);
        const prints = C.footprints(roll);
        assert.ok(prints.length);
        for (const [l, w] of prints) assert.equal(l * w, C.rollArea(roll));
        const move = C.robotMove(city, roll, rng);
        assert.equal(Boolean(move), C.canPlay(city, roll));
        if (move) city = C.claim(city, move.x, move.z, move.l, move.w, 1 + (turn % 2));
      }
      assert.ok(C.score(city, 1) + C.score(city, 2) <= C.CITY ** 2);
    }
  assert.throws(() => C.claim(C.claim(C.emptyCity(), 0, 0, 2, 2, 1), 1, 1, 2, 2, 2));
});

test("questions: the right number cannot be picked by size or by its form", () => {
  for (const id of ["subtract-large", "decimal-sub", "subtract-10", "subtract-100", "decimal-add"]) {
    const skill = ALL_SKILLS.find((s) => s.id === id);
    const rank = [0, 0, 0];
    for (let seed = 1; seed <= 300; seed += 1) {
      const q = Q.askFrom(skill, seededRandom(seed));
      const sorted = q.choices.map((c) => ({ v: Q.valueOf(c.text.en), right: c.right })).sort((a, b) => a.v - b.v);
      if (sorted.length === 3) rank[sorted.findIndex((c) => c.right)] += 1;
    }
    const total = rank[0] + rank[1] + rank[2];
    for (const n of rank) assert.ok(n < total * 0.6, `${id}: right answer by rank ${rank}`);
  }
  for (const skill of ALL_SKILLS.filter((s) => ["volume-fractional", "line-plots", "fraction-line", "mixed-numbers"].includes(s.id)))
    for (let seed = 1; seed <= 150; seed += 1) {
      const q = Q.askFrom(skill, seededRandom(seed));
      if (q.item.choices || q.item.kind !== "fraction") continue;
      const form = (t) => (/\d \d+\/\d+/.test(t) ? "mixed" : t.includes("/") ? "fraction" : "plain");
      const right = q.choices.find((c) => c.right).text.en;
      assert.ok(q.choices.filter((c) => form(c.text.en) === form(right)).length > 1, `${skill.id}: ${q.choices.map((c) => c.text.en)}`);
    }
});

test("claim: arrays lie as rows by squares, and a roll is offered whenever any would fit", () => {
  assert.deepEqual(C.footprints({ mode: "array", a: 4, b: 6 })[0], [6, 4]);
  assert.deepEqual(C.footprints({ mode: "strip", a: 2, b: 3 })[0], [5, 1]);
  // A city with a single open 2 by 1 gap still offers grade 3 a building, and a full one offers nothing.
  const city = C.emptyCity().map((row) => row.map(() => 1));
  assert.equal(C.fittingRoll(3, city), null);
  city[0][0] = city[1][0] = 0;
  const roll = C.fittingRoll(3, city);
  assert.equal(C.rollArea(roll), 2);
});

test("saved hearts for 3D worlds survive a reload", async () => {
  const { cleanShelf } = await import("../save.js");
  assert.deepEqual(cleanShelf({ favorites: ["3d:glider", "match", "<b>"] }).favorites, ["3d:glider", "match"]);
});

test("hopper: the success line is a true statement for every jump, in both languages", () => {
  const value = (text) => {
    const m = text.replaceAll("−", "-").match(/^(-?)(?:(\d+) )?(\d+)(?:\/(\d+))?$/);
    return (m[1] ? -1 : 1) * (Number(m[2] || 0) + Number(m[3]) / Number(m[4] || 1));
  };
  for (const grade of GRADES)
    for (let seed = 1; seed <= 40; seed += 1) {
      const level = H.makeLevel(grade, seed % H.LEVELS, seededRandom(seed));
      const path = H.solutions(level)[0];
      const { stops } = H.travel(level, path);
      path.forEach((index, i) => {
        const card = level.cards[index];
        const told = H.jumpTold(level, stops[i], card, stops[i + 1]);
        both(told, `grade ${grade} seed ${seed}`);
        if (grade !== 6) return assert.equal(told.en, `${level.text(stops[i])} ${card.label} = ${level.text(stops[i + 1])}`);
        assert.doesNotMatch(`${told.en}${told.es}`, /[→←±=]/);
        const move = told.en.match(/^From (\S+), (\d+) (right|left) is (\S+)$/);
        const flip = told.en.match(/^The opposite of (\S+) is (\S+)$/);
        if (move) assert.equal(value(move[1]) + (move[3] === "right" ? 1 : -1) * Number(move[2]), value(move[4]));
        else assert.equal(value(flip[1]) + value(flip[2]), 0);
      });
    }
});

test("claim: both sides get the same number of turns unless the city is full", () => {
  for (const grade of GRADES)
    for (let seed = 1; seed <= 120; seed += 1) {
      const rng = seededRandom(seed);
      let city = C.emptyCity();
      const turns = [0, 0];
      for (let turn = 0; turn < C.turnsFor(grade) * 2; turn += 1) {
        const roll = C.fittingRoll(grade, city, rng);
        if (!roll) continue;
        const m = C.robotMove(city, roll, rng);
        city = C.claim(city, m.x, m.z, m.l, m.w, 1 + (turn % 2));
        turns[turn % 2] += 1;
      }
      if (turns[0] !== turns[1]) assert.ok(city.flat().every(Boolean) || grade <= 2, `grade ${grade} seed ${seed}: ${turns}`);
      if (grade <= 2) assert.equal(turns[0], turns[1]);
    }
});
