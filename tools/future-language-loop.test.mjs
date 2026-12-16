// The listen-loop missions (evidence, message, listener, revision): pure rules, no DOM.
// Proves the acceptance items that do not need a browser: two structured choices give two reactions, revise and defend
// both work, unsupported or stuffed messages cannot advance, a saved play survives a reload, and old saves stay readable.
import assert from "node:assert/strict";
import test from "node:test";
import { missionById } from "../access-practice-lab/src/future-language/catalog.js";
import { auditLoop, validateLoop } from "../access-practice-lab/src/future-language/loop-audit.js";
import {
  act,
  compare,
  listen,
  messageText,
  newPlay,
  planTotal,
  reactionTo,
  readPlay,
  runSteps,
  unitsLeft,
} from "../access-practice-lab/src/future-language/loop-engine.js";
import { GARDEN } from "../access-practice-lab/src/future-language/loop-garden.js";
import { HEAT_COUNCIL } from "../access-practice-lab/src/future-language/loop-heat-council.js";
import {
  LIBRARY_HOURS,
  QUICK_HEAT,
} from "../access-practice-lab/src/future-language/loop-quick.js";
import { ROBOT_LAB } from "../access-practice-lab/src/future-language/loop-robot.js";
import { missionMinutes } from "../access-practice-lab/src/future-language/mission-time.js";
import {
  buildLearnerProfile,
  isFinished,
  recommendedSupportTier,
  recordEvidence,
} from "../access-practice-lab/src/future-language/state.js";

const SPECS = [QUICK_HEAT, LIBRARY_HOURS, HEAT_COUNCIL, ROBOT_LAB, GARDEN];
const play = (spec, moves, from = newPlay(spec)) => moves.reduce((p, m) => act(spec, p, m), from);
const pick = (part, id) => ({ type: "pick", part, id });
const send = { type: "send" };

const ACCESS_GAP = [
  { type: "plan", plan: { centers: 4, trees: 6 } },
  pick("claim", "now"),
  pick("fact", "a-calls"),
  pick("reason", "r-wait"),
];
const WITH_RIDES = [
  { type: "plan", plan: { centers: 3, rides: 2, roofs: 3, trees: 2 } },
  pick("claim", "reach"),
  pick("fact", "a-reach"),
  pick("reason", "r-walk"),
];

test("every loop mission is valid and every sendable plan gets an answer and a way forward", () => {
  for (const spec of SPECS) {
    assert.deepEqual(validateLoop(spec), [], spec.id);
    const audit = auditLoop(spec);
    assert.equal(audit.unanswered.length, 0, `${spec.id}: unanswered`);
    assert.equal(audit.noWayForward.length, 0, `${spec.id}: dead ends`);
    assert.deepEqual(audit.unusedBranches, [], spec.id);
  }
});

test("council budget adds up to the mission's fictional $2 million and no plan can overspend", () => {
  const { units, unitValue, presets } = HEAT_COUNCIL.budget;
  assert.equal(units * unitValue, 2_000_000);
  for (const p of presets) assert.equal(planTotal(p.plan), units, p.id);
  const full = play(HEAT_COUNCIL, [{ type: "plan", plan: presets[0].plan }]);
  assert.equal(unitsLeft(HEAT_COUNCIL, full.now.plan), 0);
  assert.equal(act(HEAT_COUNCIL, full, { type: "units", lever: "rides", by: 1 }), full);
  assert.equal(act(HEAT_COUNCIL, full, { type: "plan", plan: { trees: 11 } }), full);
});

test("two different structured choices give two different reactions and two different maps", () => {
  const a = play(HEAT_COUNCIL, [...ACCESS_GAP, send]);
  const b = play(HEAT_COUNCIL, [...WITH_RIDES, send]);
  const [ra, rb] = [reactionTo(HEAT_COUNCIL, a), reactionTo(HEAT_COUNCIL, b)];
  assert.equal(ra.status, "heard");
  assert.equal(rb.status, "heard");
  assert.notEqual(ra.branch, rb.branch);
  assert.notEqual(ra.ask.en, rb.ask.en);
  assert.equal(ra.branch, "p-access", "seats without rides raises the access question");
  assert.match(ra.ask.en, /Kiln Row/);
  assert.ok(compare(HEAT_COUNCIL, a.first, b.first).features.length > 0);
});

test("the two council listeners hear the same plan differently", () => {
  const rest = [...ACCESS_GAP, send];
  const patel = play(HEAT_COUNCIL, rest);
  const jordan = play(HEAT_COUNCIL, [pick("listener", "jordan"), ...rest]);
  assert.notEqual(reactionTo(HEAT_COUNCIL, patel).branch, reactionTo(HEAT_COUNCIL, jordan).branch);
});

test("words, length and keywords never unlock a message", () => {
  const stuffing =
    "evidence because 30% transit equity priority hottest blocks Dr. Patel bus ".repeat(40);
  const empty = play(HEAT_COUNCIL, [{ type: "words", text: stuffing }, send]);
  assert.equal(empty.first, null);
  assert.equal(listen(HEAT_COUNCIL, empty.now, {}).status, "incomplete");
  for (const [part, id] of [
    ["fact", "a-parking"],
    ["reason", "r-like"],
  ]) {
    const weak = [...WITH_RIDES, pick(part, id)];
    const plain = play(HEAT_COUNCIL, [...weak, send]);
    const stuffed = play(HEAT_COUNCIL, [...weak, { type: "words", text: stuffing }, send]);
    assert.equal(plain.first, null, `${id} cannot advance`);
    assert.equal(stuffed.first, null, `${id} cannot advance with stuffing`);
    assert.equal(stuffed.held, plain.held);
  }
  const good = play(HEAT_COUNCIL, [...WITH_RIDES, send]);
  const wordy = play(HEAT_COUNCIL, [
    ...WITH_RIDES,
    { type: "words", text: "yo think bus gud" },
    send,
  ]);
  assert.equal(reactionTo(HEAT_COUNCIL, wordy).branch, reactionTo(HEAT_COUNCIL, good).branch);
});

const REVISE = [
  { type: "update" },
  pick("fact", "n-bus"),
  pick("decision", "revise"),
  { type: "plan", plan: { centers: 4, rides: 2, trees: 4 } },
  pick("claim", "reach"),
  pick("reason", "r-walk"),
  pick("why", "w-way"),
  send,
];

test("revising changes the map and keeps the first attempt; undo loses nothing", () => {
  const first = play(HEAT_COUNCIL, [...ACCESS_GAP, send]);
  const second = play(HEAT_COUNCIL, REVISE, first);
  assert.ok(second.second, `held: ${second.held}`);
  assert.deepEqual(second.first, first.first);
  assert.equal(reactionTo(HEAT_COUNCIL, second).branch, "s-way");
  const diff = compare(HEAT_COUNCIL, second.first, second.second);
  assert.ok(diff.features.length > 0);
  const undone = act(HEAT_COUNCIL, second, { type: "undo" });
  assert.equal(undone.second, null);
  assert.deepEqual(undone.first, first.first);
  assert.deepEqual(undone.earlier, [second.second]);
});

test("defending works, and keeps the plan exactly as sent", () => {
  const first = play(HEAT_COUNCIL, [...WITH_RIDES, send]);
  const kept = play(
    HEAT_COUNCIL,
    [
      { type: "update" },
      pick("fact", "n-bus"),
      pick("decision", "defend"),
      pick("why", "d-reach"),
      send,
    ],
    first,
  );
  assert.ok(kept.second, `held: ${kept.held}`);
  assert.deepEqual(kept.second.plan, first.first.plan);
  assert.equal(reactionTo(HEAT_COUNCIL, kept).branch, "s-keep-way");
});

test("round two needs the new evidence, and a revision that changes nothing is held", () => {
  const first = play(HEAT_COUNCIL, [...WITH_RIDES, send]);
  const old = play(
    HEAT_COUNCIL,
    [
      { type: "update" },
      pick("fact", "a-reach"),
      pick("decision", "defend"),
      pick("why", "d-reach"),
      send,
    ],
    first,
  );
  assert.equal(old.second, null);
  const same = play(
    HEAT_COUNCIL,
    [
      { type: "update" },
      pick("fact", "n-bus"),
      pick("decision", "revise"),
      pick("why", "w-way"),
      send,
    ],
    first,
  );
  assert.equal(same.second, null);
});

test("quick mission: every choice has a fact that fits, and all three can be kept or changed", () => {
  const fits = { seats: "q-full", shuttle: "q-walk", shade: "q-shade" };
  const why = { seats: "k-more", shuttle: "k-ride", shade: "k-years" };
  const asks = new Set();
  for (const id of Object.keys(fits)) {
    const first = play(QUICK_HEAT, [
      { type: "plan", plan: { [id]: 1 } },
      pick("fact", fits[id]),
      send,
    ]);
    assert.ok(first.first, id);
    asks.add(reactionTo(QUICK_HEAT, first).ask.en);
    const kept = play(
      QUICK_HEAT,
      [{ type: "update" }, pick("decision", "defend"), pick("why", why[id]), send],
      first,
    );
    assert.equal(reactionTo(QUICK_HEAT, kept).branch, "q-kept", id);
    const other = id === "shuttle" ? "seats" : "shuttle";
    const moved = play(
      QUICK_HEAT,
      [
        { type: "update" },
        pick("decision", "revise"),
        { type: "plan", plan: { [other]: 1 } },
        pick("fact", fits[other]),
        send,
      ],
      first,
    );
    assert.ok(moved.second, `${id} to ${other}: ${moved.held}`);
  }
  assert.equal(asks.size, 3);
});

test("a saved play reads back the same, and damaged or unknown saves fall back safely", () => {
  const done = play(HEAT_COUNCIL, REVISE, play(HEAT_COUNCIL, [...ACCESS_GAP, send]));
  assert.deepEqual(readPlay(HEAT_COUNCIL, JSON.parse(JSON.stringify(done))), done);
  for (const raw of [undefined, null, "x", {}, { v: 99 }, { v: 1, now: 3, stage: "brief" }])
    assert.equal(readPlay(HEAT_COUNCIL, raw).first, null);
  const odd = JSON.parse(JSON.stringify(done));
  odd.first.fact = "gone-in-a-later-revision";
  const back = readPlay(HEAT_COUNCIL, odd);
  assert.equal(back.first, null);
  assert.equal(back.stage, "message");
  const over = JSON.parse(JSON.stringify(done));
  over.now.plan.trees = 99;
  assert.equal(planTotal(readPlay(HEAT_COUNCIL, over).now.plan), 0);
});

test("the mission keeps its id and the message reads as plain text in both languages", () => {
  assert.equal(missionById(HEAT_COUNCIL.missionId)?.id, "c68-heat-action-council");
  const p = play(HEAT_COUNCIL, [...WITH_RIDES, send]);
  assert.match(messageText(HEAT_COUNCIL, p.first, "en"), /^I recommend: .*\$600,000/);
  assert.match(messageText(HEAT_COUNCIL, p.first, "es"), /^Recomiendo: /);
});

test("copy: both languages are present, with no em dash and no score or level claim", () => {
  const walk = (node, path) => {
    if (!node || typeof node !== "object") return;
    if (typeof node.en === "string") {
      assert.ok(node.es?.trim(), `${path}: Spanish`);
      for (const s of [node.en, node.es])
        assert.doesNotMatch(s, /—|ESOL level|proficien|\bscore\b/i, path);
    }
    for (const [k, v] of Object.entries(node)) walk(v, `${path}.${k}`);
  };
  for (const s of SPECS) walk(s, s.id);
});

test("Passport: a mission without a practice score counts as finished and stays out of averages", () => {
  const entry = {
    missionId: HEAT_COUNCIL.missionId,
    band: "6-8",
    klu: "Argue",
    contentScore: null,
    languageScore: null,
    finished: true,
    revised: true,
  };
  const state = recordEvidence({ evidence: [], activeDrafts: {}, activeMissionId: "" }, entry);
  assert.equal(isFinished(state.evidence[0]), true);
  assert.equal(state.evidence[0].languageScore, null);
  const profile = buildLearnerProfile(state, "6-8");
  assert.equal(profile.completedCount, 1);
  assert.equal(profile.byKlu.Argue.avgLanguage, null);
  assert.equal(recommendedSupportTier(state, "6-8", "Argue"), 2);
  const scored = recordEvidence(state, {
    ...entry,
    missionId: "old",
    contentScore: 80,
    languageScore: 70,
    finished: false,
    transferred: true,
  });
  assert.equal(buildLearnerProfile(scored, "6-8").byKlu.Argue.avgLanguage, 70);
  assert.equal("finished" in scored.evidence.find((e) => e.missionId === "old"), false);
});

// ── Robot Repair Lab: ordered steps, a deterministic run, a vague step to replace ────────────────────────────
const addSteps = (...ids) => ids.map((id) => ({ type: "step", op: "add", id }));
const robotFirst = (steps, fact = "f-grip", claim = "grip", reason = "r-only") => [
  ...addSteps(...steps),
  pick("claim", claim),
  pick("fact", fact),
  pick("reason", reason),
  send,
];
const REVISE_ROBOT = (swap) => [
  { type: "update" },
  pick("fact", "n-log"),
  pick("decision", "revise"),
  ...swap,
];

test("robot: two different sequences give two different runs, branches and pictures", () => {
  const a = play(ROBOT_LAB, robotFirst(["wipe", "test"], "f-mud", "mud"));
  const b = play(ROBOT_LAB, robotFirst(["test", "wipe"], "f-mud", "mud"));
  const c = play(ROBOT_LAB, robotFirst(["check", "battery"]));
  const [ra, rb, rc] = [a, b, c].map((p) => reactionTo(ROBOT_LAB, p));
  assert.deepEqual([ra.branch, rb.branch, rc.branch], ["b1-held", "b1-late", "b1-vague"]);
  assert.equal(new Set([ra.ask.en, rb.ask.en, rc.ask.en]).size, 3);
  const runs = [a, b, c].map((p) => runSteps(ROBOT_LAB, p.first.steps));
  assert.deepEqual(
    runs.map((r) => r.end.test),
    ["holds", "drops", "none"],
  );
  assert.equal(
    runs[1].end.grip,
    "clean",
    "same two steps in the other order: the sensor is clean but the can dropped",
  );
  assert.notEqual(runs[0].rows[1].say.en, runs[1].rows[0].say.en);
  const states = [a, b, c].map((p) =>
    compare(ROBOT_LAB, c.first, p.first)
      .features.filter((f) => f.changed)
      .map((f) => `${f.id}.${f.state}`)
      .join(),
  );
  assert.equal(new Set(states).size, 3);
});

test("robot: the same steps always give the same run, and 'check it' only reads the battery", () => {
  assert.deepEqual(
    runSteps(ROBOT_LAB, ["check", "wipe", "test"]),
    runSteps(ROBOT_LAB, ["check", "wipe", "test"]),
  );
  const run = runSteps(ROBOT_LAB, ["check"]);
  assert.match(run.rows[0].say.en, /battery: 92%/);
  assert.equal(run.end.grip, "dirty");
  assert.equal(ROBOT_LAB.sequence.options.find((o) => o.id === "check").vague, true);
});

test("robot: evidence that did not change, and keyword stuffing, cannot advance anything", () => {
  const stuffing = "grip sensor mud wipe clean test battery because evidence ".repeat(30);
  for (const [fact, reason] of [
    ["f-battery", "r-only"],
    ["f-camera", "r-only"],
    ["f-grip", "r-new"],
  ]) {
    const plain = play(ROBOT_LAB, robotFirst(["wipe", "test"], fact, "grip", reason));
    const stuffed = play(ROBOT_LAB, [
      { type: "words", text: stuffing },
      ...robotFirst(["wipe", "test"], fact, "grip", reason),
    ]);
    assert.equal(plain.first, null, `${fact}/${reason} cannot advance`);
    assert.equal(stuffed.first, null);
    assert.equal(stuffed.held, plain.held);
    assert.ok(["fact", "reason"].includes(plain.held));
  }
  const bare = play(ROBOT_LAB, [{ type: "words", text: stuffing }, send]);
  assert.equal(listen(ROBOT_LAB, bare.now, {}).status, "incomplete");
  const one = play(ROBOT_LAB, [
    ...addSteps("wipe"),
    pick("claim", "grip"),
    pick("fact", "f-grip"),
    pick("reason", "r-only"),
    send,
  ]);
  assert.equal(one.first, null, "one step is not a sequence");
  const plain = play(ROBOT_LAB, robotFirst(["wipe", "test"]));
  const wordy = play(ROBOT_LAB, [
    { type: "words", text: stuffing },
    ...robotFirst(["wipe", "test"]),
  ]);
  assert.equal(reactionTo(ROBOT_LAB, wordy).branch, reactionTo(ROBOT_LAB, plain).branch);
  assert.deepEqual(runSteps(ROBOT_LAB, wordy.first.steps), runSteps(ROBOT_LAB, plain.first.steps));
});

test("robot: replacing 'check it' with a particular action and a reason changes what Bolt does", () => {
  const first = play(ROBOT_LAB, robotFirst(["check", "battery"]));
  const swap = [
    { type: "step", op: "swap", at: 0, id: "wipe" },
    { type: "step", op: "swap", at: 1, id: "test" },
  ];
  const held = play(ROBOT_LAB, [...REVISE_ROBOT([pick("why", "rv-name")]), send], first);
  assert.equal(held.second, null);
  assert.equal(held.held, "same", "the same steps are not a revision");
  const stillVague = play(
    ROBOT_LAB,
    [
      ...REVISE_ROBOT([{ type: "step", op: "swap", at: 1, id: "wipe" }, pick("why", "rv-name")]),
      send,
    ],
    first,
  );
  assert.equal(stillVague.held, "why", "'check it' is still in the steps");
  const second = play(
    ROBOT_LAB,
    [...REVISE_ROBOT([...swap, pick("why", "rv-order")]), send],
    first,
  );
  assert.ok(second.second, second.held);
  assert.equal(reactionTo(ROBOT_LAB, second).branch, "b2-named");
  assert.deepEqual(second.first.steps, ["check", "battery"], "the first attempt is kept");
  assert.deepEqual(runSteps(ROBOT_LAB, second.second.steps).end.test, "holds");
  const diff = compare(ROBOT_LAB, second.first, second.second).features;
  assert.ok(diff.some((f) => f.id === "bolt" && f.changed));
  assert.equal(act(ROBOT_LAB, second, { type: "undo" }).second, null);
});

test("robot: defending works only for steps that already name a part and an action", () => {
  const good = play(ROBOT_LAB, robotFirst(["wipe", "test"]));
  const kept = play(
    ROBOT_LAB,
    [
      { type: "update" },
      pick("fact", "n-log"),
      pick("decision", "defend"),
      pick("why", "df-held"),
      send,
    ],
    good,
  );
  assert.ok(kept.second, kept.held);
  assert.deepEqual(kept.second.steps, good.first.steps);
  assert.equal(reactionTo(ROBOT_LAB, kept).branch, "b2-kept");
  const vague = play(ROBOT_LAB, robotFirst(["check", "wipe"]));
  const blocked = play(
    ROBOT_LAB,
    [
      { type: "update" },
      pick("fact", "n-log"),
      pick("decision", "defend"),
      pick("why", "df-clear"),
      send,
    ],
    vague,
  );
  assert.equal(blocked.second, null);
  assert.equal(blocked.held, "why");
});

test("robot: tap-to-build moves are bounded, and saves read back safely", () => {
  let p = play(ROBOT_LAB, addSteps("wipe", "test", "stop", "read"));
  assert.deepEqual(p.now.steps, ["wipe", "test", "stop", "read"]);
  assert.equal(act(ROBOT_LAB, p, ...addSteps("check")), p, "four steps is the most");
  assert.equal(act(ROBOT_LAB, p, ...addSteps("wipe")), p, "each step once");
  p = act(ROBOT_LAB, p, { type: "step", op: "move", at: 0, by: 1 });
  assert.deepEqual(p.now.steps.slice(0, 2), ["test", "wipe"]);
  assert.equal(act(ROBOT_LAB, p, { type: "step", op: "move", at: 3, by: 1 }), p);
  p = act(ROBOT_LAB, p, { type: "step", op: "remove", at: 0 });
  assert.deepEqual(p.now.steps, ["wipe", "stop", "read"]);
  p = act(ROBOT_LAB, p, { type: "step", op: "swap", at: 1, id: "check" });
  assert.deepEqual(p.now.steps, ["wipe", "check", "read"]);
  assert.equal(
    act(ROBOT_LAB, p, { type: "step", op: "swap", at: 1, id: "read" }),
    p,
    "no duplicates",
  );
  const done = play(
    ROBOT_LAB,
    REVISE_ROBOT([
      { type: "step", op: "swap", at: 0, id: "wipe" },
      { type: "step", op: "swap", at: 1, id: "test" },
      pick("why", "rv-name"),
      send,
    ]),
    play(ROBOT_LAB, robotFirst(["check", "battery"])),
  );
  assert.deepEqual(readPlay(ROBOT_LAB, JSON.parse(JSON.stringify(done))), done);
  const odd = JSON.parse(JSON.stringify(done));
  odd.now.steps = ["gone", "wipe", "wipe", "test", "stop", "read", "check"];
  assert.deepEqual(readPlay(ROBOT_LAB, odd).now.steps, ["wipe", "test", "stop", "read"]);
  assert.deepEqual(
    readPlay(ROBOT_LAB, { v: 1, now: { plan: {} } }).now.steps,
    [],
    "a save without steps still reads",
  );
});

test("robot: a spec with a broken sequence or second listener is rejected", () => {
  const clone = () => JSON.parse(JSON.stringify(ROBOT_LAB));
  const bad = [
    (s) => (s.sequence.min = 5),
    (s) => delete s.sequence.start,
    (s) => (s.sequence.options[0].effects = []),
    (s) => delete s.sequence.options[1].label.es,
    (s) => (s.sequence.options[2].effects[0].set = { nope: 1 }),
    (s) => (s.sequence.options[3].effects.at(-1).when = ["grip", "==", "dirty"]),
    (s) => (s.sequence.options[4].id = s.sequence.options[3].id),
    (s) => (s.secondListener = "nobody"),
  ];
  for (const [i, change] of bad.entries()) {
    const s = clone();
    change(s);
    assert.ok(validateLoop(s).length > 0, `broken spec ${i} was accepted`);
  }
  assert.deepEqual(validateLoop(clone()), []);
});

test("existing missions are untouched by sequences: no steps field, same message text", () => {
  const p = newPlay(HEAT_COUNCIL);
  assert.equal("steps" in p.now, false);
  assert.match(
    messageText(HEAT_COUNCIL, play(HEAT_COUNCIL, [...WITH_RIDES, send]).first, "en"),
    /^I recommend: /,
  );
});

// ── Garden: pictures and words, two listeners with different needs ───────────────────────────────────────────
const sendGarden = (claim, fact, way) => [
  pick("claim", claim),
  pick("fact", fact),
  { type: "plan", plan: { [way]: 1 } },
  send,
];
const gardenSecond = (decision, parts) => [
  { type: "update" },
  pick("decision", decision),
  ...parts,
  send,
];

test("garden: different choices make the garden do different things, and Pepita and Mateo differ", () => {
  const ramp = play(GARDEN, sendGarden("c-sun", "f-sun", "ramp"));
  const steps = play(GARDEN, sendGarden("c-sun", "f-sun", "steps"));
  const grass = play(GARDEN, sendGarden("c-sun", "f-sun", "grass"));
  const shade = play(GARDEN, sendGarden("c-shade", "f-shade", "ramp"));
  const branches = [ramp, steps, grass, shade].map((p) => reactionTo(GARDEN, p).branch);
  assert.deepEqual(branches, ["g1-sun-ramp", "g1-sun-steps", "g1-sun-grass", "g1-shade"]);
  const seed = (p) => compare(GARDEN, p.first, p.first).features.find((f) => f.id === "seed").state;
  assert.deepEqual([seed(ramp), seed(shade)], ["sun", "shade"]);
  const blocked = play(
    GARDEN,
    gardenSecond("defend", [pick("fact", "n-grow"), pick("why", "df-sun")]),
    steps,
  );
  const rolls = play(
    GARDEN,
    gardenSecond("revise", [
      pick("claim", "c-ramp"),
      pick("fact", "n-wheels"),
      { type: "plan", plan: { ramp: 1 } },
      pick("why", "rv-roll"),
    ]),
    steps,
  );
  assert.equal(reactionTo(GARDEN, blocked).branch, "g2-kept-blocked");
  assert.equal(reactionTo(GARDEN, rolls).branch, "g2-ramp");
  assert.equal(rolls.second.listener, "mateo", "the second listener has the second message");
  assert.equal(rolls.first.listener, "pepita");
  const world = (p) =>
    compare(GARDEN, p.first, p.second)
      .features.filter((f) => f.changed)
      .map((f) => `${f.id}.${f.state}`);
  assert.ok(world(rolls).includes("friend.rolls") || world(rolls).includes("way.ramp"));
  assert.deepEqual(rolls.first, steps.first, "the first message is kept");
});

test("garden: a picture that does not show the words, or a ramp that is only said, cannot advance", () => {
  for (const fact of ["f-bee", "f-shade"])
    assert.equal(play(GARDEN, sendGarden("c-sun", fact, "ramp")).first, null, fact);
  const first = play(GARDEN, sendGarden("c-sun", "f-sun", "grass"));
  const said = play(
    GARDEN,
    gardenSecond("revise", [
      pick("claim", "c-ramp"),
      pick("fact", "n-wheels"),
      { type: "plan", plan: { steps: 1 } },
      pick("why", "rv-roll"),
    ]),
    first,
  );
  assert.equal(said.second, null);
  assert.equal(said.held, "budget", "the ramp has to be picked, not only said");
  const stuffed = play(GARDEN, [
    { type: "words", text: "ramp ramp ramp sun sun ".repeat(50) },
    send,
  ]);
  assert.equal(stuffed.first, null);
  const same = play(
    GARDEN,
    gardenSecond("revise", [pick("fact", "n-grow"), pick("why", "df-try")]),
    first,
  );
  assert.equal(same.second, null);
});

test("garden: saves read back, and the three listen-loop mission ids keep their grade bands and time", () => {
  const first = play(GARDEN, sendGarden("c-sun", "f-sun", "steps"));
  const done = play(
    GARDEN,
    gardenSecond("revise", [
      pick("claim", "c-ramp"),
      pick("fact", "n-wheels"),
      { type: "plan", plan: { ramp: 1 } },
      pick("why", "rv-all"),
    ]),
    first,
  );
  assert.ok(done.second);
  assert.deepEqual(readPlay(GARDEN, JSON.parse(JSON.stringify(done))), done);
  assert.equal(readPlay(GARDEN, { v: 1, now: 5 }).first, null);
  const bands = Object.fromEntries(
    ["fs35-robot-lab", "wk-sunny-garden", "w1-school-garden"].map((id) => [
      id,
      missionById(id)?.gradeBand,
    ]),
  );
  assert.deepEqual(bands, {
    "fs35-robot-lab": "3-5",
    "wk-sunny-garden": "K",
    "w1-school-garden": "1",
  });
  assert.deepEqual(GARDEN.missionIds, ["wk-sunny-garden", "w1-school-garden"]);
  assert.equal(missionMinutes(missionById("wk-sunny-garden")), 4);
  assert.equal(missionMinutes(missionById("fs35-robot-lab")), 15);
  assert.equal(missionMinutes(missionById("w1-school-garden")), 4);
  assert.equal(
    missionMinutes(missionById("e1-build-tower")),
    10,
    "other early missions keep their time",
  );
});
