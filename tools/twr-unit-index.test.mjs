// Classroom unit kit -> TWR deep links, picture fill and the studio coach's signal mapping.
// Run: node --test tools/twr-unit-index.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pickUnitSets, twrContentBand, twrSetUrl } from "../access-teacher/classroom/twr-match.js";
import { domainArt, domainKey, subjectArt } from "../shared/activity-art.js";
import { applyPictures } from "../shared/bcpss/term-pictures-fill.js";
import { buildIndex, OUT } from "./build-twr-unit-index.mjs";

const index = JSON.parse(readFileSync(OUT, "utf8"));

test("twr-sets.json is fresh: rerun node tools/build-twr-unit-index.mjs after editing TWR content", async () => {
  assert.deepEqual(index, JSON.parse(JSON.stringify(await buildIndex())));
});

test("every indexed set has a stage, a strategy file and a unique id", () => {
  const seen = new Set();
  for (const [band, sets] of Object.entries(index.bands)) {
    assert.ok(sets.length > 0, band);
    for (const s of sets) {
      assert.ok(["sentences", "join", "paragraphs"].includes(s.stage), s.id);
      assert.ok(!seen.has(s.id), `duplicate ${s.id}`);
      seen.add(s.id);
      const file = JSON.parse(
        readFileSync(`access-practice-lab/content/twr/${band}/${s.slug}.json`, "utf8"),
      );
      assert.ok(
        file.sets.some((x) => x.id === s.id),
        `${s.id} missing from ${band}/${s.slug}.json`,
      );
    }
  }
});

const unit = (grade, subject, title, vocab = []) => ({
  unit: { id: "u", grade, subject, unit_title: title, unit_number: 1 },
  studio: { vocab: vocab.map((term) => ({ term })) },
});

test("a unit gets one set per stage, in learning order, in its own subject, deep-linked by the lab router", () => {
  for (const [grade, subject] of [
    ["4", "Science"],
    ["6", "Social Studies"],
    ["2", "Math"],
    ["7", "ELA"],
  ]) {
    const picks = pickUnitSets(
      index,
      unit(grade, subject, "Energy and motion", ["energy", "collision"]),
      { grade, subject },
    );
    assert.deepEqual(
      picks.map((p) => p.stage),
      ["sentences", "join", "paragraphs"],
      `${grade} ${subject}`,
    );
    const area = subject === "ELA" ? "Literature" : subject;
    const bandSets = index.bands[twrContentBand(grade)];
    for (const p of picks) {
      if (bandSets.some((x) => x.stage === p.stage && x.area === area))
        assert.equal(p.area, area, p.id);
      assert.match(p.url, /^\/access-practice-lab\/twr\/[a-z-]+\/[a-z0-9-]+\?grades=/);
      assert.ok(p.url.includes(`/${p.slug}/${p.id}?`));
    }
  }
});

test("grade bands match the lab: grade 3 reads 2-3 content, grades 4-5 read 3-5 via the 4-5 picker", () => {
  assert.equal(twrContentBand("3"), "2-3");
  assert.equal(twrContentBand("5"), "3-5");
  assert.equal(twrContentBand("K"), "K");
  assert.match(
    twrSetUrl({ slug: "expand", id: "g35-expand-1" }, "5", "Math"),
    /grades=4-5&subject=Math&from=teacher$/,
  );
});

test("'about this unit' is claimed only when a set shares at least two topic words", () => {
  const picks = pickUnitSets(index, unit("K", "Science", "Zzzz qqqq"), {
    grade: "K",
    subject: "Science",
  });
  assert.ok(picks.length > 0);
  assert.ok(picks.every((p) => p.matched === false));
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
  globalThis.document ??= undefined;
  const src = readFileSync("bcpss-teachers/language-studio/studio-coach.js", "utf8");
  // The module imports an absolute site path, so test the two pure helpers from their source.
  const pure = src.slice(
    src.indexOf("/** Coach mood after"),
    src.indexOf("/**\n * Mount the coach"),
  );
  const mod = await import(`data:text/javascript,${encodeURIComponent(pure)}`);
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
