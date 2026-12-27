// Tonight's Game: deal every eligible lesson, first play and replays, and check that each screen has real content in
// both languages, exactly one right answer, and different rounds from the lesson before it.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { dealGame, hideWord, KINDS, roundKinds } from "../assets/family-studio/game-deck.mjs";
import { addTile, TILES } from "../assets/family-studio/game-end.mjs";
import { ROUNDS } from "../assets/family-studio/game-rounds.mjs";
import {
  lessonProgress,
  rememberLesson,
  unfinishedLesson,
} from "../curriculum/family-connections/shared/tonight-plan.js";
import { playsGame, withGameStart } from "../curriculum/family-connections/shared/try-first.js";
import { lessonPath, listLessonDirs } from "./lib/curriculum-source.mjs";

const ROOT = new URL("../", import.meta.url);
const pages = listLessonDirs().filter(
  (id) => existsSync(lessonPath(id, "homework.html")) && playsGame(id),
);
const json = (path) => JSON.parse(readFileSync(new URL(path.replace(/^\//, ""), ROOT), "utf8"));

function wordsOf(id) {
  const html = readFileSync(lessonPath(id, "homework.html"), "utf8");
  const cfg = html.match(/id="hw_v4_cfg"[^>]*>([\s\S]*?)<\/script>/);
  assert.ok(cfg, `${id}: no page config`);
  const url = JSON.parse(cfg[1]).vocab;
  assert.ok(url, `${id}: no word list`);
  return json(url);
}
const games = pages.map((id) => ({
  id,
  notes: json(`data/family-homework-notes/${id}.json`),
  words: wordsOf(id),
}));

const both = (pair, where) => {
  for (const lang of ["en", "es"]) {
    assert.equal(typeof pair?.[lang], "string", `${where}: no ${lang}`);
    assert.ok(pair[lang].trim(), `${where}: empty ${lang}`);
    assert.doesNotMatch(pair[lang], /undefined|\bnull\b|NaN|\[object/, where);
  }
};
function question(item, where) {
  assert.ok(item, `${where}: no question`);
  both(item.q, `${where} question`);
  both(item.why, `${where} why`);
  assert.ok(item.choices.length >= 2, `${where}: ${item.choices.length} choices`);
  item.choices.forEach((c, i) => both(c, `${where} choice ${i}`));
  assert.ok(item.choices[item.correct], `${where}: no right answer`);
  for (const lang of ["en", "es"])
    assert.equal(
      new Set(item.choices.map((c) => c[lang].trim())).size,
      item.choices.length,
      `${where}: two choices read the same in ${lang}`,
    );
}

const CHECK = {
  truth(r, where) {
    assert.ok(r.claims.length >= 3, `${where}: ${r.claims.length} cards`);
    assert.ok(
      r.claims.some((c) => c.isTrue),
      `${where}: nothing true`,
    );
    assert.ok(
      r.claims.some((c) => !c.isTrue),
      `${where}: no trick`,
    );
    for (const c of r.claims) {
      question(c, where);
      assert.equal(c.isTrue, c.pick === c.correct, where);
    }
  },
  face(r, where) {
    assert.equal(r.items.length, 2, where);
    for (const item of r.items) {
      question(item, where);
      for (const [i] of item.choices.entries())
        if (i !== item.correct) both(item.feedback[i], `${where} reason ${i}`);
    }
  },
  pop(r, where) {
    CHECK.face(r, where);
  },
  mind(r, where) {
    assert.equal(r.claims.length, 2, where);
    for (const c of r.claims) {
      question(c, where); // the whole question is on the card: an answer alone cannot be argued with
      assert.notEqual(c.pick, c.correct, `${where}: the grown-up must be wrong`);
      both(c.feedback[c.pick], `${where} reason`);
    }
  },
  word(r, where) {
    assert.equal(r.targets.length, 2, where);
    assert.ok(r.cards.length >= 3, `${where}: ${r.cards.length} words`);
    for (const c of r.cards) {
      both(c.term, where);
      both(c.clue, where);
      both(c.example, where);
      if (c.img)
        assert.ok(existsSync(new URL(c.img.replace(/^\//, ""), ROOT)), `${where}: ${c.img}`);
    }
    for (const lang of ["en", "es"])
      assert.equal(
        new Set(r.cards.map((c) => c.term[lang])).size,
        r.cards.length,
        `${where}: a word twice in ${lang}`,
      );
  },
  step(r, where) {
    both(r.scenario, where);
    assert.equal(r.steps.filter((s) => s.isGlitch).length, 1, `${where}: needs one broken step`);
    for (const s of r.steps) both(s, where);
    both(r.fix, where);
  },
};

test("every eligible lesson deals a full game in both languages, first time and on replays", () => {
  assert.ok(games.length >= 140, `${games.length} lessons`);
  for (const { id, notes, words } of games)
    for (let plays = 0; plays < 10; plays++) {
      const deal = dealGame(notes, words, id, plays);
      assert.equal(deal.rounds.length, 2, id);
      assert.notEqual(deal.rounds[0].kind, deal.rounds[1].kind, id);
      for (const r of deal.rounds) CHECK[r.kind](r, `${id} play ${plays} ${r.kind}`);
      question(deal.final, `${id} play ${plays} final`);
      for (const part of [deal.hook, deal.hook.guess, deal.hook.reveal, deal.challenge])
        both(part, `${id} story`);
      const asked = deal.rounds
        .flatMap((r) => r.items || r.claims?.filter((c) => c.q) || [])
        .map((x) => x.q.en);
      assert.equal(
        new Set([...asked, deal.final.q.en]).size,
        asked.length + 1,
        `${id} play ${plays}: a question comes up twice`,
      );
    }
});

test("the same lesson reloads to the same game, and a replay is a new one", () => {
  for (const { id, notes, words } of games) {
    assert.deepEqual(dealGame(notes, words, id, 0), dealGame(notes, words, id, 0), id);
    assert.notDeepEqual(
      dealGame(notes, words, id, 0).rounds.map((r) => r.kind),
      dealGame(notes, words, id, 1).rounds.map((r) => r.kind),
      id,
    );
  }
});

test("neighbouring sessions never play the same pair", () => {
  const order = (id) => {
    if (/-practice/.test(id))
      return order(id.match(/^\d+-\d+-(\d+-\d+)/)[1]) + (id.includes("part2") ? 6 : 5); // after both its lessons
    const [, unit, lesson, part = "1"] = id.match(/^(\d+)-(\d+|review)(?:-part(\d))?/);
    return Number(unit) * 1000 + (lesson === "review" ? 99 : Number(lesson)) * 10 + Number(part);
  };
  const kinds = games
    .map(({ id, notes, words }) => ({
      id,
      pair: dealGame(notes, words, id, 0)
        .rounds.map((r) => r.kind)
        .sort()
        .join("+"),
    }))
    .sort((a, b) => order(a.id) - order(b.id));
  for (let i = 1; i < kinds.length; i++)
    assert.notEqual(kinds[i].pair, kinds[i - 1].pair, `${kinds[i - 1].id} then ${kinds[i].id}`);
  const played = new Set(kinds.flatMap((k) => k.pair.split("+")));
  assert.deepEqual([...played].sort(), [...KINDS].sort());
  assert.deepEqual(roundKinds("4-2"), roundKinds("4-2"));
});

test("every round has a name, rules and a way to play", () => {
  assert.deepEqual(Object.keys(ROUNDS).sort(), [...KINDS].sort());
  for (const [kind, r] of Object.entries(ROUNDS)) {
    for (const words of [r.name, r.how, r.soloHow || r.how])
      assert.ok(words.length === 2 && words.every((w) => w.trim()), kind);
    assert.equal(typeof r.play, "function", kind);
  }
});

/** Plain word roots, worked out apart from hideWord so the two cannot share a mistake. */
const roots = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3)
    .map((w) => w.replace(/ces$/, "z").replace(/ies$/, "y").replace(/nes$/, "n").replace(/s$/, ""));

test("a clue never says its own word", () => {
  assert.equal(hideWord("Razones que comparan", "Razón equivalente"), "_____ que comparan");
  assert.equal(
    hideWord("Qué tan largo, ancho y alto", "Largo, ancho, altura"),
    "Qué tan _____, _____ y alto",
  );
  assert.equal(hideWord("Two quantities", "Quantity"), "Two _____");
  assert.equal(
    hideWord("A percent is a part. Percents, not percentage.", "Percent"),
    "A _____ is a part. _____, not percentage.",
  );
  assert.equal(
    hideWord("A table that lists equal ratios", "Ratio table"),
    "A _____ that lists equal _____",
  );
  for (const { id, notes, words } of games)
    for (let plays = 0; plays < 10; plays++)
      for (const r of dealGame(notes, words, id, plays).rounds.filter((x) => x.kind === "word"))
        for (const c of r.cards)
          for (const lang of ["en", "es"]) {
            const clue = new Set(roots(c.clue[lang]));
            const told = roots(c.term[lang]).filter((w) => clue.has(w));
            assert.deepEqual(told, [], `${id} ${lang}: "${c.term[lang]}" in "${c.clue[lang]}"`);
          }
});

const memory = (seed = {}) => {
  const data = new Map(Object.entries(seed));
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
};

test("a finished game means tonight is done; a started one is offered again", () => {
  const done = memory({ "fs_game_4-2": '{"at":5,"done":true}' });
  assert.deepEqual(lessonProgress("4-2", done), { solved: 0, playing: false, done: true });
  const mid = memory({ "fs_game_4-2": '{"at":2}' });
  assert.deepEqual(lessonProgress("4-2", mid), { solved: 0, playing: true, done: false });
  rememberLesson("4-2", mid, 1000);
  assert.deepEqual(unfinishedLesson(mid, 2000), { id: "4-2", solved: 0, playing: true });
  rememberLesson("4-2", done, 1000);
  assert.equal(unfinishedLesson(done, 2000), null);
});

test("a game counts as started only at a place the game itself would open", () => {
  for (const at of ['"3"', "99", "-1", "1.5", "0", "null"])
    assert.equal(
      lessonProgress("4-2", memory({ "fs_game_4-2": `{"at":${at}}` })).playing,
      false,
      at,
    );
});

test("a damaged game record never hides real progress", () => {
  const s = memory({
    "fs_game_4-2": "{bad",
    "hw_exp_4-2_goal_met": "1",
    "hw_exp_4-2_solved": '{"a":1,"b":1}',
  });
  assert.deepEqual(lessonProgress("4-2", s), { solved: 2, playing: false, done: true });
  assert.deepEqual(addTile(memory({ fs_game_tiles_v1: "5" }), "4", "4-1"), {
    open: 1,
    fresh: true,
  });
});

test("Units 1 and 10 keep their own front door", () => {
  for (const id of ["1-1", "10-2"]) assert.equal(playsGame(id), false, id);
  assert.equal(withGameStart("/a/?lang=es"), "/a/?lang=es&play=1");
});

test("picture pieces open one per new game and stop at a full picture", () => {
  const s = memory();
  for (let i = 1; i <= TILES; i++)
    assert.deepEqual(addTile(s, "4", `4-${i}`), { open: i, fresh: true });
  assert.deepEqual(
    addTile(s, "4", "4-1"),
    { open: TILES, fresh: false },
    "a replay opens nothing new",
  );
  assert.deepEqual(addTile(s, "4", "4-99"), { open: TILES, fresh: false });
  assert.deepEqual(
    addTile(s, "5", "5-1"),
    { open: 1, fresh: true },
    "each unit has its own picture",
  );
});
