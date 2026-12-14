// Language Worlds (lp/assets/worlds/): the pure rules behind the 3D activities. The views only draw what these
// functions return, so every claim a world makes about a student's language is proven here, on synthetic drafts and on
// every authored sample answer in the practice data.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { sentencesIn } from "../../lp/assets/language-lens.js";
import {
  buildArchitecture,
  compareBuilds,
  excerpt,
  LAYOUTS,
  summarize,
  tourStops,
} from "../../lp/assets/worlds/architect-model.js";
import {
  heardBy,
  linesBy,
  PROPS,
  propFor,
  roomModel,
  seats,
} from "../../lp/assets/worlds/room-model.js";
import { loadData } from "./site/data.mjs";
import { castOf } from "./site/listen-cast.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const data = loadData(ROOT);
const part = (a, id) => a.parts.find((p) => p.id === id);
const state = (a, id) => part(a, id).state;

test("the models send, store and draw nothing", () => {
  for (const f of ["architect-model.js", "room-model.js"]) {
    const src = readFileSync(path.join(ROOT, "lp/assets/worlds", f), "utf8");
    assert.doesNotMatch(
      src,
      /fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|document\./,
      f,
    );
  }
});

test("a decimal point is not the end of a sentence", () => {
  assert.deepEqual(sentencesIn("Plan A sells bars at $1.50 each. Plan B earns $210."), [
    "Plan A sells bars at $1.50 each.",
    "Plan B earns $210.",
  ]);
});

test("each Key Language Use builds its own structure, and an unknown one falls back to Inform", () => {
  assert.deepEqual(LAYOUTS, {
    Argue: "bridge",
    Explain: "gears",
    Inform: "tower",
    Narrate: "trail",
  });
  assert.equal(buildArchitecture("Hi there.", { klu: "Describe" }).layout, "tower");
  assert.equal(buildArchitecture("", { klu: "Argue" }).sentences.length, 0);
});

test("the same draft always builds the same thing", () => {
  const t =
    "I think we should plant a garden because it gives us food. For example, 20 students can share it.";
  assert.deepEqual(buildArchitecture(t, { klu: "Argue" }), buildArchitecture(t, { klu: "Argue" }));
});

test("Argue: claim tower, pillars, stones, planks, the other side answered, and a closing tower", () => {
  const a = buildArchitecture(
    "I think our class should choose Plan B. It earns $210 in profit. It is fun for everyone. " +
      "Some people say the car wash is hard work. However, we can work in teams. " +
      "Also, sunny days bring more cars. For these reasons, Plan B is the best choice.",
    { klu: "Argue", glossary: ["profit"] },
  );
  assert.equal(a.layout, "bridge");
  assert.equal(a.claim.sentence, 0);
  assert.equal(a.close.sentence, 6);
  assert.deepEqual(
    a.spans.map((s) => [s.sentence, s.kind]),
    [
      [1, "stone"], // a number
      [2, "plank"], // no reason or example word
      [4, "pillar"], // "however" answers the other side; it is still part of the deck
      [5, "pillar"], // "also" gives another reason
    ],
  );
  assert.deepEqual(a.counters, [{ sentence: 3, answered: true, inside: false }]);
  assert.equal(state(a, "wind"), "built");
  assert.deepEqual(a.terms.used, ["profit"]);
});

test("Argue: the other side left unanswered is open, and missing towers are ghosts", () => {
  const a = buildArchitecture("Some people think the car wash is better. It is outside.", {
    klu: "Argue",
  });
  assert.equal(a.claim, null);
  assert.equal(state(a, "claim"), "ghost");
  assert.equal(state(a, "close"), "ghost");
  assert.equal(state(a, "wind"), "open");
  const inside = buildArchitecture("Although Plan A sells more bars, Plan B earns more money.", {
    klu: "Argue",
  });
  assert.deepEqual(inside.counters, [{ sentence: 0, answered: true, inside: true }]);
  assert.equal(
    inside.spans[0].sentence,
    0,
    "a concession that answers itself also carries the argument",
  );
});

test("Inform: the first sentence is the foundation, a closing sentence that points back is the roof", () => {
  const a = buildArchitecture(
    "Rivers helped early cities grow. Farmers used river water for crops. For example, Egypt grew wheat. " +
      "Without these rivers, early cities could not have grown.",
    { klu: "Inform" },
  );
  assert.equal(a.layout, "tower");
  assert.equal(a.base.sentence, 0);
  assert.equal(a.roof.sentence, 3);
  assert.deepEqual(
    a.floors.map((f) => [f.sentence, f.balcony]),
    [
      [1, false],
      [2, true],
    ],
  );
  const open = buildArchitecture("Rivers helped cities. Farmers used water. Boats moved goods.", {
    klu: "Inform",
  });
  assert.equal(state(open, "roof"), "ghost");
  assert.equal(state(open, "balconies"), "none", "an example is a choice, not a missing part");
});

test("Explain: a cause or order word meshes a gear with the one before it", () => {
  const a = buildArchitecture(
    "Ice melts in the sun. Then it turns into water. The water is warm because the sun heats it. Clouds form.",
    { klu: "Explain" },
  );
  assert.equal(a.layout, "gears");
  assert.deepEqual(
    a.gears.map((g) => g.meshed),
    [false, true, true, false],
  );
  assert.equal(a.links, 2);
  assert.equal(a.lit, true, "two links that join at least half of the steps light the lamp");
  const loose = buildArchitecture("Ice is cold. Water is wet. Clouds are white.", {
    klu: "Explain",
  });
  assert.equal(state(loose, "links"), "ghost");
  assert.equal(state(loose, "lamp"), "ghost");
});

test("Narrate: order words are signposts and an ending or a feeling lights the house", () => {
  const a = buildArchitecture(
    'First, I saw a kite in the tree. Next, I asked my dad for help. He said, "Get the ladder." Finally, I felt proud.',
    { klu: "Narrate" },
  );
  assert.equal(a.layout, "trail");
  assert.deepEqual(
    a.stones.map((s) => s.sign),
    ["first", "next", "", "finally"],
  );
  assert.equal(a.stones[2].bubble, true);
  assert.equal(a.stones[3].lantern, true);
  assert.equal(a.home.sentence, 3);
  const short = buildArchitecture("I saw a kite. It was red.", { klu: "Narrate" });
  assert.equal(state(short, "signs"), "ghost");
  assert.equal(state(short, "home"), "ghost");
});

test("since-your-last-change counts and the tour follow the draft", () => {
  const before = summarize(
    buildArchitecture("I think we should plant a garden.", { klu: "Argue" }),
  );
  const draft = "I think we should plant a garden. It gives 30 students fresh food.";
  const after = summarize(buildArchitecture(draft, { klu: "Argue" }));
  assert.deepEqual(compareBuilds(before, after), [
    { id: "pillars", delta: 1 },
    { id: "stones", delta: 1 },
  ]);
  assert.deepEqual(compareBuilds(null, after), []);
  assert.deepEqual(tourStops(buildArchitecture(draft, { klu: "Argue" })), [
    { part: "claim", sentence: 0 },
    { part: "pillars", sentence: 1 },
  ]);
  assert.equal(
    excerpt("one two three four five six seven eight nine ten"),
    "one two three four five six seven eight…",
  );
});

test("on every authored writing task, the strongest sample builds the core structure and builds more than the first", () => {
  const writing = data.practice.filter((s) => s.domain === "writing");
  assert.ok(writing.length >= 9);
  const core = {
    bridge: ["claim", "pillars"],
    tower: ["base", "floors"],
    gears: ["links"],
    trail: ["signs", "home"],
  };
  let checked = 0;
  for (const set of writing)
    for (const task of set.tasks) {
      const gl = (set.glossary || []).map((g) => g.term);
      const byLevel = [...task.models].sort((x, y) => x.level - y.level);
      const top = buildArchitecture(byLevel.at(-1).text, { klu: task.klu, glossary: gl });
      const low = buildArchitecture(byLevel[0].text, { klu: task.klu, glossary: gl });
      for (const id of core[top.layout])
        assert.notEqual(state(top, id), "ghost", `${set.id} ${task.id}: top sample has no ${id}`);
      const built = (a) => a.parts.filter((p) => p.state === "built").length;
      assert.ok(
        built(top) >= built(low),
        `${set.id} ${task.id}: top sample builds less than the first`,
      );
      checked++;
    }
  assert.ok(checked >= 18, `checked ${checked} tasks`);
});

test("Listening Room: every listening set gets its own centrepiece, seats that do not overlap, and every line", () => {
  const listening = data.practice.filter((s) => s.domain === "listening");
  assert.ok(listening.length >= 9);
  const props = new Set();
  for (const set of listening) {
    const cast = castOf(set.script.lines);
    const room = roomModel({
      script: set.script.lines,
      cast,
      setting: set.script.setting,
      title: set.script.title,
    });
    assert.notEqual(
      room.prop,
      "board",
      `${set.id}: no centrepiece matched "${set.script.setting}"`,
    );
    props.add(room.prop);
    assert.equal(room.seats.length, cast.length);
    for (const [i, a] of room.seats.entries())
      for (const b of room.seats.slice(i + 1))
        assert.ok(
          Math.hypot(a.x - b.x, a.z - b.z) > 1.4,
          `${set.id}: ${a.name} and ${b.name} overlap`,
        );
    const all = Object.values(room.linesBy)
      .flat()
      .sort((x, y) => x - y);
    assert.deepEqual(
      all,
      set.script.lines.map((_, i) => i),
      `${set.id}: a line has no speaker`,
    );
  }
  assert.ok(props.size >= 8, `only ${props.size} different rooms`);
  assert.equal(propFor("A teacher reads a story aloud."), "book");
  assert.equal(propFor("Nothing that matches"), "board");
  assert.ok(PROPS.every((p) => p.id && p.re instanceof RegExp));
});

test("Listening Room: heard lines are listed by speaker as line numbers, never as words", () => {
  const lines = [
    { speaker: "Ms. Kim", text: "Look at the chart." },
    { speaker: "Leo", text: "Ten books." },
    { speaker: "Ms. Kim", text: "Yes." },
  ];
  const cast = [
    { name: "Ms. Kim", role: "adult", n: 0 },
    { name: "Leo", role: "kid", n: 1 },
  ];
  assert.deepEqual(linesBy(lines, cast), { 0: [0, 2], 1: [1] });
  assert.deepEqual(heardBy(new Set([2, 1]), lines, cast), { 0: [3], 1: [2] });
  assert.deepEqual(heardBy(new Set(), lines, cast), { 0: [], 1: [] });
  assert.equal(seats([]).length, 0);
});
