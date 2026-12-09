// Talk Turns Rive mapping (access-practice-lab/src/games/conversation-crossroads-rive.js): the view model follows the
// game's own round through meaning -> reply -> speak -> compose; a wrong pick never advances it.
// Run: node --test tools/talk-turns-rive.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import {
  phaseOf,
  reactionOf,
  reactionTriggers,
  replyPicks,
  talkValues,
} from "../access-practice-lab/src/games/conversation-crossroads-rive.js";
import { judge, newRound } from "../access-practice-lab/src/games/engine.js";
import { initFlow, PHASE } from "../access-practice-lab/src/lab/speaking-flow.js";

const env = {
  def: { id: "conversation-crossroads" },
  band: "3-5",
  I: { T: (en) => en },
  report() {},
  use() {},
};
const round = () => ({
  id: "c1",
  meaningRound: newRound(),
  replyRound: newRound(),
  sp: initFlow(),
  submitted: false,
});
// Mirrors click(): push the pick, then judge it against the answer.
const pick = (rs, shown, answer) => {
  rs.picks.push(shown);
  judge(rs, shown === answer, env, { id: "t", skill: "t" });
};

test("a round walks meaning -> reply -> speak -> compose, then done", () => {
  const r = round();
  assert.deepEqual(talkValues(r), { phase: "meaning", learnerSpeaking: false });
  pick(r.meaningRound, 0, 0);
  assert.equal(talkValues(r).phase, "reply");
  pick(r.replyRound, 1, 1);
  assert.equal(talkValues(r).phase, "speak");
  r.sp.phase = PHASE.DONE;
  assert.equal(talkValues(r).phase, "compose");
  r.submitted = true;
  assert.equal(talkValues(r).phase, "done");
  assert.equal(talkValues(undefined).phase, "done");
});

test("phaseOf is the game's rule: a save with no spoken step goes from reply straight to compose", () => {
  const r = round();
  delete r.sp;
  pick(r.meaningRound, 0, 0);
  pick(r.replyRound, 0, 0);
  assert.equal(phaseOf(r), "compose");
});

test("learnerSpeaking is true only while the real recording runs on the speak step", () => {
  const r = round();
  assert.equal(talkValues(r, { recording: true }).learnerSpeaking, false); // meaning
  pick(r.meaningRound, 0, 0);
  assert.equal(talkValues(r, { recording: true }).learnerSpeaking, false); // reply
  pick(r.replyRound, 0, 0);
  assert.equal(talkValues(r).learnerSpeaking, false); // speak, not recording
  assert.equal(talkValues(r, { recording: true }).learnerSpeaking, true); // speak, recording
  assert.equal(talkValues(r, { recording: "yes" }).learnerSpeaking, false); // only a real true counts
  r.sp.phase = PHASE.DONE;
  assert.equal(talkValues(r, { recording: true }).learnerSpeaking, false); // compose
});

test("a right reply nods", () => {
  const r = round();
  pick(r.meaningRound, 0, 0);
  assert.equal(reactionOf(r), "none");
  pick(r.replyRound, 2, 2);
  assert.equal(reactionOf(r), "nod");
  assert.deepEqual(reactionTriggers(reactionOf(r)), ["nod"]);
});

test("negative: a wrong reply gets puzzled, never advances the phase, and loses nothing", () => {
  const r = round();
  pick(r.meaningRound, 0, 0);
  pick(r.replyRound, 0, 2);
  assert.equal(reactionOf(r), "puzzled");
  assert.deepEqual(reactionTriggers("puzzled"), ["puzzled"]);
  assert.equal(talkValues(r).phase, "reply");
  assert.equal(replyPicks(r), 1);
  pick(r.replyRound, 1, 2); // second miss reveals the answer: still a gentle puzzled tilt for that pick
  assert.equal(reactionOf(r), "puzzled");
  assert.equal(replyPicks(r), 2);
});

test("negative: nothing picked or a meaning-step miss fires no reaction", () => {
  const r = round();
  pick(r.meaningRound, 1, 0); // wrong understanding pick: partner does not react, phase stays
  assert.equal(reactionOf(r), "none");
  assert.equal(talkValues(r).phase, "meaning");
  assert.deepEqual(reactionTriggers("none"), []);
  assert.deepEqual(reactionTriggers(undefined), []);
  assert.equal(reactionOf(undefined), "none");
});
