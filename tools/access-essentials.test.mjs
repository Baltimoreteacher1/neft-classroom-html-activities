// English Essentials (access-practice-lab/ESSENTIALS.md): the content contract and the engine rules.
//   - every item has the fields its kind needs, an answer that exists, and pictures that are on disk
//   - choices are distinct, so a ruled-out choice can never be the answer shown twice
//   - word and sentence tiles rebuild the target exactly, and never start already solved
//   - progress: stars, restart, a corrupt record and the writing checklist
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const LAB = join(REPO_ROOT, "access-practice-lab");
const { GUIDES, LESSONS, TOPICS } = await import(join(LAB, "src/content/essentials.js"));
const E = await import(join(LAB, "src/essentials/engine.js"));

const KINDS = new Set([
  "hear",
  "pic",
  "pairs",
  "frame",
  "label",
  "chunks",
  "build",
  "card",
  "dialog",
  "dictate",
  "speak",
  "write",
]);
const CHOICE_KINDS = new Set(["hear", "pic", "frame", "card", "dialog"]);
const CORE = ["Listening", "Reading", "Speaking", "Writing"];

function picExists(pic) {
  if (!pic) return true;
  if (pic.startsWith("vv:"))
    return existsSync(join(LAB, "pictures/visual-vocab", `${pic.slice(3)}.svg`));
  if (pic.startsWith("img:")) return existsSync(join(LAB, "pictures", pic.slice(4)));
  return true;
}

test("six topics of three lessons, with unique ids and bilingual names", () => {
  assert.equal(TOPICS.length, 6);
  const ids = new Set();
  for (const t of TOPICS) {
    assert.equal(t.lessons.length, 3, t.id);
    assert.ok(t.en && t.es && t.es !== t.en, `${t.id} needs English and Spanish names`);
    for (const l of t.lessons) {
      assert.ok(!ids.has(l.id), `duplicate lesson id ${l.id}`);
      ids.add(l.id);
      assert.ok(l.en && l.es && l.es !== l.en, `${l.id} needs English and Spanish names`);
      assert.ok(l.skills.length && l.skills.every((s) => CORE.includes(s)), `${l.id} skills`);
      assert.ok(
        l.items.length >= 4 && l.items.length <= 8,
        `${l.id} has ${l.items.length} items (one sitting: 4 to 8)`,
      );
    }
  }
});

test("every skill is practiced, and every lesson mixes at least two kinds", () => {
  for (const s of CORE)
    assert.ok(
      LESSONS.some((l) => l.skills.includes(s)),
      `no lesson practices ${s}`,
    );
  for (const l of LESSONS)
    assert.ok(new Set(l.items.map((i) => i.kind)).size >= 2, `${l.id} uses one kind only`);
});

test("every item is complete for its kind", () => {
  for (const l of LESSONS)
    l.items.forEach((it, n) => {
      const at = `${l.id}[${n}] ${it.kind}`;
      assert.ok(KINDS.has(it.kind), `${at}: unknown kind`);
      for (const p of [it.pic, it.scene, ...(it.choices || []).map((c) => c?.pic)])
        assert.ok(picExists(p), `${at}: missing picture ${p}`);
      if (CHOICE_KINDS.has(it.kind)) {
        assert.ok(it.choices.length >= 3, `${at}: needs 3 choices`);
        assert.ok(
          Number.isInteger(it.answer) && it.answer >= 0 && it.answer < it.choices.length,
          `${at}: answer out of range`,
        );
        const texts = it.choices.map((c) => (typeof c === "string" ? c : c.word || c.t));
        assert.equal(new Set(texts).size, texts.length, `${at}: duplicate choices`);
      }
      if (it.kind === "hear" || it.kind === "dictate") assert.ok(it.say, `${at}: nothing to say`);
      if (it.kind === "hear" && it.show === "pic")
        assert.ok(
          it.choices.every((c) => c.pic),
          `${at}: picture choices need pictures`,
        );
      if (it.kind === "frame")
        assert.ok(it.before && typeof it.after === "string", `${at}: frame needs before/after`);
      if (it.kind === "dialog") {
        assert.ok(GUIDES[it.who], `${at}: unknown guide`);
        assert.equal(it.line.split("___").length, 2, `${at}: line needs exactly one blank`);
      }
      if (it.kind === "card")
        assert.ok(it.card.length >= 2 && it.q, `${at}: card needs rows and a question`);
      if (it.kind === "pairs") {
        assert.ok(it.pairs.length >= 3, `${at}: needs 3 pairs`);
        assert.equal(
          new Set(it.pairs.map((p) => p[0])).size,
          it.pairs.length,
          `${at}: duplicate left cards`,
        );
        assert.equal(
          new Set(it.pairs.map((p) => p[1])).size,
          it.pairs.length,
          `${at}: duplicate right cards`,
        );
      }
      if (it.kind === "label") {
        assert.ok(it.alt, `${at}: scene needs alt text`);
        for (const s of it.spots)
          assert.ok(
            s.x > 3 && s.x < 97 && s.y > 3 && s.y < 97 && s.word,
            `${at}: spot off the picture`,
          );
        assert.equal(
          new Set(it.spots.map((s) => s.word)).size,
          it.spots.length,
          `${at}: duplicate words`,
        );
      }
      if (it.kind === "chunks")
        assert.equal(it.tiles.join(""), it.word, `${at}: tiles must spell ${it.word}`);
      if (it.kind === "build")
        assert.ok(E.sentenceTiles(it.sentence).length >= 3, `${at}: sentence too short to build`);
      if (it.kind === "speak")
        assert.ok(it.prompt && it.model, `${at}: speak needs a prompt and a model`);
      if (it.kind === "write")
        assert.ok(
          it.prompt && it.min >= 2 && Array.isArray(it.words),
          `${at}: write needs prompt, min, words`,
        );
    });
});

test("tiles rebuild the target and never start solved", () => {
  for (const l of LESSONS)
    l.items.forEach((it, n) => {
      if (it.kind !== "chunks" && it.kind !== "build") return;
      const tiles = it.kind === "build" ? E.sentenceTiles(it.sentence) : it.tiles;
      const order = E.tileOrder(tiles, `${l.id}.${n}`);
      assert.equal(order.length, tiles.length);
      assert.notEqual(
        order.map((x) => x.t).join(" "),
        tiles.join(" "),
        `${l.id}[${n}] starts solved`,
      );
      assert.ok(E.isRight(it, tiles), `${l.id}[${n}] the answer order is not accepted`);
      assert.ok(!E.isRight(it, [...tiles].reverse()), `${l.id}[${n}] a reversed order is accepted`);
      assert.deepEqual(
        E.tileOrder(tiles, `${l.id}.${n}`),
        order,
        "order must be stable across renders",
      );
    });
});

test("answer checks", () => {
  const dictate = { kind: "dictate", answer: "I like soup." };
  assert.ok(E.isRight(dictate, "i like soup"));
  assert.ok(E.isRight(dictate, "  I  like soup!  "));
  assert.ok(!E.isRight(dictate, "I like soap."));
  assert.ok(E.isRight({ kind: "hear", answer: 1 }, "1"));
  assert.ok(!E.isRight({ kind: "hear", answer: 1 }, 0));
});

test("stars and progress", () => {
  assert.equal(E.starsFor(0), 3);
  assert.equal(E.starsFor(2), 2);
  assert.equal(E.starsFor(3), 1);
  const lesson = LESSONS[0];
  let rec = E.readRecord(null);
  lesson.items.forEach((_, i) => {
    rec = E.finishItem(rec, lesson.id, i, i === 1 ? 1 : 0);
  });
  const st = E.lessonState(rec, lesson.id);
  assert.ok(st.done);
  assert.equal(st.stars, 2);
  assert.deepEqual(st.missed, [1]);
  rec = E.restartLesson(rec, lesson.id);
  const again = E.lessonState(rec, lesson.id);
  assert.ok(again.done, "a finished lesson stays finished when replayed");
  assert.equal(again.at, 0);
  assert.equal(again.best, 2, "best stars are kept");
  assert.equal(E.nextLesson(rec)?.id, LESSONS[1].id);
});

test("a corrupt or foreign record never throws", () => {
  assert.deepEqual(E.readRecord("{not json").lessons, {});
  assert.deepEqual(E.readRecord(JSON.stringify({ lessons: { nope: { at: 3 } } })).lessons, {});
  const r = E.readRecord(
    JSON.stringify({ lessons: { [LESSONS[0].id]: { at: 999, stars: 9, missed: [0, 99, "x"] } } }),
  );
  const st = r.lessons[LESSONS[0].id];
  assert.equal(st.at, LESSONS[0].items.length);
  assert.equal(st.stars, 3);
  assert.deepEqual(st.missed, [0]);
});

test("the writing checklist", () => {
  const c = E.writingChecks("My name is Lina. I am from Honduras. I speak Spanish.", {
    min: 3,
    words: ["name", "from", "speak"],
  });
  assert.equal(c.count, 3);
  assert.ok(c.enough && c.capitals && c.endMarks && c.iCapital);
  assert.deepEqual(c.missing, []);
  const weak = E.writingChecks("my name is lina. i am 11", { min: 3, words: ["from"] });
  assert.equal(weak.count, 2);
  assert.ok(!weak.enough && !weak.capitals && !weak.endMarks && !weak.iCapital);
  assert.deepEqual(weak.missing, ["from"]);
});
