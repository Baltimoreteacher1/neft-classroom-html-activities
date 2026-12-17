// The Scene Stage rules (access-practice-lab/src/scene-stage): grading, moves, saved answers, the text version, and
// that activities without a scene type render exactly as before.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { correctAnswerText, isCorrect } from "../access-practice-lab/src/grade.js";
import { makeI18n } from "../access-practice-lab/src/i18n.js";
import { inputHTML, reduceAnswer } from "../access-practice-lab/src/items.js";
import {
  applyMove,
  cleanAnswer,
  emptyAnswer,
  judgeMove,
  sceneCorrect,
  sceneFull,
  undoMove,
} from "../access-practice-lab/src/scene-stage/answer.js";
import { baseSVG, liveSVG, pieceSVG } from "../access-practice-lab/src/scene-stage/draw.js";
import { SCENE_IDS } from "../access-practice-lab/src/scene-stage/registry.js";
import "../access-practice-lab/src/scene-stage/text-items.js";
import { loadSet } from "../access-practice-lab/src/scene-stage/sets.js";
import { toHtml } from "../access-practice-lab/src/util.js";
import { allActivities, CONTENT_DIR } from "./lib/access-lab-content.mjs";

const scenes = JSON.parse(readFileSync(join(CONTENT_DIR, "scene-stages.json"), "utf8"));
const first = (x) => [x].flat()[0];
const play = (d, moves) => moves.reduce((a, m) => applyMove(d, a, m), emptyAnswer(d));

test("scenes cover all four domains in both 3-5 and 6-8", () => {
  const at = new Map(allActivities().map((a) => [a.activity.id, `${a.band} ${a.domain}`]));
  const have = new Set([...SCENE_IDS].map((id) => at.get(id)));
  for (const band of ["3-5", "6-8"])
    for (const d of ["Listening", "Reading", "Speaking", "Writing"])
      assert.ok(have.has(`${band} ${d}`), `${band} ${d}`);
  assert.ok(SCENE_IDS.size >= 12);
});

test("scenePlace: right only when every piece is on a spot it accepts", () => {
  for (const [id, d] of Object.entries(scenes).filter(([, d]) => d.type === "scenePlace")) {
    const right = d.pieces.map((p) => ({ piece: p.id, spot: first(p.answer) }));
    const full = play(d, right);
    assert.equal(sceneCorrect(d, full), true, id);
    assert.equal(sceneCorrect(d, undoMove(d, full)), false);
    const p = d.pieces[0];
    const wrong = d.spots.find((s) => ![p.answer].flat().includes(s.id)).id;
    assert.equal(judgeMove(d, {}, { piece: p.id, spot: wrong }), false);
    assert.equal(sceneCorrect(d, { ...full, [p.id]: wrong }), false);
  }
});

test("a spot holds one piece unless it says many", () => {
  const d = scenes["g35-r-a-park"];
  assert.deepEqual(
    play(d, [
      { piece: "friends", spot: "grass" },
      { piece: "runner", spot: "grass" },
    ]),
    { runner: "grass" },
  );
  assert.deepEqual(
    play(d, [
      { piece: "bus", spot: "later" },
      { piece: "cake", spot: "later" },
    ]),
    { bus: "later", cake: "later" },
  );
});

test("sceneFollow: the steps in order, and a wrong order is full but not right", () => {
  for (const [id, d] of Object.entries(scenes).filter(([, d]) => d.type === "sceneFollow")) {
    const want = d.steps.map((s) => s.answer);
    assert.equal(sceneCorrect(d, want), true, id);
    const turned = [...want].reverse();
    assert.equal(sceneFull(d, turned), true);
    assert.equal(sceneCorrect(d, turned), false);
    assert.equal(sceneCorrect(d, want.slice(0, -1)), false);
  }
});

test("sceneBuild: enough pieces, or a route with no jumps", () => {
  const park = scenes["g35-w-a-park-scene"];
  assert.equal(sceneCorrect(park, { girl: "pond", dog: "path" }), false);
  assert.equal(sceneCorrect(park, { girl: "pond", dog: "path", duck: "pond" }), true);
  assert.equal(judgeMove(park, {}, { piece: "girl", spot: "pond" }), null);
  const way = scenes["g35-s-b-map-directions"];
  assert.equal(sceneCorrect(way, ["oak", "houses", "pine", "fire"]), true);
  assert.equal(sceneCorrect(way, ["oak", "fire"]), false);
  assert.equal(judgeMove(way, ["oak"], { spot: "fire" }), false);
});

test("a saved answer with ids the scene no longer has opens empty or trimmed, never broken", () => {
  assert.deepEqual(cleanAnswer(scenes["g35-l-b-town-map"], ["park", "gone"]), []);
  assert.deepEqual(
    cleanAnswer(scenes["g35-r-a-park"], { bus: "later", gone: "grass", cake: "gone" }),
    { bus: "later" },
  );
  assert.deepEqual(cleanAnswer(scenes["g35-r-a-park"], null), {});
});

test("every set draws every piece on every spot, and 'on my own' draws no reaction", async () => {
  for (const [id, d] of Object.entries(scenes)) {
    const set = await loadSet(d.set);
    assert.ok(baseSVG(set, "").length > 50, id);
    for (const p of d.pieces || []) {
      assert.ok(pieceSVG(set, p.id).includes("<"), `${id} ${p.id}`);
      for (const s of d.spots)
        for (const react of [true, false])
          assert.ok(
            !/undefined|NaN/.test(
              liveSVG(set, {
                placed: d.stack ? {} : { [p.id]: s.id },
                trail: [],
                list: d.stack ? [p.id] : [],
                react,
              }),
            ),
            `${id} ${p.id} ${s.id}`,
          );
    }
    const trail = d.steps?.map((s) => s.answer);
    if (trail) {
      const own = liveSVG(set, { placed: {}, trail, list: [], react: false });
      assert.ok(!/undefined|NaN/.test(own), id);
      assert.ok(!/>(Library|Carver)</.test(own), `${id}: on my own prints an answer label`);
    }
  }
});

test("standalone scene items: text version, reducer and grading agree", () => {
  const I = makeI18n("en");
  for (const [id, d] of Object.entries(scenes).filter(([, d]) => d.type !== "sceneBuild")) {
    const item = { id, ...d };
    const moves = d.steps
      ? d.steps.map((s, i) => [String(i), s.answer])
      : d.pieces.map((p) => [p.id, first(p.answer)]);
    let a;
    for (const [k, v] of moves)
      a = reduceAnswer(item, a, {
        matches: (s) => s === "[data-ans-cloze]",
        dataset: { ansCloze: k },
        value: v,
      });
    assert.equal(isCorrect(item, a), true, id);
    assert.ok(correctAnswerText(item).length > 5);
    const out = toHtml(inputHTML(item, a, { reveal: "correct" }, I));
    assert.equal((out.match(/is-right/g) || []).length, moves.length, id);
    assert.ok(!out.includes("is-wrong"));
  }
});
