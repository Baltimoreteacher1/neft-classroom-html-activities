// The K-8 grammar program: every lesson in content/grammar/program is read with the same parser the page uses.
// One right answer per item, English and Spanish throughout, and correct sentences that the lab's own error
// detectors accept, so a lesson never teaches something the writing tools would mark.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const LAB = new URL("../access-practice-lab/", import.meta.url);
const m = await import("../access-practice-lab/src/grammar/model.js");
const { detect } = await import("../access-practice-lab/src/lang/errors.js");
const files = Object.fromEntries(
  ["k-2", "3-5", "6-8"].map((f) => [
    f,
    JSON.parse(readFileSync(new URL(`content/grammar/program/${f}.json`, LAB), "utf8")),
  ]),
);
const grades = m.GRADES.map((g) => ({ ...g, lessons: files[g.file].grades[g.key] }));
const all = grades.flatMap((g) =>
  g.lessons.map((lesson) => ({ g, lesson, at: `${g.key}/${lesson.id}` })),
);
const pair = (v, at) => {
  assert.equal(v?.length, 2, `${at}: needs English and Spanish`);
  assert.ok(
    v.every((s) => typeof s === "string" && s.trim()),
    `${at}: empty language side`,
  );
};

test("nine grades with eight lessons each, and lesson ids that make unique addresses", () => {
  assert.deepEqual(
    grades.map((g) => g.lessons?.length),
    Array(9).fill(m.LESSONS_PER_GRADE),
  );
  for (const g of grades) assert.equal(new Set(g.lessons.map((l) => l.id)).size, 8, g.key);
  for (const { lesson, at } of all) {
    assert.match(lesson.id, /^[a-z][a-z-]+$/, at);
    assert.notEqual(lesson.id, "review", at);
    assert.match(lesson.std, /^L\.(K|[1-8])\.\d/, at);
  }
});

test("every lesson teaches, guides, practices and writes, in both languages", () => {
  for (const { lesson: l, at } of all) {
    for (const k of ["t", "can", "rule", "home"]) pair(l[k], `${at}.${k}`);
    assert.ok(l.show.length >= 2, `${at}: two model sentences`);
    for (const s of l.show) {
      const roles = m.parseRich(s).filter((p) => p.role);
      assert.ok(roles.length, `${at}: "${s}" labels nothing`);
      for (const p of roles) assert.ok(m.ROLES[p.role], `${at}: unknown role ${p.role}`);
    }
    l.flip.l.forEach((x) => pair(x, `${at}.flip`));
    for (const r of m.flipRows(l)) assert.equal(r.length, l.flip.l.length, `${at}: ${r}`);
    for (const o of l.oops) assert.equal(new Set(o.split("|")).size, 2, at);
    pair(l.write.p, `${at}.write`);
    assert.ok(l.write.f.length && l.write.w && l.write.c.length, at);
    l.write.c.forEach((c) => pair(c, `${at}.write.c`));
    assert.ok(m.responsesIn(l) >= 20, `${at}: only ${m.responsesIn(l)} answers`);
    assert.ok(
      l.pick.length >= 3 && l.build.length >= 3 && l.tap.length === 4,
      `${at}: too little practice`,
    );
  }
});

test("sorting cards and matching pairs have exactly one right place", () => {
  for (const { lesson: l, at } of all) {
    l.sort.b.forEach((b) => pair(b, `${at}.sort`));
    assert.equal(l.sort.b.length, l.sort.w.length, at);
    const cards = m.sortCards(l);
    assert.equal(new Set(cards.map((c) => c.t)).size, cards.length, `${at}: repeated sort card`);
    const rows = m.flipRows(l);
    for (const side of [0, -1]) {
      const col = rows.map((r) => r.at(side).replace(/\*/g, ""));
      assert.equal(new Set(col).size, col.length, `${at}: two match cards look the same`);
    }
  }
});

test("each practice item parses, has one right answer and explains it in both languages", () => {
  for (const { lesson: l, at } of all) {
    pair(l.tap[0], `${at}.tap`);
    for (const s of l.tap.slice(1)) {
      const p = m.parseTap(s);
      assert.ok(p.need >= 1 && p.words.some((w) => !w.on && !w.still), `${at}: ${s}`);
      assert.ok(
        p.words.filter((w) => w.on).every((w) => !w.still),
        `${at}: ${s}`,
      );
    }
    for (const s of l.build) {
      const p = m.parseBuild(s);
      assert.ok(p.words.length >= 3 && p.words.length <= 10, `${at}: ${s}`);
      for (const a of p.answers)
        assert.deepEqual(a.split(" ").sort(), [...p.words].sort(), `${at}: ${a}`);
    }
    for (const s of l.pick) {
      const p = m.parsePick(s);
      pair(p.why, `${at}: ${s}`);
      assert.ok(p.options.length >= 2 && p.options.length <= 4, `${at}: ${s}`);
      assert.equal(new Set(p.options).size, p.options.length, `${at}: ${s}`);
    }
    for (const s of l.fix || []) {
      const p = m.parseFix(s);
      pair(p.why, `${at}: ${s}`);
      assert.equal(new Set([p.wrong, p.right, ...p.extra]).size, 2 + p.extra.length, `${at}: ${s}`);
      assert.ok(m.fixIsRight(p, p.right) && !m.fixIsRight(p, p.wrong), `${at}: ${s}`);
    }
    for (const s of l.mark?.s || []) {
      const p = m.parseMark(s, l.mark.m);
      assert.ok(p.need >= 1, `${at}: ${s}`);
      const placed = Object.fromEntries(p.words.map((w, i) => [i, w.mark]));
      assert.ok(m.markIsRight(p, placed) && !m.markIsRight(p, {}), `${at}: ${s}`);
      if (p.cue[0]) pair(p.cue, `${at}: ${s}`);
    }
  }
});

test("picture scenes: one right picture, every picture described in both languages", () => {
  for (const { lesson: l, at } of all) {
    assert.equal(l.scene.length, 2, at);
    for (const s of l.scene) {
      const p = m.parseScene(s);
      pair(p.why, `${at}: ${s}`);
      assert.ok(p.pics.length >= 2 && p.pics.length <= 3, `${at}: ${s}`);
      assert.equal(
        new Set(p.pics.map((x) => x.code)).size,
        p.pics.length,
        `${at}: two pictures look the same`,
      );
      for (const pic of p.pics) {
        pair(pic.alt, `${at}: ${s}`);
        assert.match(pic.bg, /^[orswnp]$/, at);
        assert.ok(
          pic.rows.every((r) => r.length),
          `${at}: empty picture row in ${s}`,
        );
      }
      assert.equal(new Set(p.pics.map((x) => x.alt[0])).size, p.pics.length, `${at}: ${s}`);
    }
  }
});

test("sentence makers: at least three right sentences, at least one wrong turn, every part usable", () => {
  for (const { lesson: l, at } of all) {
    const p = m.parseMake(l.make);
    assert.ok(p.ok.length >= m.MAKE_GOAL || p.ok.length === p.goal, at);
    assert.equal(p.goal, m.MAKE_GOAL, `${at}: only ${p.ok.length} right sentences`);
    assert.ok(p.ok.length < p.all.length, `${at}: nothing can go wrong`);
    assert.ok(
      p.slots.length <= 3 &&
        p.slots.every((s) => s.length >= 2 && s.length <= 4 && new Set(s).size === s.length),
      at,
    );
    for (const r of p.rules) {
      assert.equal(r.length, p.slots.length, `${at}: rule ${r}`);
      [...r].forEach((c, k) => assert.ok(c === "*" || p.slots[k][Number(c)], `${at}: rule ${r}`));
    }
    const right = p.ok.map((o) => m.makeSentence(p, o));
    assert.equal(new Set(right).size, right.length, `${at}: two right answers read the same`);
    assert.ok(m.makePicture(p, p.ok[0]).length, `${at}: no picture`);
  }
});

test("color the words: two or more jobs to tell apart, each with its own color", async () => {
  const { paintColors } = await import("../access-practice-lab/src/grammar/visual.js");
  for (const { lesson: l, at } of all) {
    assert.equal(l.paint.length, 2, at);
    for (const s of l.paint) {
      const p = m.parsePaint(s);
      assert.ok(p.roles.length >= 2 && p.roles.length <= 5, `${at}: ${s}`);
      assert.ok(
        p.roles.every((r) => m.ROLES[r] && !"xq".includes(r)),
        `${at}: ${s}`,
      );
      assert.equal(
        new Set(Object.values(paintColors(p.roles))).size,
        p.roles.length,
        `${at}: ${s}`,
      );
    }
  }
});

// Lessons also show phrases ("two cats") and sentences that end in a closing quote, which this detector reads as
// unfinished.
const SHORT_FORM = new Set(["capital-punct"]);
// Correct sentences that a detector misreads (a verb first in a question, a compound subject, the subjunctive).
// Each was read by hand; the list is exact, so a new flagged sentence still fails.
const MISREAD = new Set([
  "Are you sad?",
  "Yesterday I studied, but today I am resting.",
  "She and her cousin run the stand.",
  "The news report said rain is coming.",
  "I wish it were Friday.",
  "I wish it were summer.",
  "The news report said the road is closed.",
  "If she were taller, she would reach it.",
]);
test("sentences taught as correct pass the error detectors", () => {
  const bad = [];
  for (const { lesson: l, at } of all) {
    const right = [
      ...l.show,
      ...l.scene.map((x) => m.parseScene(x).sentence),
      ...m.parseMake(l.make).ok.map((o) => m.makeSentence(m.parseMake(l.make), o)),
      ...l.paint,
      ...l.build.flatMap((s) => m.parseBuild(s).answers),
      ...l.tap.slice(1),
      ...l.pick.map((s) => m.pickSentence(m.parsePick(s))),
      ...(l.fix || []).map((s) => {
        const f = m.parseFix(s);
        return `${f.before}${f.right}${f.after}`;
      }),
      ...l.oops.map((o) => o.split("|")[1]),
      l.write.m,
    ].map(m.plain);
    for (const s of right.filter((x) => !MISREAD.has(x)))
      for (const h of detect(s).filter((x) => x.confidence === "high" && !SHORT_FORM.has(x.id)))
        bad.push(`${at}: ${h.id}: ${s}`);
  }
  assert.deepEqual(bad, []);
});

test("shuffles are stable for a redraw and never leave a sentence already built", () => {
  const words = ["I", "like", "cats."];
  for (let i = 0; i < 50; i += 1) {
    assert.deepEqual(m.scrambled(words, i), m.scrambled(words, i));
    assert.notDeepEqual(m.scrambled(words, i), words);
  }
});

test("a mixed review has ten items from different lessons and leads with the ones that were missed", () => {
  for (const g of grades) {
    const miss = g.lessons[5].id;
    const set = m.reviewSet(g.lessons, "seed", (l) => (l.id === miss ? 3 : 0));
    assert.equal(set.length, m.REVIEW_SIZE, g.key);
    assert.equal(new Set(set.map((a) => a.id)).size, m.REVIEW_SIZE, g.key);
    assert.equal(set[0].lesson.id, miss, g.key);
    assert.equal(new Set(set.map((a) => a.lesson.id)).size, 8, g.key);
  }
});

test("a typed correction forgives curly quotes and end marks, and minds capitals only when they are the point", () => {
  const cap = m.parseFix("I see ~tina|Tina~. ## a ## b");
  assert.ok(m.fixIsRight(cap, " Tina. ") && !m.fixIsRight(cap, "tina"));
  const apos = m.parseFix("I ~cant|can't~ go. ## a ## b");
  assert.ok(m.fixIsRight(apos, "Can’t") && !m.fixIsRight(apos, "cant"));
});

test("writing checks look at form only", () => {
  assert.deepEqual(m.writingChecks("i like cats"), {
    words: 3,
    capital: false,
    end: false,
    loneI: true,
  });
  assert.deepEqual(m.writingChecks("“Do I know?” she asked."), {
    words: 5,
    capital: true,
    end: true,
    loneI: false,
  });
});

test("grade addresses and the default grade for each band", () => {
  assert.equal(m.gradeOfSlug("grade-4").key, "g4");
  assert.equal(m.gradeOfSlug("4"), null);
  assert.equal(m.gradeForBand("6-8").id, "6");
  assert.equal(m.gradeForBand("6-8", "8").id, "8");
  assert.equal(m.gradeForBand("K", "8").id, "k");
});
