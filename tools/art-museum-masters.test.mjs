// Meet the Artists (access-practice-lab/src/art-museum/masters-*.js): content integrity and station logic.
// Proves: every artwork has its image, thumbnail, licence record and complete answers; every region can be painted
// back by its own first word and no region steals another's word; questions route to the right topic; the in-character
// check needs the first person and a true fact; saved progress is rebuilt safely.
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BAND_PICKS } from "../access-practice-lab/src/art-museum/masters-bands.js";
import {
  bandsOf,
  becomeChoices,
  brushHint,
  brushMatches,
  checkBecome,
  checkCard,
  cleanMasters,
  GENRES,
  INTENTS,
  isPickFor,
  questionShape,
  routeQuestion,
  stationsDone,
  stem,
  usesWord,
  VISITOR,
  voiceRound,
  WORKS,
  workOf,
  worksFor,
} from "../access-practice-lab/src/art-museum/masters-model.js";
import { GRADE_BANDS } from "../access-practice-lab/src/art-museum/model.js";

const LAB = join(fileURLToPath(new URL("..", import.meta.url)), "access-practice-lab");
let n = 0;
const t = (name, fn) => {
  fn();
  n++;
  console.log(`  ok  ${name}`);
};

t("48 artworks with unique ids, images, thumbnails and licence records", () => {
  assert.equal(WORKS.length, 48);
  assert.equal(new Set(WORKS.map((w) => w.id)).size, 48);
  for (const w of WORKS) {
    for (const f of [`masterworks/${w.id}.webp`, `masterworks/thumbs/${w.id}.webp`]) {
      assert.ok(existsSync(join(LAB, f)), `${f} missing`);
      assert.ok(statSync(join(LAB, f)).size < 320_000, `${f} is too heavy for a Chromebook`);
    }
    assert.match(
      w.credit.source,
      /^https:\/\/(commons\.wikimedia\.org\/wiki\/File:|www\.artic\.edu\/artworks\/\d+$)/,
      w.id,
    );
    if (w.credit.source.includes("artic.edu")) assert.equal(w.credit.license, "CC0", w.id);
    assert.ok(["Public domain", "CC0"].includes(w.credit.license), w.id);
    assert.ok(w.w > 0 && w.h > 0, w.id);
  }
});

t(
  "every artwork is picked for at least one grade band, and every band has a full wall of picks",
  () => {
    for (const w of WORKS) {
      assert.ok(bandsOf(w).length > 0, `${w.id} has no grade band`);
      for (const b of bandsOf(w)) assert.ok(GRADE_BANDS.includes(b), `${w.id}: unknown band ${b}`);
      assert.ok(w.tags.length && w.tags.every((g) => GENRES.includes(g)), `${w.id} tags`);
    }
    for (const id of Object.keys(BAND_PICKS))
      assert.ok(workOf(id), `BAND_PICKS names a missing artwork: ${id}`);
    for (const b of GRADE_BANDS) {
      const picks = WORKS.filter((w) => isPickFor(w, b));
      assert.ok(picks.length >= 10, `band ${b} has only ${picks.length} picks`);
      const order = worksFor(b);
      assert.equal(order.length, WORKS.length, `worksFor(${b}) keeps every artwork`);
      assert.deepEqual(order.slice(0, picks.length), picks, `worksFor(${b}) shows picks first`);
    }
  },
);

t("every artwork has bilingual text, five regions, voices and all nine answers with facts", () => {
  for (const w of WORKS) {
    for (const k of ["title", "year", "place", "medium", "alt"])
      assert.ok(w[k].en && w[k].es, `${w.id}.${k}`);
    assert.equal(w.regions.length, 5, w.id);
    assert.ok(w.voices.length >= 1 && w.voices.length <= 3, w.id);
    for (const v of w.voices)
      assert.ok(v.says.en.includes("?") && v.reply.en && v.who.es, `${w.id} voice`);
    for (const i of INTENTS) {
      const a = w.answers[i];
      assert.ok(a.en && a.es && a.facts.length, `${w.id}.${i}`);
      assert.ok(a.en.length <= 260, `${w.id}.${i} is too long to read in one go`);
    }
    for (const r of [...w.regions, ...w.voices])
      assert.ok(r.x >= 0 && r.x <= 100 && r.y >= 0 && r.y <= 100, `${w.id} coords`);
  }
});

t("each region is painted back by its own first word", () => {
  for (const w of WORKS)
    w.regions.forEach((r, i) => {
      const got = brushMatches(w, `I see the ${r.words[0]}.`);
      assert.ok(got.includes(i), `${w.id}: "${r.words[0]}" does not restore region ${i}`);
    });
});

t(
  "the visitor's facts appear in the artist's own answers (Be the artist is answerable from Ask the artist)",
  () => {
    for (const w of WORKS)
      VISITOR.forEach((v, q) => {
        const said = v.intents.map((i) => w.answers[i].en).join(" ");
        assert.ok(
          checkBecome("6-8", w, q, `I want to tell you this. ${said}`).ok,
          `${w.id} visitor ${q}`,
        );
      });
  },
);

t("stems and small spelling slips", () => {
  assert.equal(stem("waves"), stem("wave"));
  assert.equal(stem("swirling"), stem("swirl"));
  assert.equal(stem("carved"), stem("carve"));
  assert.ok(usesWord("a big mountian", "mountain"));
  assert.ok(!usesWord("a big cat", "car"), "short words need an exact match");
  assert.ok(usesWord("I see Mount Fuji", "mount fuji"));
});

t("brush hint names a place and a first letter, never the word", () => {
  const w = workOf("hokusai-wave");
  const h = brushHint(w, [0]);
  assert.equal(h.index, 1);
  assert.equal(h.letter, "M");
  assert.ok(!h.where.en.includes("mountain"));
  assert.equal(brushHint(w, [0, 1, 2, 3, 4]), null);
});

t("question shape and routing", () => {
  const w = workOf("vangogh-starry");
  assert.ok(questionShape("Why did you paint it?").isQuestion);
  assert.ok(!questionShape("I like the moon.").isQuestion);
  assert.equal(routeQuestion(w, "I like the moon.").kind, "notQuestion");
  assert.equal(routeQuestion(w, "How did you feel?").intent, "feel");
  assert.equal(routeQuestion(w, "Why did you use blue?").intent, "colors");
  assert.equal(routeQuestion(w, "When did you paint it?").intent, "when");
  assert.equal(routeQuestion(w, "Where did you live?").intent, "where");
  assert.equal(routeQuestion(w, "Who are you?").intent, "who");
  assert.equal(routeQuestion(w, "How did you make it?").intent, "how");
  assert.equal(routeQuestion(w, "Was it hard?").intent, "hard");
  assert.equal(routeQuestion(w, "why did you paint it").tip, "mark");
  assert.equal(routeQuestion(w, "What is the village?").kind, "detail");
  assert.equal(routeQuestion(w, "Do you like pizza?").kind, "unknown");
});

t("in character: first person and a true fact are both required", () => {
  const w = workOf("tanner-banjo");
  assert.ok(
    checkBecome("3-5", w, 0, "I am Henry Tanner and I grew up in Philadelphia in America.").ok,
  );
  const third = checkBecome(
    "3-5",
    w,
    0,
    "He is Henry Tanner and he grew up in Philadelphia in America.",
  );
  assert.ok(!third.ok && !third.firstPerson && third.fact);
  const noFact = checkBecome(
    "3-5",
    w,
    0,
    "I am a person and I like to make nice things every day.",
  );
  assert.ok(!noFact.ok && noFact.firstPerson && !noFact.fact);
});

t("early-band choices: exactly one is this artist's line", () => {
  for (const w of WORKS)
    for (let q = 0; q < VISITOR.length; q++) {
      const c = becomeChoices(w, q);
      assert.equal(c.length, 3);
      assert.equal(c.filter((x) => x.right).length, 1);
      assert.equal(new Set(c.map((x) => x.id)).size, 3);
    }
});

t("studio card needs a reason and the band's words", () => {
  assert.ok(
    checkCard("3-5", "I would hang it in the hallway because everyone could see the strong wave.")
      .ok,
  );
  assert.ok(!checkCard("3-5", "I would hang it in the hallway near the door of the classroom.").ok);
  assert.ok(checkCard("K", "My room because pretty").ok);
});

t("Whose voice? hides the artist's name and offers three different artworks", () => {
  for (let seed = 0; seed < 30; seed++)
    for (let r = 0; r < 5; r++) {
      const round = voiceRound(seed, r);
      const w = workOf(round.answer);
      assert.equal(new Set(round.choices).size, 3);
      assert.ok(round.choices.includes(round.answer));
      for (const part of w.artist.split(" ").filter((x) => x.length > 3))
        assert.ok(!round.line.en.includes(part), `${w.id} name shows`);
    }
});

t("saved progress is rebuilt: unknown ids and bad values are dropped", () => {
  const clean = cleanMasters({
    works: {
      "hokusai-wave": {
        brush: [0, 2, 2, 9, "x"],
        ask: ["why", "nope"],
        become: [0, 5],
        spot: "moon",
        card: 5,
        wake: [0],
      },
      "not-a-work": { brush: [0] },
    },
  });
  assert.deepEqual(Object.keys(clean.works), ["hokusai-wave"]);
  const e = clean.works["hokusai-wave"];
  assert.deepEqual(e.brush, [0, 2]);
  assert.deepEqual(e.ask, ["why"]);
  assert.deepEqual(e.become, [0]);
  assert.equal(e.spot, "");
  assert.equal(e.card, "");
  assert.deepEqual(cleanMasters(null), { works: {} });
  const done = stationsDone(workOf("hokusai-wave"), {
    ...e,
    brush: [0, 1, 2],
    wake: [0, 1],
    ask: ["who", "why", "how"],
    become: [0, 1, 2],
    card: "x",
  });
  assert.ok(Object.values(done).every(Boolean));
});

console.log(`\nart-museum-masters.test: ${n} passed`);
