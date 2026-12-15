// Classroom unit kit -> TWR deep links, picture fill and the studio coach's signal mapping.
// Run: node --test tools/twr-unit-index.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  twrPickerBand,
  twrSetUrl,
  twrUnitUrl,
  unitTwr,
} from "../access-teacher/classroom/twr-match.js";
import { domainArt, domainKey, subjectArt } from "../shared/activity-art.js";
import { applyPictures } from "../shared/bcpss/term-pictures-fill.js";
import { buildIndex, OUT } from "./build-twr-unit-index.mjs";

const index = JSON.parse(readFileSync(OUT, "utf8"));

test("twr-sets.json is fresh: rerun node tools/build-twr-unit-index.mjs after the unit sets change", async () => {
  assert.deepEqual(index, JSON.parse(JSON.stringify(await buildIndex())));
});

test("every BCPSS unit's TWR path is its own six sets, each in its unit pack", async () => {
  const seed = await import("../data/bcpss-curriculum-seed.mjs");
  assert.equal(Object.keys(index.units).length, seed.BCPSS_UNITS.length);
  for (const unit of seed.BCPSS_UNITS) {
    const twr = unitTwr(index, unit.id, unit.grade);
    assert.ok(twr, unit.id);
    assert.equal(twr.sets.length, 6, unit.id);
    assert.deepEqual(
      twr.sets.map((s) => s.stage),
      ["sentences", "sentences", "sentences", "sentences", "sentences", "paragraphs"],
      unit.id,
    );
    const pack = JSON.parse(
      readFileSync(`access-practice-lab/content/twr/units/${unit.id}.json`, "utf8"),
    );
    for (const s of twr.sets) {
      assert.ok(s.id.startsWith(`${unit.id}--`), s.id);
      assert.ok(
        pack.sets.some((x) => x.id === s.id),
        `${s.id} missing from its pack`,
      );
      assert.ok(
        s.url.includes(`/${s.slug}/${s.id}?grades=${twrPickerBand(unit.grade)}&from=teacher`),
      );
    }
    assert.equal(twr.page, twrUnitUrl(unit.id, unit.grade));
  }
});

test("a unit without sets gets no TWR path rather than another topic's sets", () => {
  assert.equal(unitTwr(index, "g9-math-u1", "9"), null);
  assert.equal(unitTwr(null, "g4-math-u1", "4"), null);
});

test("grade bands match the lab picker: grade 3 opens 2-3, grades 4-5 open 4-5", () => {
  assert.equal(twrPickerBand("3"), "2-3");
  assert.equal(twrPickerBand("5"), "4-5");
  assert.equal(twrPickerBand("K"), "K");
  assert.equal(
    twrSetUrl({ slug: "expand", id: "g5-math-u1--expand" }, "5"),
    "/access-practice-lab/twr/expand/g5-math-u1--expand?grades=4-5&from=teacher",
  );
});

test("picture fill keeps authored icons and fills the rest from the map", () => {
  const vocab = [{ term: "energy" }, { term: "heat", icon: "🌡️" }, { term: "zzz" }];
  const n = applyPictures(vocab, { energy: { emoji: "⚡", alt: "A bolt" }, heat: { emoji: "🔥" } });
  assert.equal(n, 1);
  assert.equal(vocab[0].icon, "⚡");
  assert.equal(vocab[0].iconAlt, "A bolt");
  assert.equal(vocab[1].icon, "🌡️");
  assert.equal(vocab[2].icon, undefined);
});

test("activity art is decorative SVG for every domain and subject", () => {
  for (const d of [
    "Listening",
    "Speaking",
    "Reading",
    "Writing",
    "Vocabulary",
    "Game",
    "Activity",
  ]) {
    const s = domainArt(d);
    assert.match(s, /^<svg [^>]*aria-hidden="true"/);
    assert.ok(s.includes(`aa-art--${domainKey(d)}`));
  }
  for (const s of ["ELA", "Math", "Science", "Social Studies", "Other"])
    assert.match(subjectArt(s), /aria-hidden="true"/);
  assert.doesNotMatch(domainArt("Reading") + subjectArt("Math"), /#(7c3aed|8b5cf6|6d28d9|a855f7)/i);
});

test("studio coach maps the activity's own answer classes to moods", async () => {
  // The coach and the game layer both read answers through studio-signals.js (no absolute imports).
  const mod = await import("../bcpss-teachers/language-studio/studio-signals.js");
  assert.match(
    readFileSync("bcpss-teachers/language-studio/studio-coach.js", "utf8"),
    /signals\.on\(/,
    "the coach follows the shared answer signals",
  );
  const app = readFileSync("bcpss-teachers/language-studio/studio-app.js", "utf8");
  const play = readFileSync("bcpss-teachers/language-studio/studio-play.js", "utf8");
  assert.match(
    app,
    /mountPlay\(\{ signals \}\)/,
    "the right-answer glow listens to the same answer signals",
  );
  assert.match(app, /play\?\.finish\(\)/, "finishing an activity stops the glow");
  assert.match(app, /play\?\.dispose\(\)/, "the glow is torn down between activities");
  assert.doesNotMatch(
    play,
    /studio-scene|domainArt/,
    "no generic scene above the text: pictures come from the activity's own words",
  );
  assert.match(app, /topicPictures\(app\.studio\.vocab, activity\.payload\)/);
  const el = (...c) => ({ classList: { contains: (x) => c.includes(x) } });
  for (const e of [
    el("st-feedback", "st-feedback--ok"),
    el("sg-option", "is-ok"),
    el("x", "is-right"),
  ])
    assert.equal(mod.moodFromClasses(e), "right");
  for (const e of [el("st-feedback", "st-feedback--no"), el("sg-option", "is-no")])
    assert.equal(mod.moodFromClasses(e), "retry");
  assert.equal(mod.moodFromClasses(el("sg-dot", "is-ok")), null);
  assert.equal(mod.moodFromClasses(el("st-feedback")), null);
  const meter = (now, max) => ({
    getAttribute: (k) => (k === "aria-valuenow" ? String(now) : String(max)),
  });
  assert.equal(mod.meterPercent(meter(3, 10)), 30);
  assert.equal(mod.meterPercent(meter(12, 10)), 100);
  assert.equal(mod.meterPercent(meter(1, 0)), null);
});
