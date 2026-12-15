#!/usr/bin/env node
// The Artwork You Can't See (access-practice-lab/src/art-museum/curator-*.js, raised-drawing.js): evidence, drawing,
// follow-up, typed-word reading, labels and saved state. Pure logic; the browser walk is art-museum-curator-e2e.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import {
  CURATOR_ACTIVITIES,
  CURATOR_ARTWORKS,
  CURATOR_TITLES,
  creditLine,
  curatorActivity,
  leadFor,
  transferFor,
} from "../access-practice-lab/src/art-museum/curator-catalog.js";
import { CURATOR_WORKS, SECONDS } from "../access-practice-lab/src/art-museum/curator-data.js";
import {
  changed,
  cleanSlots,
  describe,
  followUp,
  heardFrom,
  labelMissing,
  labelParts,
  missingFirst,
  planFor,
  RELS,
  readBack,
  sizeFit,
  validateCuratorWork,
  verdicts,
  visitorTakes,
} from "../access-practice-lab/src/art-museum/curator-model.js";
import {
  cleanCurator,
  curatorWork,
  emptyWork,
  isStarted,
  withCurator,
} from "../access-practice-lab/src/art-museum/curator-state.js";
import { badgesFor, journalText } from "../access-practice-lab/src/art-museum/lab-model.js";
import { workOf as masterOf } from "../access-practice-lab/src/art-museum/masters-model.js";
import {
  artworkOf,
  cleanProgress,
  GRADE_BANDS,
} from "../access-practice-lab/src/art-museum/model.js";
import { drawingSVG, layout } from "../access-practice-lab/src/art-museum/raised-drawing.js";

const WAVE = CURATOR_WORKS["hokusai-wave"];
const slots = (o, work = WAVE, band = "6-8") => cleanSlots(work, band, o);
const SPEC = { a: "mountain", rel: "behind", b: "boats", size: "smaller", vs: "wave" };

test("every artwork has complete, bilingual evidence, and the check catches a hole", () => {
  for (const a of CURATOR_ARTWORKS) {
    const w = CURATOR_WORKS[a.id];
    assert.deepEqual(validateCuratorWork(w), [], a.id);
    for (const id of w.seconds)
      assert.ok(SECONDS[id] && CURATOR_TITLES[id], `${a.id} second ${id}`);
  }
  const broken = structuredClone(WAVE);
  delete broken.pairs["mountain|boats"];
  broken.details[0].say.es = "";
  assert.equal(validateCuratorWork(broken).length, 2);
});

test("titles, makers and dates equal the gallery's own records, and every credit names its source", () => {
  for (const [id, t] of Object.entries(CURATOR_TITLES)) {
    const m = masterOf(id);
    if (m) {
      for (const k of ["title", "year", "medium"])
        assert.deepEqual({ ...t[k] }, { ...m[k] }, `${id}.${k}`);
      assert.equal(t.artist, m.artist);
      assert.ok(creditLine(id).includes(m.credit.source) && creditLine(id).includes(m.artist), id);
      if (t.w) assert.deepEqual([t.w, t.h], [m.w, m.h]);
    } else {
      const own = GRADE_BANDS.map((b) => artworkOf(b, id)).find(Boolean);
      assert.deepEqual({ ...t.title }, { ...own.title }, id);
      assert.match(creditLine(id), /Original art made for the Art Museum Tour/);
    }
  }
});

test("every band has a lead artwork and an unfamiliar one, with stable activity ids and links", () => {
  for (const b of GRADE_BANDS) assert.notEqual(leadFor(b), transferFor(b));
  assert.equal(leadFor("6-8"), "hokusai-wave");
  assert.equal(
    CURATOR_WORKS[leadFor("K")].image,
    undefined,
    "K and Grade 1 start with an original scene",
  );
  const act = curatorActivity("art-museum-curator:hokusai-wave");
  assert.equal(
    act.learnerHref("6-8"),
    "/access-practice-lab/art-museum/curator/hokusai-wave?grades=6-8",
  );
  assert.equal(act.teachHref(), "/access-practice-lab/art-museum/teach/hokusai-wave");
  assert.equal(new Set(CURATOR_ACTIVITIES.map((a) => a.id)).size, CURATOR_ACTIVITIES.length);
});

test("neutral descriptions carry the evidence without naming the answer's position word", () => {
  for (const w of Object.values(CURATOR_WORKS))
    for (const d of w.details)
      assert.ok(
        !/\b(behind|in front of|beside)\b/i.test(d.say.en),
        `${w.id}.${d.id} gives the relationship away`,
      );
  // The overlap the "behind" answer rests on is stated in words for both parts.
  assert.match(WAVE.details.find((d) => d.id === "mountain").say.en, /covers part/);
  assert.match(WAVE.details.find((d) => d.id === "boats").say.en, /crosses over/);
});

test("the drawing follows every choice: place, size, position, shape and comparison all change it", () => {
  const base = slots({ a: "mountain", rel: "behind", b: "boats" });
  const svg = (o) => drawingSVG(WAVE, slots({ ...base, ...o }));
  const all = [
    svg({}),
    svg({ rel: "front" }),
    svg({ rel: "beside" }),
    svg({ rel: "above" }),
    svg({ rel: "below" }),
    svg({ size: "smaller" }),
    svg({ size: "bigger" }),
    svg({ size: "smaller", vs: "wave" }),
    svg({ look: "yes" }),
    svg({ at: "left" }),
    svg({ at: "right" }),
  ];
  assert.equal(new Set(all).size, all.length);
  const at = (s) =>
    Object.fromEntries(layout(WAVE, slots(s)).map((o, i) => [o.id, { ...o, z: i }]));
  const behind = at({ a: "mountain", rel: "behind", b: "boats" });
  assert.ok(
    behind.mountain.z < behind.boats.z && behind.mountain.y + behind.mountain.h > behind.boats.y,
    "boats cover part of it",
  );
  const front = at({ a: "mountain", rel: "front", b: "boats" });
  assert.ok(front.mountain.z > front.boats.z);
  const beside = at({ a: "mountain", rel: "beside", b: "boats" });
  assert.ok(beside.mountain.x > beside.boats.x + beside.boats.w, "a space between them");
  const spec = at(SPEC);
  assert.ok(spec.wave.guess, "the wave's place was not given, so it is dashed");
  assert.ok(spec.wave.w * spec.wave.h > 2.5 * spec.mountain.w * spec.mountain.h);
});

test("every possible drawing fits the film, and unknown choices cannot break it", () => {
  for (const w of Object.values(CURATOR_WORKS))
    for (const a of w.details)
      for (const b of w.details)
        for (const rel of Object.keys(RELS))
          for (const size of ["", "smaller", "same", "bigger"])
            for (const at of ["", "left", "right"]) {
              const s = cleanSlots(w, "6-8", { a: a.id, b: b.id, rel, size, at, look: "yes" });
              for (const o of layout(w, s))
                assert.ok(
                  o.x >= 0 && o.y >= 0 && o.x + o.w <= 360.1 && o.y + o.h <= 240.1,
                  `${w.id} ${a.id} ${rel} ${b.id}`,
                );
            }
  assert.deepEqual(layout(WAVE, slots({ a: "dragon", rel: "near", b: "boats" })), []);
});

test("the spec's sentence is written as a person would say it, in both languages", () => {
  const d = describe(WAVE, slots(SPEC));
  assert.equal(d.en, "The mountain is behind the boats and looks smaller than the wave.");
  assert.equal(d.es, "La montaña está detrás de las barcas y se ve más pequeña que la ola.");
  assert.equal(
    describe(
      CURATOR_WORKS["homer-whip"],
      slots({ a: "boys", rel: "front", b: "school" }, CURATOR_WORKS["homer-whip"]),
    ).es,
    "Los niños están delante del edificio rojo.",
  );
});

test("the visitor's one question depends on the choices", () => {
  const ask = (o) => followUp(WAVE, "6-8", slots(o));
  const beside = ask({ ...SPEC, rel: "beside" });
  assert.equal(beside.slot, "rel");
  assert.equal(
    beside.q.en,
    "Is the mountain behind the boats or beside them? I could draw it both ways.",
  );
  assert.equal(ask({ ...SPEC, rel: "front" }).why, "differs");
  assert.equal(ask({ ...SPEC, size: "bigger" }).slot, "size");
  assert.equal(ask(SPEC).slot, "because");
  assert.equal(ask({ ...SPEC, because: "cover" }).slot, "look");
  assert.equal(ask({ ...SPEC, because: "cover", look: "yes", at: "right" }).why, "ready");
  assert.equal(ask({ ...SPEC, because: "cover", look: "yes", at: "left" }).slot, "at");
});

test("several accurate descriptions are accepted, and nothing depends on length or wording", () => {
  const good = [
    SPEC,
    { a: "mountain", rel: "below", b: "wave", size: "smaller" },
    { a: "boats", rel: "front", b: "mountain", size: "bigger" },
    { a: "wave", rel: "above", b: "people", size: "bigger" },
    { a: "people", rel: "below", b: "foam", size: "smaller" },
  ];
  for (const g of good) {
    const v = verdicts(WAVE, slots(g));
    assert.equal(v.rel, "clear", JSON.stringify(g));
    assert.equal(v.size, "clear", JSON.stringify(g));
  }
  assert.equal(
    sizeFit(WAVE, "boats", "smaller", "foam"),
    "clear",
    "close sizes accept every answer",
  );
  assert.equal(sizeFit(WAVE, "boats", "bigger", "foam"), "clear");
  assert.match(
    visitorTakes(WAVE, slots({ ...SPEC, rel: "front" })).en,
    /does not match the evidence yet/,
  );
});

test("typed words only propose choices, and unclear ones are marked for the learner", () => {
  const hear = (t, band = "6-8") => heardFrom(WAVE, band, t);
  assert.deepEqual(hear("The mountian is behind the boats and looks smaller than the wave"), {
    slots: { rel: "behind", a: "mountain", b: "boats", size: "smaller", vs: "wave" },
    unsure: [],
    heard: 5,
  });
  const es = hear("La montaña está detrás de las barcas y es más pequeña");
  assert.deepEqual(
    [es.slots.a, es.slots.rel, es.slots.b, es.slots.size],
    ["mountain", "behind", "boats", "smaller"],
  );
  assert.deepEqual(hear("Behind the boats there is a small mountain").unsure, ["a", "b", "size"]);
  assert.ok(hear("The mountain is not beside the boats, it is behind").unsure.includes("rel"));
  assert.ok(hear("mountain and boats").unsure.includes("rel"));
  assert.equal(hear("I like pizza").heard, 0);
  assert.equal(
    heardFrom(CURATOR_WORKS["k-farm"], "K", "the cow is behind the barn").slots.rel,
    undefined,
    "K does not offer behind",
  );
});

test("the drawing is also given in words, and changes are named", () => {
  const words = readBack(WAVE, slots(SPEC))
    .map((x) => x.en)
    .join(" ");
  assert.match(words, /boats are in front\. Part of the mountain is hidden\./);
  assert.match(words, /drawn smaller than the wave/);
  assert.deepEqual(
    changed(slots({ ...SPEC, rel: "beside" }), slots({ ...SPEC, look: "yes" })).map((x) => x.en),
    ["the position", "the shape"],
  );
  for (const w of Object.values(CURATOR_WORKS))
    for (const a of w.details)
      for (const b of w.details) {
        if (a === b) continue;
        for (const rel of Object.keys(RELS))
          for (const size of ["smaller", "same", "bigger"]) {
            const s = cleanSlots(w, "6-8", {
              a: a.id,
              rel,
              b: b.id,
              size,
              look: "yes",
              at: "left",
              because: "cover",
            });
            const text = JSON.stringify([describe(w, s), followUp(w, "6-8", s), readBack(w, s)]);
            assert.ok(!/undefined|___|\bde el\b|null\b.*null/.test(text), text);
          }
      }
});

test("each band asks for its own thinking, and support never changes it", () => {
  assert.deepEqual(planFor("K").rels, ["above", "below", "beside"]);
  assert.deepEqual(missingFirst("K", slots({ a: "wave" }, WAVE, "K")), ["rel", "b"]);
  assert.ok(planFor("2-3").more.includes("because"));
  const l = { ...emptyWork().label };
  assert.deepEqual(labelMissing("K", l), ["pair", "both"]);
  assert.deepEqual(labelMissing("2-3", l), ["pair", "link"]);
  assert.deepEqual(labelMissing("3-5", l), ["pair", "same", "different"]);
  assert.deepEqual(labelMissing("6-8", l), ["pair", "observe", "interpret", "link"]);
  assert.deepEqual(
    labelMissing("6-8", { ...l, pair: "monet-bridge", observe: "x", interpret: "y", link: "z" }),
    [],
    "any words count",
  );
});

test("saved work: older progress reads unchanged, edited storage is cleaned, the label reaches the journal", () => {
  const old = cleanProgress("6-8", {
    tier: 1,
    tasks: {},
    lab: { exhibit: { done: { calm: { picks: [], text: "mine" } } } },
  });
  assert.equal(old.tier, 1);
  assert.equal(old.lab.exhibit.done.calm.text, "mine");
  assert.deepEqual(old.lab.curator, { last: "", works: {}, home: { text: "", changed: "" } });
  assert.equal(isStarted(curatorWork(old, "hokusai-wave")), false);
  const bad = cleanCurator({
    last: "x",
    works: {
      "hokusai-wave": {
        step: "nope",
        seen: ["wave", 3, "<b>"],
        now: { a: "<script>" },
        label: { pair: 4, link: "a".repeat(900) },
      },
      "../x": {},
    },
  });
  assert.deepEqual(Object.keys(bad.works), ["hokusai-wave"]);
  assert.equal(bad.works["hokusai-wave"].now.a, "");
  assert.equal(bad.works["hokusai-wave"].label.link.length, 600);
  const s = slots(SPEC);
  const label = {
    ...emptyWork().label,
    pair: "monet-bridge",
    observe: "I see a mountain.",
    interpret: "It feels calm.",
    link: "Both have water.",
    done: true,
    card: `I see a mountain.\n${creditLine("hokusai-wave")}`,
  };
  const p = cleanProgress(
    "6-8",
    JSON.parse(JSON.stringify(withCurator(old, "hokusai-wave", { drawn: s, first: s, label }))),
  );
  assert.deepEqual(
    labelParts(WAVE, "6-8", curatorWork(p, "hokusai-wave")).map((x) => x.id),
    ["observe", "interpret", "link"],
  );
  const text = journalText("6-8", p);
  assert.ok(
    text.includes("I see a mountain.") && text.includes("commons.wikimedia.org"),
    "the journal export carries the artwork credit",
  );
  assert.ok(badgesFor("6-8", p).find((b) => b.id === "curator").earned);
});
