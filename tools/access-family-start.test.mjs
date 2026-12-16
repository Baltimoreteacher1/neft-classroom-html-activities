// Family Hub (/family-start): choose the grade, then the conference kit or one of the four skills, then a short list.
// Every link is a family page. The Family Tour is ONE link among them, never the only door. The FAQ is bilingual.
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { domainFrom, STEPS, stepsFor, taskKind } from "../access-practice-lab/src/family/domain.js";
import * as decks from "../access-practice-lab/src/family/play/decks.js";
import { DRAW_WORDS, letterHint } from "../access-practice-lab/src/family/play/draw-words.js";
import { GAMES, mountPlay, playHTML } from "../access-practice-lab/src/family/play/table.js";
import { getFamily } from "../access-practice-lab/src/family/state.js";
import { GRADE_PICKS } from "../access-practice-lab/src/grade-bands.js";
import { FAMILY_FAQ } from "../access-practice-lab/src/intro/family-help.js";
import {
  FAMILY_MESSAGES,
  fillMessage,
  NAME_SLOT,
} from "../access-practice-lab/src/intro/family-messages.js";
import {
  FAMILY_DOMAINS,
  familyChoices,
  familyPick,
  pickForBand,
  welcomeBackCue,
} from "../access-practice-lab/src/intro/family-start.js";

const { makeI18n } = await import("../access-practice-lab/src/i18n.js");
const { rawText } = await import("../access-practice-lab/src/util.js");
const DOMAINS = ["Listening", "Reading", "Speaking", "Writing"];
const bilingual = (pair) => Array.isArray(pair) && pair[0] && pair[1] && pair[0] !== pair[1];
// Pages a family may be sent to from the Family Hub: family pages, family guides, and the few shared rooms built
// for reading or talking together. Student catalogs (explore/*, skill rooms, passport) and teacher tools are not.
const FAMILY_SAFE =
  /^(\/access-guide\/families\/|\/access-practice-lab\/(family|family-tour|practice-together|talk-table|reading-room|early|museum)\b|#fs)/;

// Joel, 2026-12-11: "they choose a child's grade (stays on page) and then they choose either family conference or one
// of the domains to practice".
test("after the grade: the conference kit, or one of the four skills, each opening that skill's family page", () => {
  for (const { id } of GRADE_PICKS) {
    for (const tourHost of [true, false]) {
      const { conference, domains, more } = familyChoices(id, { tourHost });
      assert.match(conference.href, /\/access-guide\/families\/conference-guide\//);
      assert.deepEqual(
        domains.map((d) => d.id),
        DOMAINS,
        "four skills, in the lab's order",
      );
      for (const d of domains)
        assert.equal(d.href, `/access-practice-lab/family/practice?skill=${d.id}&grades=${id}`);
      const tour = more.find((c) => c.id === "tour");
      assert.ok(tour, "the Family Tour stays available");
      assert.ok(
        more.find((c) => c.id === "today") && more.find((c) => c.id === "progress"),
        "today and progress stay",
      );
      const all = [conference, ...domains, ...more];
      assert.equal(new Set(all.map((c) => c.href)).size, all.length, "no page is offered twice");
      assert.match(tour.href, tourHost ? /\/family-tour\// : /\/practice-together/);
      for (const c of all) {
        assert.match(
          c.href,
          FAMILY_SAFE,
          `${c.id} goes to a family page, not a student or teacher catalog`,
        );
        if (c.href.startsWith("/access-practice-lab/"))
          assert.ok(c.href.endsWith(`grades=${id}`), `${c.id} carries ${id}`);
        if (c.href.startsWith("/access-guide/"))
          assert.match(c.href, /\?grade=(k-1|2-3|4-5|6-8)$/, `${c.id} carries the guide grade`);
        assert.ok(bilingual(c.name) && bilingual(c.detail), `${c.id} bilingual`);
        if (c.action) assert.ok(bilingual(c.action), `${c.id} action bilingual`);
      }
    }
  }
});

test("the skill page: only the four skills, three steps in order, empty steps dropped, plain task names", () => {
  for (const d of DOMAINS) assert.equal(domainFrom(d), d);
  for (const bad of ["", "Model-Test", "reading", "<x>", null]) assert.equal(domainFrom(bad), "");
  assert.deepEqual(
    STEPS.map((s) => s.level),
    ["A", "B", "C"],
  );
  for (const s of STEPS) assert.ok(bilingual(s.name) && bilingual(s.hint));
  const rows = [
    { domain: "Reading", level: "B", id: "r2" },
    { domain: "Reading", level: "A", id: "r1" },
    { domain: "Writing", level: "A", id: "w1" },
    { domain: "Reading", level: "A", id: "r0" },
  ];
  const steps = stepsFor(rows, "Reading");
  assert.deepEqual(
    steps.map((s) => s.level),
    ["A", "B"],
    "no Step 3 when the grade has no level C",
  );
  assert.deepEqual(
    steps[0].rows.map((r) => r.id),
    ["r1", "r0"],
    "content order kept",
  );
  for (const type of [
    "multipleChoice",
    "multiSelect",
    "order",
    "cloze",
    "sort",
    "hotText",
    "worksheet",
  ])
    assert.ok(bilingual(taskKind(type, "Reading")), type);
  assert.match(taskKind("constructed", "Speaking")[0], /Say/);
  assert.match(taskKind("constructed", "Writing")[0], /Write/);
  assert.equal(taskKind("mystery", "Reading"), null, "no code names shown to families");
  for (const d of FAMILY_DOMAINS)
    assert.ok(bilingual(d.name) && bilingual(d.detail) && bilingual(d.action));
});

test("with no grade chosen yet, every task still opens a family page", () => {
  const { conference, domains, more } = familyChoices("", { tourHost: true });
  for (const c of [conference, ...domains, ...more]) {
    assert.match(c.href, FAMILY_SAFE, c.id);
    assert.doesNotMatch(c.href, /grades?=($|&)/, `${c.id} has no empty grade`);
  }
});

test("grades K-3 read together in their own Story Time, older grades in the Reading Room", () => {
  const read = (pick) =>
    familyChoices(pick, { tourHost: false }).more.find((l) => l.id === "read").href;
  for (const pick of ["K", "1", "2-3"]) assert.match(read(pick), /\/early\?/);
  for (const pick of ["4-5", "6-8"]) assert.match(read(pick), /\/reading-room\?/);
});

test("the family FAQ is bilingual, and the FAQ never presents practice as a score", () => {
  const ids = FAMILY_FAQ.map((f) => f.id);
  assert.deepEqual(ids, ["start", "account", "save", "microphone", "phone", "choose", "meaning"]);
  for (const f of FAMILY_FAQ) {
    assert.ok(bilingual(f.q), `${f.id} question`);
    for (const p of f.a) assert.ok(bilingual(p), `${f.id} answer`);
    for (const [route, label] of f.links || []) {
      assert.match(route, /^[a-z][a-z/-]*$/, `${f.id} link is a lab route`);
      assert.ok(bilingual(label));
    }
  }
  const meaning = FAMILY_FAQ.find((f) => f.id === "meaning")
    .a.map((p) => p[0])
    .join(" ");
  assert.match(meaning, /not a test score/);
  assert.doesNotMatch(FAMILY_FAQ.flatMap((f) => f.a.flat()).join(" "), /WIDA|proficien|level \d/i);
  // The hub has no Start button: point families to the skills and the mixed session that really exist here.
  const start = FAMILY_FAQ.find((f) => f.id === "start");
  assert.ok(
    start.a.some((p) => /A short mixed session/.test(p[0])),
    "start answer names the mixed session",
  );
  assert.ok(
    start.a.some((p) => /Una sesión corta y variada/.test(p[1])),
    "start answer names it in Spanish",
  );
  assert.doesNotMatch(start.a.flat().join(" "), /press Start|presione Empezar/i);
});

test("welcome back appears only for a chosen grade with saved practice on this device", () => {
  assert.equal(welcomeBackCue("", true), null, "no grade yet: no cue");
  assert.equal(welcomeBackCue("6-8", false), null, "nothing saved: no cue");
  for (const { id } of GRADE_PICKS) {
    const cue = welcomeBackCue(id, true);
    assert.equal(cue.href, `/access-practice-lab/family/progress?grades=${id}`);
    assert.ok(
      bilingual(cue.name) && bilingual(cue.note) && bilingual(cue.action),
      `${id} bilingual`,
    );
  }
});

test("the grade is the button just pressed, else the grade the family chose before, never the header default", () => {
  assert.equal(familyPick({ pick: "6-8" }, {}), "6-8");
  assert.equal(familyPick({ pick: "nope" }, {}), "");
  assert.equal(familyPick({}, {}), "", "no choice yet: the page asks");
  assert.equal(
    familyPick({}, { band: "6-8" }),
    "",
    "the header band is a default, not a family's choice",
  );
  assert.equal(
    familyPick({}, { family: { grade: "3-5" } }),
    "4-5",
    "the saved 3-5 band is the 4-5 button",
  );
  assert.equal(familyPick({ pick: "K" }, { family: { grade: "6-8" } }), "K", "a new press wins");
  for (const { id, content } of GRADE_PICKS)
    for (const band of content) assert.equal(pickForBand(band), id);
});

test("notes to the teacher: bilingual, a name fills every slot, and no name still reads as a sentence", () => {
  assert.ok(FAMILY_MESSAGES.length >= 5);
  assert.equal(new Set(FAMILY_MESSAGES.map((m) => m.id)).size, FAMILY_MESSAGES.length);
  for (const m of FAMILY_MESSAGES) {
    assert.ok(bilingual(m.label), `${m.id} label`);
    assert.ok(m.en.includes(NAME_SLOT) && m.es.includes(NAME_SLOT), `${m.id} names the child`);
    for (const [text, lang] of [
      [m.en, "en"],
      [m.es, "es"],
    ]) {
      const named = fillMessage(text, "Ana", lang);
      assert.ok(named.includes("Ana") && !named.includes("{"), `${m.id} ${lang} filled`);
      const plain = fillMessage(text, "", lang);
      assert.ok(!plain.includes("{"), `${m.id} ${lang} no slot left`);
      assert.doesNotMatch(
        plain,
        /(^|[.?!]\s+)[a-z]/,
        `${m.id} ${lang} sentences start with a capital`,
      );
      assert.doesNotMatch(
        plain,
        /parent of my child|madre de mi hijo/,
        `${m.id} ${lang} reads naturally`,
      );
    }
    assert.doesNotMatch(m.en + m.es, /score|level|WIDA|proficien/i, `${m.id} has no test language`);
  }
  assert.equal(
    fillMessage("Hi {name}", "<b>x</b>", "en"),
    "Hi bx/b",
    "markup characters are dropped",
  );
});

test("family games: every card is bilingual with a picture, boards have nine, decks differ by grade", () => {
  assert.equal(GAMES.length, 6);
  for (const g of GAMES) assert.ok(bilingual(g.name) && bilingual(g.line), g.id);
  for (const b of decks.BOARDS) {
    assert.equal(b.cards.length, 9, b.id);
    assert.equal(new Set(b.cards.map((c) => c.pic)).size, 9, `${b.id} pictures differ`);
    for (const q of b.ask)
      assert.ok(bilingual(q) && q[0].endsWith("?") && q[1].startsWith("¿"), q[0]);
  }
  const cards = [
    ...decks.BOARDS.flatMap((b) => b.cards),
    ...Object.values(decks.ACTIONS).flat(),
    ...Object.values(decks.CHOICES).flat(2),
    ...Object.values(decks.STORY).flat(),
  ];
  for (const c of cards) assert.ok(c.pic && c.en && c.es, c.en);
  for (const c of Object.values(decks.ACTIONS).flat()) assert.ok(bilingual(c.more), c.en);
  for (const deck of ["young", "older"]) assert.equal(decks.STORY_LINES[deck].length, 4);
  assert.deepEqual(["", "K", "1", "2-3", "3-5", "6-8"].map(decks.deckFor), [
    "young",
    "young",
    "young",
    "young",
    "older",
    "older",
  ]);
});

test("family games: secrets stay hidden, players trade places, and a found picture stays on the shelf", () => {
  const prefs = { lang: "en" };
  const ctx = {
    prefs,
    setPrefs: (patch) => {
      ctx.prefs = { ...ctx.prefs, ...patch };
    },
  };
  const { window } = new JSDOM(rawText(playHTML(makeI18n("en", "en"), prefs)));
  const root = window.document.querySelector("[data-family-play]");
  const $ = (s) => root.querySelector(s);
  const tap = (a) => $(`[data-fpl="${a}"]`).click();
  mountPlay(root, ctx);

  $('[data-fpl-open="guess"]').click();
  tap("tile4");
  assert.equal($(".fpl-tile"), null, "the board is gone while the device changes hands");
  tap("ready");
  assert.equal($(".is-won"), null);
  tap("tile0");
  assert.equal(root.querySelectorAll(".is-out").length, 1);
  tap("guess");
  tap("tile1");
  assert.match($(".fpl-status").textContent, /one more question/);
  tap("guess");
  tap("tile4");
  assert.ok($(".is-won"));
  assert.equal(getFamily(ctx.prefs).shelf.length, 1);
  tap("again");
  assert.ok($(".fpl-who.is-grown"), "the grown-up leads the second round");

  $('[data-fpl-open="pick"]').click();
  tap("two0");
  assert.equal($(".fpl-choice"), null);
  tap("ready");
  assert.equal($(".is-mine"), null, "the first pick is not shown to the guesser");
  tap("two1");
  assert.match($("h3").textContent, /Surprise/);
  assert.equal(getFamily(ctx.prefs).shelf.length, 2);
});

test("the family shelf keeps pictures only: no words, no markup, no repeats", () => {
  const shelf = getFamily({ family: { shelf: ["🐘", "🐘", "Ana", "<b>", 7, "🍎"] } }).shelf;
  assert.deepEqual(shelf, ["🐘", "🍎"]);
});

test("draw and guess: words carry a picture, a kind and three steps; no clue gives the word away", () => {
  for (const list of Object.values(DRAW_WORDS)) {
    assert.equal(list.length, 12);
    assert.equal(new Set(list.map((x) => x.pic)).size, 12);
    for (const x of list) {
      const bare = x.en.replace(/^(an?|the) /, "");
      assert.ok(x.en !== bare && x.es && bilingual(x.kind), x.en);
      assert.equal(x.steps.length, 3, x.en);
      assert.ok(x.steps.every(bilingual), x.en);
      assert.ok(
        !x.kind[0].includes(bare) && !x.steps.some((p) => p[0].toLowerCase().includes(bare)),
        x.en,
      );
      assert.equal(letterHint(x.en).replace(/[^a-z]/gi, "").length, 1, `${x.en}: one letter only`);
    }
  }
  assert.equal(letterHint("a spider web"), "s _ _ _ _ _   _ _ _");
});

test("draw and guess: the word hides while drawing, clues open one at a time, four pictures can end the round", () => {
  const ctx = {
    prefs: { lang: "en" },
    setPrefs: (patch) => {
      ctx.prefs = { ...ctx.prefs, ...patch };
    },
  };
  const { window } = new JSDOM(rawText(playHTML(makeI18n("en", "en"), ctx.prefs)));
  const root = window.document.querySelector("[data-family-play]");
  const $ = (s) => root.querySelector(s);
  const tap = (a) => $(`[data-fpl="${a}"]`).click();
  mountPlay(root, ctx, { grade: "6-8" });
  $('[data-fpl-open="draw"]').click();
  assert.equal(
    $('[data-fpl="hard"]').getAttribute("aria-pressed"),
    "true",
    "grade 6-8 starts with challenge words",
  );
  tap("easy");
  tap("see");
  const secret = $(".fpl-card strong").textContent;
  assert.ok(DRAW_WORDS.easy.some((x) => x.en === secret));
  tap("go");
  assert.ok($("[data-fpl-canvas]") && !$("[data-fpl-stage]").textContent.includes(secret));
  tap("clue");
  tap("clue");
  assert.ok($(".fpl-letters"));
  assert.equal($(".fpl-four"), null);
  tap("clue");
  const tiles = () => [...root.querySelectorAll(".fpl-four button")];
  const isIt = (b) => b.lastElementChild.textContent === secret;
  tiles()
    .find((b) => !isIt(b))
    .click();
  assert.equal(tiles().filter((b) => b.disabled).length, 1);
  tiles().find(isIt).click();
  assert.ok($(".is-won"));
  assert.equal(getFamily(ctx.prefs).shelf.length, 1);
  tap("again");
  assert.ok($(".fpl-who.is-grown"));
  tap("see");
  tap("paper");
  assert.equal($("[data-fpl-canvas]"), null, "paper needs no screen drawing");
});
