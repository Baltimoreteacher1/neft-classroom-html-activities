// Family Hub (/family-start): the conference kit, 5 minutes together, today's plan and progress, then a short list.
// Every link is a family page. The Family Tour is ONE link among them, never the only door. The FAQ is bilingual.
import assert from "node:assert/strict";
import test from "node:test";
import { GRADE_PICKS } from "../access-practice-lab/src/grade-bands.js";
import { FAMILY_FAQ } from "../access-practice-lab/src/intro/family-help.js";
import {
  FAMILY_MESSAGES,
  fillMessage,
  NAME_SLOT,
} from "../access-practice-lab/src/intro/family-messages.js";
import {
  DEFAULT_QUICK_MINUTES,
  FAMILY_TIPS,
  familyChoices,
  familyPick,
  pickForBand,
  quickMinutes,
} from "../access-practice-lab/src/intro/family-start.js";

const MAIN = ["conference", "quick", "today", "progress"];
const bilingual = (pair) => Array.isArray(pair) && pair[0] && pair[1] && pair[0] !== pair[1];
// Pages a family may be sent to from the Family Hub: family pages, family guides, and the few shared rooms built
// for reading or talking together. Student catalogs (explore/*, skill rooms, passport) and teacher tools are not.
const FAMILY_SAFE =
  /^(\/access-guide\/families\/|\/access-practice-lab\/(family|family-tour|practice-together|talk-table|reading-room|early|museum)\b|#fs)/;

test("the conference kit, 5 minutes together, today's plan and progress lead, in that order, for every grade", () => {
  for (const { id } of GRADE_PICKS) {
    for (const tourHost of [true, false]) {
      const { main, more } = familyChoices(id, { tourHost });
      assert.deepEqual(
        main.map((c) => c.id),
        MAIN,
        "four task cards, conference first",
      );
      assert.match(main[0].href, /\/access-guide\/families\/conference-guide\//);
      const tour = more.find((c) => c.id === "tour");
      assert.ok(tour, "the Family Tour stays available");
      assert.match(main[2].href, /\/family\/today\?/, "Today at home is a main task");
      assert.equal(
        new Set([...main, ...more].map((c) => c.href)).size,
        main.length + more.length,
        "no page is offered twice",
      );
      assert.ok(main.length + more.length > 1, "the tour is never the only door");
      assert.match(tour.href, tourHost ? /\/family-tour\// : /\/practice-together/);
      for (const c of [...main, ...more]) {
        assert.match(
          c.href,
          FAMILY_SAFE,
          `${c.id} goes to a family page, not a student or teacher catalog`,
        );
        if (c.href.startsWith("/access-practice-lab/"))
          assert.ok(c.href.endsWith(`?grades=${id}`), `${c.id} carries ${id}`);
        if (c.href.startsWith("/access-guide/"))
          assert.match(c.href, /\?grade=(k-1|2-3|4-5|6-8)$/, `${c.id} carries the guide grade`);
        assert.ok(bilingual(c.name) && bilingual(c.detail), `${c.id} bilingual`);
        if (c.action) assert.ok(bilingual(c.action), `${c.id} action bilingual`);
      }
    }
  }
});

test("with no grade chosen yet, every task still opens a family page", () => {
  const { main, more } = familyChoices("", { tourHost: true });
  for (const c of [...main, ...more]) {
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

test("quick start defaults to 5 minutes and follows the family planner's saved length", () => {
  assert.equal(DEFAULT_QUICK_MINUTES, 5);
  assert.equal(quickMinutes({}), 5);
  assert.equal(quickMinutes({ family: { minutes: 10 } }), 10);
  assert.equal(quickMinutes({ family: { minutes: 15 } }), 15);
  assert.equal(quickMinutes({ family: { minutes: 7 } }), 5, "an unknown length falls back to 5");
});

test("guidance lines and the family FAQ are bilingual, and the FAQ never presents practice as a score", () => {
  for (const tip of Object.values(FAMILY_TIPS)) assert.ok(bilingual(tip));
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
