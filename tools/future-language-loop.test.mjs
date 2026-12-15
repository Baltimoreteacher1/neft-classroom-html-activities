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
  unitsLeft,
} from "../access-practice-lab/src/future-language/loop-engine.js";
import { HEAT_COUNCIL } from "../access-practice-lab/src/future-language/loop-heat-council.js";
import {
  LIBRARY_HOURS,
  QUICK_HEAT,
} from "../access-practice-lab/src/future-language/loop-quick.js";
import {
  buildLearnerProfile,
  isFinished,
  recommendedSupportTier,
  recordEvidence,
} from "../access-practice-lab/src/future-language/state.js";

const SPECS = [QUICK_HEAT, LIBRARY_HOURS, HEAT_COUNCIL];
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
