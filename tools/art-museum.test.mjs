#!/usr/bin/env node
// Art Museum Tour (access-practice-lab/src/art-museum): content model and tier logic.
import assert from "node:assert/strict";
import test from "node:test";
import { ART, artSVG } from "../access-practice-lab/src/art-museum/art.js";
import { FUNCTIONS, TASK_KINDS } from "../access-practice-lab/src/art-museum/frames.js";
import {
  allTasks,
  BAND_DEMAND,
  bandContent,
  cleanProgress,
  GRADE_BANDS,
  isDone,
  markTask,
  normalizeTier,
  reviewWriting,
  roomProgress,
  supportsFor,
  TIER_IDS,
  validateBand,
} from "../access-practice-lab/src/art-museum/model.js";
import { GRADE_BANDS as FL_BANDS } from "../access-practice-lab/src/future-language/schema.js";

test("grade bands match the Future Language Lab bands", () => {
  assert.deepEqual([...GRADE_BANDS], [...FL_BANDS]);
});

test("every band's content is structurally valid and bilingual", () => {
  for (const band of GRADE_BANDS) assert.deepEqual(validateBand(band), [], band);
});

test("validation catches a broken band (detector is live)", () => {
  const c = bandContent("K");
  const saved = c.rooms[0].tasks.pop();
  try {
    assert.ok(validateBand("K").some((e) => /one task of each kind/.test(e)));
  } finally {
    c.rooms[0].tasks.push(saved);
  }
  const art0 = c.rooms[0].artworks[0];
  const es = art0.alt.es;
  art0.alt.es = art0.alt.en;
  try {
    assert.ok(validateBand("K").some((e) => /Spanish copies English/.test(e)));
  } finally {
    art0.alt.es = es;
  }
});

test("each band has its own art, vocabulary, frames and demand", () => {
  const artIds = new Set();
  const vocabSets = [];
  for (const band of GRADE_BANDS) {
    const c = bandContent(band);
    const ids = c.rooms.flatMap((r) => r.artworks.map((a) => a.id));
    for (const id of ids) {
      assert.ok(!artIds.has(id), `${id} is reused across bands`);
      artIds.add(id);
      assert.equal(typeof ART[id], "function", `${id} has a drawing`);
      const svg = artSVG(id, { label: "x" });
      assert.match(svg, /^<svg viewBox="0 0 400 300"/);
      assert.match(svg, /role="img" aria-label="x"/);
      assert.ok(!/<script|href=|xlink/i.test(svg), `${id} drawing is inert`);
      assert.equal(artSVG(id), artSVG(id), `${id} draws the same every time`);
    }
    vocabSets.push(
      new Set(c.rooms.flatMap((r) => r.artworks.flatMap((a) => a.vocab.map((v) => v.en)))),
    );
    assert.ok(
      TASK_KINDS.every((k) => FUNCTIONS[band][k]),
      `${band} has all five language functions`,
    );
  }
  assert.equal(artIds.size, 20);
  // Bands do not share their vocabulary wholesale: each band introduces mostly its own words.
  for (let i = 0; i < vocabSets.length; i++)
    for (let j = i + 1; j < vocabSets.length; j++) {
      const shared = [...vocabSets[i]].filter((x) => vocabSets[j].has(x)).length;
      assert.ok(shared <= 3, `${GRADE_BANDS[i]} and ${GRADE_BANDS[j]} share ${shared} words`);
    }
  // Frames are band-specific and demand rises with the band.
  const frames = GRADE_BANDS.map((b) => FUNCTIONS[b].opinion.frames.map((f) => f.en).join("|"));
  assert.equal(new Set(frames).size, GRADE_BANDS.length);
  const mins = GRADE_BANDS.map((b) => BAND_DEMAND[b].minWords);
  assert.deepEqual(
    mins,
    [...mins].sort((a, b) => a - b),
  );
  assert.ok(new Set(mins).size === mins.length);
});

test("the thinking is the same at every tier; only the English support changes", () => {
  for (const band of GRADE_BANDS)
    for (const task of allTasks(band)) {
      const [s1, s2, s3] = TIER_IDS.map((t) => supportsFor(band, task, t));
      assert.equal(s1.question, task.question);
      assert.equal(s2.question, task.question);
      assert.equal(s3.question, task.question);
      assert.ok(s1.kind === s2.kind && s2.kind === s3.kind);
      // Tier 1: light, a starter only.
      assert.ok(
        s1.starter?.en &&
          s1.frames.length === 0 &&
          s1.wordBank.length === 0 &&
          !s1.bridge &&
          s1.pictureWords.length === 0,
      );
      // Read-aloud: always at Tier 3, and at every tier only for the audio-first bands (K, 1).
      assert.equal(
        s1.readAloud,
        Boolean(BAND_DEMAND[band].audioFirst),
        `${band} tier 1 read-aloud`,
      );
      // Tier 2: frames + word bank, no picture supports, bridge or read-aloud.
      assert.ok(
        !s2.starter &&
          s2.frames.length >= 1 &&
          s2.wordBank.length >= 4 &&
          s2.pictureWords.length === 0 &&
          !s2.bridge,
      );
      assert.equal(s2.readAloud, Boolean(BAND_DEMAND[band].audioFirst));
      // Tier 3: frames + picture/word supports + EN/ES bridge + read-aloud.
      assert.ok(s3.frames.length >= 1 && s3.pictureWords.length >= 4 && s3.readAloud);
      assert.ok(s3.bridge.question.es && s3.bridge.frames.every((f) => f.en && f.es));
      assert.ok(s3.pictureWords.every((w) => w.en && w.es && w.pic));
      assert.deepEqual(s3.frames, s2.frames);
    }
});

test("written check asks for the same move at every tier and scales by band", () => {
  const task = allTasks("3-5").find((t) => t.kind === "opinion");
  const short = reviewWriting("3-5", task, "I like the harbor.");
  assert.equal(short.ok, false);
  assert.ok(short.missing.includes("words") && short.missing.includes("reason"));
  const good = reviewWriting(
    "3-5",
    task,
    "In my opinion the harbor shows time passing better because the sun is low and its reflection breaks up on the water.",
  );
  assert.equal(good.ok, true, JSON.stringify(good));
  // K needs three words and a reason; the same sentence that is enough for K is too short for 6-8.
  const kTask = allTasks("K").find((t) => t.kind === "opinion");
  assert.equal(reviewWriting("K", kTask, "I like it because blue").ok, true);
  const upTask = allTasks("6-8").find((t) => t.kind === "opinion");
  assert.deepEqual(reviewWriting("6-8", upTask, "I like it because blue").missing, ["words"]);
  // Compare needs a comparing word; story needs a time word.
  const cmp = allTasks("2-3").find((t) => t.kind === "compare");
  assert.ok(
    reviewWriting(
      "2-3",
      cmp,
      "The wave is blue and big and the city is brown and gray.",
    ).missing.includes("compare"),
  );
  assert.equal(
    reviewWriting(
      "2-3",
      cmp,
      "Both artworks use strong lines, but the wave is curvy and the city is sharp.",
    ).ok,
    true,
  );
  const story = allTasks("1").find((t) => t.kind === "story");
  assert.ok(
    reviewWriting("1", story, "The kids skate on the pond at night").missing.includes("sequence"),
  );
  assert.equal(reviewWriting("1", story, "First the kids skate. Then they go home.").ok, true);
});

test("progress: tier and tasks are cleaned, merged and counted on device", () => {
  assert.equal(normalizeTier("3"), 3);
  assert.equal(normalizeTier(9), 2);
  const clean = cleanProgress("2-3", {
    tier: 3,
    tasks: {
      "places-describe": { spoke: true, text: "x".repeat(5000), tier: 7 },
      bogus: { wrote: true },
    },
  });
  assert.equal(clean.tier, 3);
  assert.deepEqual(Object.keys(clean.tasks), ["places-describe"]);
  assert.equal(clean.tasks["places-describe"].text.length, 1200);
  assert.equal(clean.tasks["places-describe"].tier, 2);
  assert.deepEqual(cleanProgress("K", null), { tier: 2, tasks: {} });
  let prog = cleanProgress("K", {});
  prog = markTask(prog, "colors-shapes-describe", { spoke: true, tier: 3 });
  prog = markTask(prog, "colors-shapes-describe", { wrote: true, text: "I see a red star." });
  assert.ok(
    prog.tasks["colors-shapes-describe"].spoke && prog.tasks["colors-shapes-describe"].wrote,
  );
  assert.equal(prog.tasks["colors-shapes-describe"].tier, 3);
  assert.ok(isDone(prog.tasks["colors-shapes-describe"]));
  assert.ok(!isDone(undefined));
  assert.deepEqual(roomProgress("K", "colors-shapes", prog), { done: 1, total: 5 });
});
