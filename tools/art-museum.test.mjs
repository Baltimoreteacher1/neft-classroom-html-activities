#!/usr/bin/env node
// Art Museum Tour (access-practice-lab/src/art-museum): content model and tier logic.
import assert from "node:assert/strict";
import test from "node:test";
import { ART, artSVG } from "../access-practice-lab/src/art-museum/art.js";
import { FUNCTIONS, TASK_KINDS } from "../access-practice-lab/src/art-museum/frames.js";
import {
  cleanHolo,
  holoArtworks,
  holoCards,
  listenItem,
  markStation,
  mentions,
  nextStation,
  READ_ITEMS,
  readItem,
  reviewLabel,
  STATION_IDS,
} from "../access-practice-lab/src/art-museum/holo-model.js";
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
  assert.deepEqual(cleanProgress("K", null).tasks, {});
  assert.equal(cleanProgress("K", null).tier, 2);
  assert.deepEqual(cleanProgress("K", null).lab.looked, []);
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

// ── Gallery Lab: games ──
import {
  checkReason,
  editDistance,
  modelDescription,
  modelReason,
  mysteryClues,
  mysteryPoints,
  parseDescription,
  sceneList,
  scoreScene,
} from "../access-practice-lab/src/art-museum/games-model.js";

test("mystery: every artwork has clues and its own model reason passes", () => {
  for (const band of GRADE_BANDS)
    for (const room of bandContent(band).rooms)
      for (const a of room.artworks) {
        const clues = mysteryClues(band, a.id);
        assert.ok(clues.length >= 3, `${a.id} clues`);
        assert.ok(clues.every((c) => c.en && c.es));
        assert.equal(checkReason(band, a.id, 1, modelReason(band, a.id)).ok, true, a.id);
        assert.equal(checkReason(band, a.id, 1, "I just like it").ok, false);
      }
  assert.equal(mysteryPoints(1, 4), 4);
  assert.equal(mysteryPoints(4, 4), 1);
});
test("describe-to-draw: model description reproduces every target scene", () => {
  assert.equal(editDistance("triangel", "triangle"), 1);
  for (const band of GRADE_BANDS)
    for (const scene of sceneList(band)) {
      const s = scoreScene(band, scene, parseDescription(band, modelDescription(band, scene)));
      assert.equal(s.perfect, true, `${scene.id}: ${modelDescription(band, scene)}`);
      assert.equal(scoreScene(band, scene, parseDescription(band, "a blue banana")).found, 0);
    }
  const sc = sceneList("K")[0];
  assert.equal(
    scoreScene("K", sc, parseDescription("K", "a red circel and a blue squre")).found,
    2,
  );
});

// ── Gallery Lab: remix, badges, fading, nudge, persistence ──
import {
  badgesFor,
  curatorNudge,
  modelRemixNote,
  neutralRemix,
  remixFilterSVG,
  remixParams,
  reviewRemix,
  suggestTier,
} from "../access-practice-lab/src/art-museum/lab-model.js";

test("remix: neutral sliders are the identity; the model note passes its own check", () => {
  const p = remixParams(neutralRemix());
  assert.equal(p.saturate, 1);
  assert.equal(p.blur, 0);
  assert.deepEqual(p.matrix, [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0]);
  assert.match(remixFilterSVG("f", { warm: 40 }), /<filter id="f"/);
  for (const band of GRADE_BANDS)
    for (const k of ["warm", "light", "focus", "color"]) {
      const s = { ...neutralRemix(), [k]: 60 };
      assert.equal(reviewRemix(band, s, modelRemixNote(band, s)).ok, true, `${band} ${k}`);
      assert.equal(
        reviewRemix(band, neutralRemix(), "I like it because it is nice and pretty").ok,
        false,
      );
      assert.equal(reviewRemix(band, s, "I changed it and it is nice nice nice").ok, false);
    }
});
test("badges, fading and nudges", () => {
  const prog = cleanProgress("2-3", {});
  assert.equal(badgesFor("2-3", prog).filter((b) => b.earned).length, 0);
  let p = cleanProgress("2-3", { tier: 3 });
  for (const id of ["places-describe", "places-notice", "places-compare"])
    p = markTask(p, id, { wrote: true, text: "x", tier: 3 });
  assert.equal(suggestTier(p), 2);
  assert.equal(suggestTier({ ...p, lab: { ...p.lab, faded: true } }), null);
  assert.equal(suggestTier(cleanProgress("2-3", { tier: 1 })), null);
  assert.ok(badgesFor("2-3", p).find((b) => b.id === "first-step").earned);
  assert.equal(
    curatorNudge("2-3", null, "I see a boat because it is big but the sky feels calm"),
    null,
  );
  assert.equal(curatorNudge("2-3", null, "I see a boat").id, "reason");
});
test("lab progress survives save and reload and drops junk", () => {
  const stored = JSON.parse(
    JSON.stringify({
      tier: 2,
      tasks: {},
      lab: {
        looked: ["g23-wave", "nope"],
        mystery: { solved: ["g23-wave"], points: 7, tries: 2 },
        barrier: { done: ["g23-a", "x"], tries: 1 },
        remix: {
          "g23-wave": { warm: 500, light: -20, focus: 0, color: "7", text: "t", wrote: true },
          bad: {},
        },
        maxTier: 3,
        faded: true,
      },
    }),
  );
  const lab = cleanProgress("2-3", stored).lab;
  assert.deepEqual(lab.looked, ["g23-wave"]);
  assert.deepEqual(lab.mystery, { solved: ["g23-wave"], points: 7, tries: 2 });
  assert.deepEqual(lab.barrier.done, ["g23-a"]);
  assert.equal(lab.remix["g23-wave"].warm, 100);
  assert.equal(lab.remix["g23-wave"].color, 7);
  assert.equal(Object.keys(lab.remix).length, 1);
  assert.equal(lab.maxTier, 3);
  assert.deepEqual(
    cleanProgress("2-3", cleanProgress("2-3", stored)),
    cleanProgress("2-3", stored),
  );
});

import { HOTSPOTS } from "../access-practice-lab/src/art-museum/hotspots.js";

test("hotspots: five per artwork, real vocab words, on the canvas, far enough apart for 44px targets", () => {
  const all = GRADE_BANDS.flatMap((b) =>
    bandContent(b).rooms.flatMap((r) => r.artworks.map((a) => ({ b, a }))),
  );
  assert.equal(Object.keys(HOTSPOTS).length, all.length);
  for (const { a } of all) {
    const spots = HOTSPOTS[a.id];
    assert.equal(spots.length, 5, a.id);
    const words = new Set(a.vocab.map((v) => v.en));
    spots.forEach(([x, y, w], i) => {
      assert.ok(words.has(w), `${a.id}: "${w}" is not one of its vocabulary words`);
      assert.ok(x >= 26 && x <= 374 && y >= 26 && y <= 274, `${a.id}: spot ${i} near the edge`);
      for (const [x2, y2] of spots.slice(i + 1))
        assert.ok(Math.hypot(x - x2, y - y2) >= 60, `${a.id}: spots overlap`);
    });
  }
});

// ── Play: match, hunt, exhibit, chat, XP ──
import {
  addDay,
  CHAT_STEPS,
  completeQuest,
  curatorReply,
  dailyQuest,
  huntTargets,
  isMatch,
  levelOf,
  locationHint,
  MATCH_ROUNDS,
  matchCards,
  matchWords,
  modelChat,
  modelExhibit,
  questDoneToday,
  reviewExhibit,
  streakOf,
  xpOf,
} from "../access-practice-lab/src/art-museum/play-model.js";

test("word match: rounds never repeat a word, every card has a partner, same seed same order", () => {
  for (const band of GRADE_BANDS) {
    const seen = new Set();
    for (const r of MATCH_ROUNDS) {
      const words = matchWords(band, r);
      assert.ok(words.length >= 4, `${band} ${r}`);
      for (const w of words) {
        assert.ok(w.pic && w.es, w.en);
        assert.ok(!seen.has(w.en), `${band}: ${w.en} repeats`);
        seen.add(w.en);
      }
      const cards = matchCards(band, r);
      assert.equal(cards.length, words.length * 2);
      assert.deepEqual(
        cards.map((c) => c.id),
        matchCards(band, r).map((c) => c.id),
      );
      const [a, b] = [
        cards[0],
        cards.find((c) => c.pair === cards[0].pair && c.id !== cards[0].id),
      ];
      assert.equal(isMatch(a, b), true);
      assert.equal(isMatch(a, a), false);
      assert.equal(
        isMatch(
          a,
          cards.find((c) => c.pair !== a.pair),
        ),
        false,
      );
    }
  }
});
test("treasure hunt: every artwork has five distinct targets and hints never name them", () => {
  for (const band of GRADE_BANDS)
    for (const room of bandContent(band).rooms)
      for (const art of room.artworks) {
        const t = huntTargets(art.id);
        assert.equal(new Set(t.map((x) => x.word)).size, 5, art.id);
        for (const x of t) {
          const h = locationHint(x.x, x.y);
          assert.ok(!h.en.toLowerCase().includes(x.word));
          assert.ok(h.es);
        }
      }
});
test("exhibit and chat: each model answer passes its own check, and thin answers do not", () => {
  for (const band of GRADE_BANDS) {
    const ids = bandContent(band)
      .rooms.flatMap((r) => r.artworks.map((a) => a.id))
      .slice(0, 3);
    assert.equal(reviewExhibit(band, ids, modelExhibit(band, ids)).ok, true, band);
    assert.equal(
      reviewExhibit(band, ids.slice(0, 2), modelExhibit(band, ids)).missing.includes("picks"),
      true,
    );
    assert.equal(reviewExhibit(band, ids, "They are nice.").ok, false);
    CHAT_STEPS.forEach((_, i) => {
      assert.equal(curatorReply(band, i, modelChat(band, i)).ok, true, `${band} step ${i}`);
      assert.equal(curatorReply(band, i, "ok").ok, false);
    });
  }
});
test("xp, level, streak and daily quest", () => {
  const p = cleanProgress("2-3", {});
  assert.equal(xpOf("2-3", p), 0);
  assert.equal(levelOf(0).level, 1);
  assert.ok(levelOf(10000).level === 6 && levelOf(10000).next === null);
  assert.equal(streakOf(["2026-12-06", "2026-12-07", "2026-12-08"], "2026-12-08"), 3);
  assert.equal(streakOf(["2026-12-06", "2026-12-07"], "2026-12-08"), 2);
  assert.equal(streakOf(["2026-12-01"], "2026-12-08"), 0);
  assert.deepEqual(addDay(["2026-12-08"], "2026-12-08"), ["2026-12-08"]);
  const q = dailyQuest("K", "2026-12-08");
  assert.equal(dailyQuest("K", "2026-12-08"), q);
  const done = completeQuest(p, "K", q, "2026-12-08");
  assert.equal(questDoneToday(done, "K", "2026-12-08"), true);
  assert.equal(questDoneToday(done, "K", "2026-12-09"), false);
  assert.equal(completeQuest(p, "K", "nonsense", "2026-12-08"), p);
  assert.ok(xpOf("2-3", cleanProgress("2-3", JSON.parse(JSON.stringify(done)))) > 0);
  const lab = cleanProgress("2-3", {
    lab: {
      match: { done: ["r1", "r9"] },
      hunt: { done: ["g23-wave", "zz"] },
      exhibit: { done: { calm: { picks: ["g23-wave"], text: "x" }, bogus: {} } },
      chat: { done: ["g23-wave"] },
      days: ["2026-12-01", "bad"],
      questDone: ["2026-12-01:match", "x"],
    },
  }).lab;
  assert.deepEqual(lab.match.done, ["r1"]);
  assert.deepEqual(lab.hunt.done, ["g23-wave"]);
  assert.deepEqual(Object.keys(lab.exhibit.done), ["calm"]);
  assert.deepEqual(lab.days, ["2026-12-01"]);
  assert.deepEqual(lab.questDone, ["2026-12-01:match"]);
});

// ── Room studio: flashlight, Word Pocket, words that light up the art ──────────────────────────────────────────────
import {
  addFound,
  artWordsIn,
  clampLight,
  cleanFound,
  noticeFrame,
  pocketWords,
  spotsInLight,
  stepLight,
} from "../access-practice-lab/src/art-museum/studio-model.js";

test("studio: every artwork in every band has five findable details", () => {
  for (const band of GRADE_BANDS)
    for (const room of bandContent(band).rooms)
      for (const art of room.artworks) {
        const spots = HOTSPOTS[art.id];
        assert.equal(spots?.length, 5, art.id);
        // The light can reach each detail: centred on it, it finds that spot.
        spots.forEach(([x, y], i) =>
          assert.ok(spotsInLight(art.id, x, y).includes(i), `${art.id} spot ${i}`),
        );
      }
});

test("studio: the light stays on the picture and moves by keyboard", () => {
  assert.deepEqual(clampLight(-50, 999), { x: 0, y: 300 });
  assert.deepEqual(stepLight({ x: 200, y: 150 }, "ArrowRight"), { x: 220, y: 150 });
  assert.deepEqual(stepLight({ x: 200, y: 150 }, "ArrowUp", true), { x: 200, y: 90 });
  assert.deepEqual(stepLight({ x: 395, y: 150 }, "ArrowRight"), { x: 400, y: 150 });
  assert.equal(stepLight({ x: 0, y: 0 }, "Enter"), null);
});

test("studio: finds accumulate without repeats and the pocket survives storage", () => {
  const a = addFound([2], [2, 0]);
  assert.deepEqual(a, { found: [0, 2], fresh: [0] });
  const ids = new Set(["g35-harbor"]);
  assert.deepEqual(cleanFound({ "g35-harbor": [4, 1, 1, 9, -1, "2"], nope: [0] }, ids), {
    "g35-harbor": [1, 2, 4],
  });
  assert.deepEqual(cleanFound(null, ids), {});
  const stored = cleanProgress("3-5", { lab: { found: { "g35-harbor": [0, 3], "k-farm": [1] } } });
  assert.deepEqual(stored.lab.found, { "g35-harbor": [0, 3] });
  assert.deepEqual(pocketWords(stored.lab.found, ["g35-harbor"]), ["reflection", "harbor"]);
});

test("studio: art words light up with everyday endings, phrases need every word", () => {
  const hits = artWordsIn("The reflections shimmer near the harbor.", ["g35-harbor"]).map(
    (h) => h.word,
  );
  assert.deepEqual(hits, ["reflection", "harbor"]);
  assert.deepEqual(
    artWordsIn("A swirling sky", ["g68-swirl"]).map((h) => h.word),
    ["swirling"],
  );
  assert.deepEqual(artWordsIn("primary school", ["g68-grid"]), []);
  assert.deepEqual(
    artWordsIn("primary colors", ["g68-grid"]).map((h) => h.word),
    ["primary colors"],
  );
  // A word inside another word does not count ("sunsets" yes, "unsetting" no).
  assert.deepEqual(
    artWordsIn("sunsets", ["g35-harbor"]).map((h) => h.word),
    ["sunset"],
  );
  assert.deepEqual(artWordsIn("unsettled", ["g35-harbor"]), []);
  assert.deepEqual(artWordsIn("", ["g35-harbor"]), []);
});

test("studio: every band has a sentence frame with a blank and a Spanish draft", () => {
  for (const band of GRADE_BANDS) {
    const f = noticeFrame(band);
    assert.match(f.en, /___/, band);
    assert.match(f.es, /___/, band);
    assert.notEqual(f.en, f.es, band);
  }
});

test("holo tour: every artwork has a listening item the guide's words answer, and no wrong word is said", () => {
  for (const band of GRADE_BANDS) {
    for (const art of holoArtworks(band)) {
      const item = listenItem(band, art.id);
      assert.ok(item, `${band}/${art.id}: listening item`);
      assert.equal(item.choices.length, 3, `${art.id}: three choices`);
      assert.ok(mentions(item.script.en, item.right), `${art.id}: the guide says "${item.right}"`);
      assert.ok(
        art.vocab.some((w) => w.en === item.right),
        `${art.id}: the right word is this artwork's own word`,
      );
      for (const c of item.choices.filter((c) => c.en !== item.right))
        assert.ok(
          !mentions(item.script.en, c.en),
          `${art.id}: wrong word "${c.en}" is not in the guide's words`,
        );
      assert.deepEqual(listenItem(band, art.id), item, `${art.id}: same order every time`);
    }
  }
});

test("holo tour: every artwork has one bilingual reading question with one right answer", () => {
  const all = GRADE_BANDS.flatMap((b) => holoArtworks(b).map((a) => a.id));
  assert.deepEqual(
    Object.keys(READ_ITEMS).sort(),
    [...all].sort(),
    "a reading item for every artwork and no others",
  );
  for (const id of all) {
    const item = readItem(id);
    assert.equal(item.choices.length, 3, id);
    assert.equal(item.choices.filter((c) => c.right).length, 1, `${id}: exactly one right answer`);
    for (const c of [item.question, ...item.choices]) {
      assert.ok(
        c.en?.trim() && c.es?.trim() && c.en !== c.es,
        `${id}: English and a Spanish draft`,
      );
    }
    assert.equal(new Set(item.choices.map((c) => c.en)).size, 3, `${id}: choices differ`);
  }
  // The right answer for "registers" restates its own card (the reading is answerable from the card).
  const egypt = holoArtworks("3-5").find((a) => a.id === "g35-egypt");
  assert.match(egypt.card.en, /rows, called registers/);
});

test("holo tour: the label needs the band's words and one art word; stations save in order and survive storage", () => {
  const art = holoArtworks("3-5")[0];
  assert.deepEqual(reviewLabel(art, "Pretty boats.", 12).missing, ["words", "artword"]);
  assert.deepEqual(
    reviewLabel(
      art,
      "Pretty boats on the water under a big bright orange sky at the end of the day.",
      12,
    ).missing,
    ["artword"],
  );
  const good = reviewLabel(
    art,
    "Short brushstrokes show the sunset and its reflections shining across the quiet harbor water tonight.",
    12,
  );
  assert.ok(good.ok, JSON.stringify(good));
  assert.ok(good.artWords.includes("reflection"), "an everyday ending still counts");
  let holo = {};
  assert.equal(nextStation(holo[art.id]), "listen");
  for (const s of STATION_IDS)
    holo = markStation(holo, art.id, s, s === "write" ? "My label" : undefined);
  assert.equal(nextStation(holo[art.id]), null);
  assert.equal(holoCards(holo), 1);
  const ids = new Set(holoArtworks("3-5").map((a) => a.id));
  const back = cleanHolo(
    JSON.parse(
      JSON.stringify({
        ...holo,
        "not-art": { listen: true },
        [ids.values().next().value]: { ...holo[art.id], extra: 1 },
      }),
    ),
    ids,
  );
  assert.deepEqual(Object.keys(back), [art.id]);
  assert.equal(back[art.id].label, "My label");
  const p = cleanProgress("3-5", { lab: { holo } });
  assert.equal(holoCards(p.lab.holo), 1, "cleanProgress keeps the vault");
  assert.deepEqual(
    cleanProgress("3-5", { lab: { holo: { "k-farm": { listen: true } } } }).lab.holo,
    {},
    "another band's art is dropped",
  );
});
