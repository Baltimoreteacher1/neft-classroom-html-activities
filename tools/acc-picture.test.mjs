// Picture layer for the assessment simulator: scaffold model, picture map rules (against the real bank) and art budget.
// node --test tools/acc-picture.test.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { gzipSync } from "node:zlib";
import { AssessmentSession } from "../access-practice-lab/src/acc/engine/session.js";
import {
  stimulusKey,
  stimulusText,
  validatePictures,
} from "../access-practice-lab/src/acc/picture/pictures.js";
import { helpers } from "../access-practice-lab/src/acc/picture/produce.js";
import {
  adaptiveOffer,
  bandOf,
  scaffoldFor,
} from "../access-practice-lab/src/acc/picture/scaffold.js";
import { CARDS, SCENES } from "../access-practice-lab/src/acc/picture/scenes.js";

const LAB = join(import.meta.dirname, "../access-practice-lab");
const MAP = JSON.parse(readFileSync(join(LAB, "content/assess/pictures.json"), "utf8"));
const SETS = readdirSync(join(LAB, "content/bank"))
  .filter((f) => /^b\d\d-.*\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(join(LAB, "content/bank", f), "utf8")));
const clone = (x) => structuredClone(x);

test("scaffold: supports fade from early to strong in learning mode", () => {
  const e = scaffoldFor({ band: "early", mode: "formative" });
  const b = scaffoldFor({ band: "building", mode: "formative" });
  const s = scaffoldFor({ band: "strong", mode: "formative" });
  assert.equal(e.optionPictures, "large");
  assert.equal(b.optionPictures, "small");
  assert.equal(s.optionPictures, "none");
  assert.deepEqual([e.frame, b.frame, s.frame], ["open", "closed", "none"]);
  assert.deepEqual([e.wordChips, b.wordChips, s.wordChips], ["open", "closed", "none"]);
  assert.deepEqual([e.optionAudio, b.optionAudio, s.optionAudio], [true, true, false]);
  assert.equal(e.sentenceBuilder, true);
  assert.equal(b.sentenceBuilder, false);
  assert.equal(e.planStrip, false);
  assert.equal(s.planStrip, true);
});

test("scaffold: a test simulation shows no supports at any band, but keeps the item's own pictures", () => {
  for (const band of ["early", "building", "strong"]) {
    const t = scaffoldFor({ band, mode: "summative" });
    assert.equal(t.learn, false);
    for (const k of [
      "optionAudio",
      "sentenceBuilder",
      "planStrip",
      "glosses",
      "evidenceLens",
      "captions",
      "modelCompare",
      "checklistUpfront",
      "sceneHotspots",
    ])
      assert.equal(t[k], false, `${band}.${k}`);
    assert.equal(t.frame, "none");
    assert.equal(t.wordChips, "none");
    assert.equal(
      t.optionPictures,
      scaffoldFor({ band, mode: "formative" }).optionPictures,
      "picture cards belong to the item",
    );
  }
});

test("scaffold: an accepted fade removes one band of support, never the item's pictures", () => {
  const faded = scaffoldFor({ band: "early", mode: "formative", fade: 1 });
  assert.equal(faded.shownBand, "building");
  assert.equal(faded.frame, "closed");
  assert.equal(faded.optionPictures, "large");
  assert.equal(scaffoldFor({ band: "strong", mode: "formative", fade: 1 }).shownBand, "strong");
  assert.equal(scaffoldFor({ band: "nonsense" }).band, "building");
  assert.equal(bandOf({ meta: { band: "early" } }), "early");
  assert.equal(bandOf({}), "building");
});

test("adaptive offer: only offers, and only when evidence says so", () => {
  assert.equal(adaptiveOffer("fade", { band: "early", fade: 0 })?.kind, "fewer");
  assert.equal(adaptiveOffer("fade", { band: "strong", fade: 0 }), null);
  assert.equal(adaptiveOffer("fade", { band: "early", fade: 1 }), null);
  assert.equal(adaptiveOffer("return-supports", { band: "early", fade: 1 })?.kind, "more");
  assert.equal(adaptiveOffer("keep", { band: "early" }), null);
});

test("picture map: every reference, quote and gloss is valid against the real bank", () => {
  assert.deepEqual(validatePictures(MAP, SETS), []);
});

test("picture map: converts at least five items per domain across both grade bands", () => {
  const byId = new Map(SETS.flatMap((s) => s.items.map((i) => [i.id, { i, s }])));
  const stimHas = (s, i) => Boolean(MAP.stimuli[`${s.id}:${i.stimulus}`]);
  const converted = [...byId.values()].filter(({ i, s }) => MAP.items[i.id] || stimHas(s, i));
  for (const d of ["Listening", "Reading", "Speaking", "Writing"]) {
    const list = converted.filter(({ i }) => i.domain === d);
    assert.ok(list.length >= 5, `${d}: ${list.length} converted`);
    assert.deepEqual(
      [...new Set(list.map(({ s }) => s.grade))].sort(),
      ["3-5", "6-8"],
      `${d}: both grade bands`,
    );
  }
});

test("picture map: the rules catch what they claim to catch (mutations)", () => {
  const lone = clone(MAP);
  delete lone.items["b35l01-1"].options.c;
  assert.match(validatePictures(lone, SETS).join("\n"), /picture every choice or none/);
  const dup = clone(MAP);
  dup.items["b35l01-1"].options.c = dup.items["b35l01-1"].options.a;
  assert.match(validatePictures(dup, SETS).join("\n"), /share one picture/);
  const quote = clone(MAP);
  quote.items["b35l01-1"].evidence = ["The wind was strong."];
  assert.match(validatePictures(quote, SETS).join("\n"), /not found word for word/);
  const art = clone(MAP);
  art.stimuli["b35-listen-01:kite"].scene = "no-such-scene";
  assert.match(validatePictures(art, SETS).join("\n"), /unknown scene/);
  const gloss = clone(MAP);
  gloss.glosses["b35-read-01:puppet"].volcano = { def: "x", es: "y" };
  assert.match(validatePictures(gloss, SETS).join("\n"), /not in the passage/);
});

test("custom sets find their pictures through the namespaced stimulus id", () => {
  assert.equal(stimulusKey("custom-x", "b35-listen-01__kite"), "b35-listen-01:kite");
  assert.equal(stimulusKey("b35-listen-01", "kite"), "b35-listen-01:kite");
  assert.match(stimulusText({ kind: "audio", script: "Hello there." }), /Hello/);
});

test("art: every scene and card draws, has a text alternative, and stays small", () => {
  for (const [id, s] of Object.entries(SCENES)) {
    const markup = s.draw();
    assert.ok(s.alt.length > 20, `${id} alt text`);
    assert.ok(s.objects.length >= 1, `${id} names its objects`);
    for (const [oid] of s.objects)
      assert.ok(markup.includes(`data-object="${oid}"`), `${id} draws object ${oid}`);
    assert.ok(gzipSync(markup).length < 40_000, `${id} under 40 KB gzipped`);
    assert.doesNotMatch(
      markup,
      /#(8b5cf6|7c3aed|6d28d9|a855f7|9333ea|800080)/i,
      `${id} uses no purple`,
    );
  }
  for (const [id, c] of Object.entries(CARDS)) {
    assert.ok(c.draw().startsWith("<"), `${id} draws`);
    if (id !== "partner") assert.ok(c.alt.length > 5, `${id} alt text`);
  }
});

test("session: help on a shared passage counts for every item on it, but never rewrites a first try", () => {
  const set = SETS.find((x) => x.id === "b35-read-01");
  let t = 1000;
  const s = new AssessmentSession(set, { mode: "formative", now: () => t++ });
  s.start();
  const [i1, i2] = set.items
    .filter((i) => i.stimulus === "puppet" && i.type === "multiple-choice")
    .slice(0, 2)
    .map((i) => i.id);
  const right = (id) => set.items.find((i) => i.id === id).answer;
  s.setResponse(i1, right(i1));
  s.check(i1); // first item checked BEFORE any help: stays on its own
  s.noteHelp(i2, "word-help", { stimulus: "puppet" });
  assert.equal(s.helped(i1), true, "the passage now carries help");
  s.setResponse(i2, right(i2));
  s.check(i2);
  const rows = Object.fromEntries(s.submit().rows.map((r) => [r.id, r]));
  assert.equal(rows[i1].independent, true, "checked before help: still independent");
  assert.equal(rows[i1].supported, false, "and not marked supported after the fact");
  assert.equal(rows[i2].independent, false, "checked after shared help: not independent");
  assert.equal(rows[i2].supported, true);
});

test("session: sittings saved before the picture layer restore and score the same", () => {
  const set = SETS.find((x) => x.id === "b35-listen-01");
  const s = new AssessmentSession(set, { mode: "formative", now: () => 5 });
  s.start();
  s.setResponse("b35l01-1", "b");
  const old = s.serialize();
  old.tools = { highlights: {}, eliminated: {}, marks: [] }; // the shape saved before the picture layer existed
  const r = AssessmentSession.restore(set, old);
  assert.equal(r.helped("b35l01-1"), false);
  r.check("b35l01-1");
  assert.equal(r.submit().rows[0].independent, true);
});

test("helpers: shown open by the band is not help; using them is", async () => {
  const { JSDOM } = await import("jsdom");
  const { window } = new JSDOM("<!doctype html><body></body>");
  const doc = window.document;
  const item = { id: "x", type: "speaking-response", support: { frame: "First, ______." } };
  let opened = 0;
  const el = helpers({
    doc,
    item,
    spec: { words: ["kite", "string", "tree"] },
    sc: scaffoldFor({ band: "early", mode: "formative" }),
    speak: () => {},
    onOpen: () => opened++,
  });
  doc.body.append(el);
  await new Promise((r) => setTimeout(r, 20)); // the programmatic open fires a toggle event: it must not count
  assert.equal(el.open, true, "early band: helpers start open");
  assert.equal(opened, 0, "showing helpers is not using them");
  el.querySelector("[data-word=kite]").click();
  assert.equal(opened, 1, "tapping a word is using them");
});
