// Skill-room studio layer: the pure rules in access-practice-lab/src/room/studio.js and the static diorama markup.
import assert from "node:assert/strict";
import test from "node:test";

const S = await import("../access-practice-lab/src/room/studio.js");
const { dioramaMarkup } = await import("../access-practice-lab/src/room/diorama.js");

const acts = [
  { id: "a", title: "Alpha", time: "8 min" },
  { id: "b", title: "Beta", time: "5 min" },
  { id: "c", title: "Gamma", time: "3 min" },
  { id: "d", title: "Alpha", time: "2 min" },
];
const doneOf = (...ids) => {
  const set = new Set(ids);
  return (id) => set.has(id);
};

test("minutes parse from time labels; unknown sorts last", () => {
  assert.equal(S.minutesOf("5 min"), 5);
  assert.equal(S.minutesOf("6-8 min"), 6);
  assert.equal(S.minutesOf(undefined), Number.POSITIVE_INFINITY);
});

test("warm-up is the shortest open activity, never the main one or a same-title twin", () => {
  const w = S.pickWarmUp(acts, doneOf(), "a");
  assert.equal(w.activity.id, "c");
  assert.equal(w.review, false);
  assert.equal(S.pickWarmUp(acts, doneOf("c"), "a").activity.id, "b");
  const review = S.pickWarmUp(acts, doneOf("a", "b", "c", "d"), "a");
  assert.equal(review.review, true);
  assert.notEqual(review.activity.title, "Alpha");
  assert.equal(S.pickWarmUp([acts[0]], doneOf(), "a"), null);
});

test("path today has at most three steps in order, using real activities and the stretch link", () => {
  const withLab = S.pathToday({ list: acts, isDone: doneOf(), main: acts[0], stretch: "/lab" });
  assert.deepEqual(
    withLab.map((s) => s.kind),
    ["warm", "main", "stretch"],
  );
  assert.equal(withLab[2].href, "/lab");
  const noLab = S.pathToday({ list: acts, isDone: doneOf(), main: acts[0] });
  assert.equal(noLab.length, 3);
  assert.ok(!["a", "c"].includes(noLab[2].activity.id), "stretch is a different activity");
  const allDone = S.pathToday({ list: acts, isDone: doneOf("a", "b", "c", "d"), main: acts[0] });
  assert.ok(
    allDone.length <= 3 && allDone.every((s) => s.kind !== "stretch" || s.href || s.activity),
  );
  assert.equal(allDone.find((s) => s.kind === "main").done, true);
  assert.deepEqual(S.pathToday({ list: [], isDone: doneOf(), main: null }), []);
});

test("compass lists available studios in quest order with a connection line for each hop", () => {
  const tiles = S.compassTiles("Reading", [
    "Writing",
    "Reading",
    "Listening",
    "Speaking",
    "Model-Test",
  ]);
  assert.deepEqual(
    tiles.map((t) => t.domain),
    ["Listening", "Speaking", "Reading", "Writing"],
  );
  assert.equal(tiles.filter((t) => t.current).length, 1);
  for (const t of tiles.filter((x) => !x.current)) {
    assert.equal(t.why.length, 2, `${t.domain}: en + es`);
    assert.ok(t.why.every((line) => line.length > 10));
  }
  assert.deepEqual(
    S.compassTiles("Listening", ["Listening", "Reading"]).map((t) => t.domain),
    ["Listening", "Reading"],
  );
});

test("every connection line is authored in English and Spanish", () => {
  for (const [from, to] of Object.entries(S.CONNECTIONS)) {
    assert.deepEqual(Object.keys(to).sort(), S.STUDIO_ORDER.filter((d) => d !== from).sort());
    for (const [en, es] of Object.values(to)) assert.ok(en && es && en !== es);
  }
});

test("constellation states follow strand progress and stay inside the viewBox", () => {
  const sky = S.constellation([
    { done: 0, total: 4 },
    { done: 2, total: 4 },
    { done: 3, total: 3 },
    { done: 9, total: 2 },
    { done: 0, total: 0 },
  ]);
  assert.deepEqual(
    sky.stars.map((s) => s.state),
    ["open", "started", "full", "full", "open"],
  );
  assert.equal(sky.lit, 3);
  assert.equal(sky.full, 2);
  for (const s of sky.stars) {
    assert.ok(s.x >= 0 && s.x <= sky.width);
    assert.ok(s.y >= 0 && s.y <= sky.height);
  }
});

test("the ring celebrates only a rise seen during this visit", () => {
  const memory = new Map();
  assert.equal(S.ringAdvance(memory, "k", 2), 0, "first sight never celebrates");
  assert.equal(S.ringAdvance(memory, "k", 2), 0);
  assert.equal(S.ringAdvance(memory, "k", 4), 2);
  assert.equal(S.ringAdvance(memory, "k", 1), 0, "cleared progress is not a celebration");
  assert.equal(S.ringAdvance(memory, "other", 5), 0);
});

test("dioramas: one per studio, decorative, palette only, unique gradient ids", () => {
  const banned = /purple|violet|indigo|#8b5cf6|#7c3aed/i;
  for (const d of S.STUDIO_ORDER) {
    const m = dioramaMarkup(d);
    assert.match(m, /^<div class="studio-diorama dio-[a-z]+" aria-hidden="true">/);
    assert.equal((m.match(/class="dio-plane /g) || []).length, 3, `${d}: three planes`);
    assert.doesNotMatch(m, banned);
    const ids = [...m.matchAll(/id="([^"]+)"/g)].map((x) => x[1]);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(
      ids.every((id) => id.startsWith(`dio${d[0]}-`)),
      `${d}: namespaced ids`,
    );
  }
  assert.equal(dioramaMarkup("Model-Test"), "");
});
