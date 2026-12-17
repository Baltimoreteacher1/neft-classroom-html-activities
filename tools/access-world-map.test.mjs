#!/usr/bin/env node
// The student world map and the Road path (access-practice-lab/src/world-map/): every place is a real page with a name in
// both languages, progress words come only from saved records, and no week of the Road is ever closed. Each check that
// could pass by accident has a negative control.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const LAB = new URL("../access-practice-lab/", import.meta.url);
const src = (p) => readFileSync(new URL(`src/${p}`, LAB), "utf8");
const { PLACES, GROUPS, placeHref, placeName, placeOfHref, startPlace } = await import(
  "../access-practice-lab/src/world-map/places.js"
);
const { KEYS, placeProgress, progressWords, savedView } = await import(
  "../access-practice-lab/src/world-map/progress.js"
);
const { THEMES } = await import("../access-practice-lab/src/world-map/layouts.js");
const { ART_IDS, buildingSVG } = await import("../access-practice-lab/src/world-map/buildings.js");
const { sceneSVG, cloudsSVG } = await import("../access-practice-lab/src/world-map/scene.js");
const { inside, sample } = await import("../access-practice-lab/src/world-map/draw.js");
const { roadStates, weekDoneWith } = await import(
  "../access-practice-lab/src/world-map/road-state.js"
);
const { columnsFor, roadLayout } = await import(
  "../access-practice-lab/src/world-map/road-path.js"
);
const { DEST_BY_ID } = await import("../access-practice-lab/src/sitemap.js");

const BANDS = ["3-5", "6-8"];
const main = src("main.js");

test("every place opens a page the lab router knows", () => {
  const known = (seg) => main.includes(`"${seg}"`);
  for (const p of PLACES)
    for (const band of BANDS) {
      const url = new URL(placeHref(p, band), "https://x");
      assert.ok(url.pathname.startsWith("/access-practice-lab/"), p.id);
      assert.ok(known(url.pathname.split("/")[2]), `${p.id}: ${url.pathname}`);
      assert.ok(DEST_BY_ID[p.dest], `${p.id} is a site destination`);
      assert.ok(
        !DEST_BY_ID[p.dest].bands || DEST_BY_ID[p.dest].bands.includes(band),
        `${p.id} has work for ${band}`,
      );
    }
  assert.ok(!known("volcano"), "negative control: an invented place fails");
  assert.match(
    placeHref(
      PLACES.find((p) => p.id === "tests"),
      "3-5",
    ),
    /cluster=4-5$/,
  );
});

test("every place has a name, a line and a group, in English and Spanish, and a drawing", () => {
  const groups = new Set(GROUPS.map(([id]) => id));
  assert.equal(new Set(PLACES.map((p) => p.id)).size, PLACES.length);
  for (const p of PLACES) {
    for (const pair of [placeName(p), p.line])
      assert.ok(pair.length === 2 && pair.every((s) => s.trim() && !s.includes("—")), p.id);
    assert.ok(groups.has(p.group), p.id);
    assert.ok(ART_IDS.includes(p.id), `${p.id} is drawn`);
  }
  assert.equal(ART_IDS.length, PLACES.length);
});

test("both maps place every building once, on land (the ship floats), with room between neighbours", () => {
  for (const band of BANDS)
    for (const shape of ["wide", "tall"]) {
      const L = THEMES[band][shape];
      const ring = sample(L.land, true);
      assert.deepEqual(
        Object.keys(L.at).sort(),
        PLACES.map((p) => p.id).sort(),
        `${band} ${shape}`,
      );
      for (const [id, at] of Object.entries(L.at)) {
        assert.equal(inside(at, ring), id !== "adventure-worlds", `${band} ${shape} ${id}`);
        for (const [other, b] of Object.entries(L.at))
          if (other !== id)
            assert.ok(
              Math.abs(at[0] - b[0]) > 180 || Math.abs(at[1] - b[1]) > 180,
              `${band} ${shape}: ${id} and ${other}`,
            );
      }
    }
});

test("the drawings are well formed, the same on every visit, and carry no script, link or outside address", () => {
  for (const band of BANDS) {
    const T = THEMES[band];
    const { ground, water } = sceneSVG(T, T.wide);
    assert.equal(ground, sceneSVG(T, T.wide).ground);
    for (const svg of [
      ground,
      water,
      cloudsSVG(T.wide),
      ...ART_IDS.map((id) => buildingSVG(id, T.night)),
    ]) {
      assert.ok(!/NaN|undefined|<script|<a |href=|https?:/.test(svg));
      for (const tag of ["g", "svg"])
        assert.equal(
          (svg.match(new RegExp(`<${tag}[ >]`, "g")) || []).length,
          (svg.match(new RegExp(`</${tag}>`, "g")) || []).length,
        );
    }
    assert.ok(ground.length < 170_000, `${band}: ${ground.length}`);
  }
});

test("progress words only repeat what is saved", () => {
  const P = "accessPracticeLab:v1";
  const none = placeProgress("3-5", { cluster: "4-5", read: () => null });
  assert.deepEqual([...new Set(Object.values(none))], [null], "no record, no claim");
  assert.equal(progressWords(null), null);
  const data = {
    [`${P}:games`]: { history: [{ band: "3-5" }, { band: "6-8" }, { band: "3-5" }] },
    [`${P}:puzzle-den`]: { solved: { a: { stars: 2 }, b: { stars: 0 } } },
    [`${P}:city`]: { prog: { a: { indep: 1, supp: 0 }, b: { indep: 0, supp: 0 } } },
    [`${P}:museum:3-5`]: { clue: { completed: ["x", "y"] }, words: {} },
    [`${P}:art-museum:3-5`]: { tasks: { a: { spoke: true }, b: { text: "draft" } } },
    [`${P}:newsroom`]: { stories: { a: {}, b: {} } },
    [`${P}:exhibition`]: {
      bands: { "3-5": { tasks: { listen: { answers: { q: 1 } }, read: {} } } },
    },
    [`${P}:world-missions`]: { "3-5:w:m": { done: 1 }, "6-8:w:m": { done: 1 } },
    [`${P}:quest`]: { prog: { a: { runs: [{}] }, b: { runs: [] } } },
    [`${P}:adventures`]: { w: { "3-5": { m1: { done: true }, m2: { done: false } } } },
    [`${P}:wida:4-5`]: { domains: { listening: { finishedAt: "x" }, reading: { answers: {} } } },
  };
  const got = placeProgress("3-5", {
    cluster: "4-5",
    weeks: 1,
    read: (k) => (data[k] ? JSON.stringify(data[k]) : null),
  });
  const words = Object.fromEntries(
    Object.entries(got).map(([k, v]) => [k, progressWords(v)?.[0] ?? null]),
  );
  assert.deepEqual(words, {
    listening: null,
    reading: null,
    speaking: null,
    writing: null,
    games: "2 done",
    puzzles: "1 done",
    city: "1 done",
    museum: "2 done",
    "art-museum": "1 done",
    newsroom: "2 started",
    exhibition: "Started",
    worlds: "1 done",
    quest: "1 done",
    "adventure-worlds": "1 done",
    tests: "1 done",
    road: "1 week done",
  });
  const broken = placeProgress("3-5", {
    cluster: "4-5",
    read: () => '{"solved":7,"prog":"x","history":null,"tasks":[1],"bands":3,"domains":0}',
  });
  assert.ok(
    Object.values(broken).every((v) => v === null || v.n >= 0),
    "damaged storage never breaks the map",
  );
});

test("each progress key is the one its own page writes", () => {
  const owner = {
    games: "games/state.js",
    puzzles: "views/puzzles.js",
    city: "lang/city.js",
    museum: "views/museum.js",
    "art-museum": "art-museum/model.js",
    newsroom: "views/newsroom.js",
    worlds: "views/worlds.js",
    quest: "quest/state.js",
    "adventure-worlds": "adventures/engine.js",
  };
  for (const [id, file] of Object.entries(owner))
    assert.ok(src(file).includes(`"${KEYS[id]}"`), `${id} in ${file}`);
  assert.ok(
    src("exhibition-state.js").includes(":exhibition`") && src("wida/store.js").includes(":wida:$"),
  );
});

test("Start here follows the open work, then the skill this week has not touched", () => {
  assert.equal(placeOfHref("/access-practice-lab/Reading/A/main-idea?grades=3-5"), "reading");
  assert.equal(
    placeOfHref("/access-practice-lab/citytour"),
    "",
    "a longer name is not the same place",
  );
  assert.equal(
    startPlace({ openHref: "/access-practice-lab/Writing/B", nextSkill: "Reading" }),
    "writing",
  );
  assert.equal(
    startPlace({ openHref: "/access-practice-lab/missions/x", nextSkill: "Reading" }),
    "",
    "open work off the map is not mislabelled",
  );
  assert.equal(startPlace({ nextSkill: "Speaking" }), "speaking");
  assert.equal(startPlace({}), "road");
  assert.equal(savedView(true), "list");
  assert.equal(savedView(false), "map");
});

test("a week of the Road opens by date or when the week before is finished, and none is ever locked", () => {
  const weeks = JSON.parse(readFileSync(new URL("content/road.json", LAB), "utf8"))["3-5"].weeks;
  const states = (o) => roadStates(weeks, o).map((s) => s.state);
  const early = states({ nowN: 1, today: weeks[0].start });
  assert.deepEqual(early, ["now", ...Array(11).fill("ahead")]);
  const worked = states({ nowN: 1, today: weeks[0].start, isDone: (w) => w.n <= 2 });
  assert.deepEqual(worked.slice(0, 4), ["now", "done", "open", "ahead"]);
  assert.ok(
    roadStates(weeks, { nowN: 1, today: weeks[0].start, isDone: (w) => w.n === 1 })[0].done,
    "this week can also be finished",
  );
  assert.deepEqual([...new Set(states({ nowN: 12, today: "2027-06-01" }).slice(0, 11))], ["open"]);
  assert.equal(
    states({ nowN: 6, today: weeks[0].start })[4],
    "open",
    "weeks before the one a teacher set are open",
  );
  const rows = [
    { id: "a", domain: "Reading", level: "A" },
    { id: "b", domain: "Writing", level: "A" },
  ];
  const done = (ids) =>
    weekDoneWith("3-5", rows, () => ({ complete: ids }))({ activities: ["a", "b"] });
  assert.equal(done(["a", "b"]), true);
  assert.equal(done(["a"]), false);
  assert.equal(
    weekDoneWith("3-5", [], () => ({ complete: [] }))({ activities: ["zz"] }),
    false,
    "an empty week is not finished",
  );
  const code = src("world-map/road-path.js");
  assert.ok(!/disabled|aria-disabled|locked/i.test(code));
});

test("the road keeps its stops apart at every width", () => {
  for (const width of [340, 770, 1120]) {
    const L = roadLayout(12, columnsFor(width));
    assert.equal(L.stops.length, 12);
    L.stops.forEach(([x, y], i) => {
      assert.ok(x > 60 && x < L.w - 60 && y > 90 && y < L.h - 60);
      L.stops.slice(i + 1).forEach(([a, b]) => assert.ok(Math.hypot(a - x, b - y) > 110));
    });
  }
});
