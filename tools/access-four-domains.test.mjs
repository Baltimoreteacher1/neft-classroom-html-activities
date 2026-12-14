// Four-Domain Quest (access-practice-lab/src/four-domains/): pure rules and authored content integrity.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as M from "../access-practice-lab/src/four-domains/model.js";
import Q35 from "../access-practice-lab/src/four-domains/quests-35.js";
import Q68 from "../access-practice-lab/src/four-domains/quests-68.js";

const ALL = [...Q35, ...Q68];
const fresh = () => M.emptyQuestState(2);

test("every quest passes the content contract", () => {
  assert.deepEqual(ALL.flatMap(M.validateQuest), []);
  assert.equal(new Set(ALL.map((q) => q.id)).size, ALL.length, "ids are unique");
});

test("each band has 2+ quests and the set covers four content areas and four Key Language Uses", () => {
  assert.ok(Q35.length >= 2 && Q68.length >= 2);
  assert.ok(Q35.every((q) => q.band === "3-5") && Q68.every((q) => q.band === "6-8"));
  assert.deepEqual(new Set(ALL.map((q) => q.area)), new Set(M.AREAS));
  assert.deepEqual(new Set(ALL.map((q) => q.klu)), new Set(M.KEY_USES));
});

test("hasWord matches simple forms and phrases, not substrings", () => {
  assert.ok(M.hasWord("The plants wilted fast.", "wilt"));
  assert.ok(M.hasWord("Leaves use sunlight.", "sunlight"));
  assert.ok(M.hasWord("no green space nearby", "green space"));
  assert.ok(M.hasWord("Sales fell 15 percent.", "15 percent"));
  assert.ok(M.hasWord("1,200 children", "1,200"));
  assert.ok(!M.hasWord("The mayonnaise", "mayor"));
  assert.ok(!M.hasWord("sunlights are", "light"));
  assert.equal(M.countSentences("We walked 1.5 miles. Then we rested! Done"), 2);
  assert.equal(M.countWords("  one two  three "), 3);
});

test("catch words: only words that were said enter the satchel; listen needs the answer and the minimum", () => {
  const q = Q35[0];
  let s = fresh();
  assert.equal(M.canAnswerListen(s), false);
  s.listen.transcript = true;
  assert.equal(M.canAnswerListen(s), true, "reading the words is the no-sound path");
  const notSaid = q.listen.catch.find((c) => !c.said).w;
  const r0 = M.catchWord(q, s, notSaid);
  assert.equal(r0.said, false);
  assert.deepEqual(r0.state.listen.caught, []);
  assert.deepEqual(r0.state.listen.missed, [notSaid]);
  s = r0.state;
  for (const c of q.listen.catch.filter((x) => x.said).slice(0, M.minCatch(q)))
    s = M.catchWord(q, s, c.w).state;
  assert.equal(s.listen.caught.length, M.minCatch(q));
  assert.equal(s.listen.done, false, "words alone do not finish Listening");
  s = M.answerListen(q, s, q.listen.answer).state;
  assert.equal(s.listen.done, true);
  s = M.dropWord(q, s, s.listen.caught[0]);
  assert.equal(s.listen.done, false, "dropping below the minimum reopens the studio");
});

test("listening first try is kept apart; repeated clicks on the same wrong choice are not tries", () => {
  const q = Q68[1];
  let s = fresh();
  s.listen.played = 1;
  const wrong = q.listen.options.find((o) => o.id !== q.listen.answer);
  let r = M.answerListen(q, s, wrong.id);
  assert.equal(r.ok, false);
  assert.deepEqual(r.option.feedback, wrong.feedback, "feedback is written for that choice");
  r = M.answerListen(q, r.state, wrong.id);
  assert.equal(r.state.listen.tries, 1);
  r = M.answerListen(q, r.state, q.listen.answer);
  assert.equal(r.state.listen.tries, 2);
  assert.equal(r.state.listen.first, wrong.id);
  assert.equal(r.state.listen.solved, true);
});

test("the partner reacts to which words and frame were used", () => {
  const q = Q35[0];
  const turn = q.speak.turns[1];
  const strong = M.analyzeTurn(turn, "The leaves were pale because they did not get sunlight.", []);
  assert.equal(strong.quality, 2);
  assert.equal(strong.frame?.move, "reason");
  const reply = M.partnerReply(turn, strong);
  assert.match(reply[0], /because/);
  assert.match(reply[0], /Sunlight/);
  const blank = M.analyzeTurn(turn, "I think it happened because ___.", []);
  assert.equal(blank.quality, 0);
  assert.match(M.partnerReply(turn, blank)[0], /blank/);
  const off = M.analyzeTurn(turn, "I think it was a bad day for them.", []);
  assert.equal(off.quality, 1);
  assert.deepEqual(M.partnerReply(turn, off), turn.reply.some);
  const card = { w: "carrying", alt: ["carried"] };
  assert.deepEqual(
    M.analyzeTurn(Q35[1].speak.turns[1], "The ant carried corn all summer long.", [card])
      .fromSatchel,
    ["carrying"],
  );
});

test("frames and words build a turn; a turn moves on after a workable reply or two tries", () => {
  assert.equal(
    M.insertWord("In the closet, the leaves turned ___.", "pale"),
    "In the closet, the leaves turned pale.",
  );
  assert.equal(M.insertWord("They were", "pale"), "They were pale");
  assert.equal(M.insertFrame("old ___", "New ___."), "New ___.");
  const q = Q35[0];
  let s = fresh();
  let r = M.sendTurn(q, s, 0, "ok");
  assert.equal(r.analysis.quality, 0);
  assert.equal(M.turnCanMove(r.state.speak.turns[0]), false);
  r = M.sendTurn(q, r.state, 0, "ok sure");
  assert.equal(M.turnCanMove(r.state.speak.turns[0]), true, "never a dead end");
  assert.equal(r.state.speak.turns[0].first, 0, "first try kept");
  s = r.state;
  for (let i = 0; i < q.speak.turns.length; i++) s = M.nextTurn(q, s, i);
  assert.equal(s.speak.done, true);
});

test("pinning: the right evidence unlocks Write; a wrong pin is not pinned and has its own feedback", () => {
  for (const q of ALL) {
    let s = fresh();
    const wrong = q.read.text.find((x) => !q.read.need.includes(x.id));
    const r = M.pinSentence(q, s, wrong.id);
    assert.equal(r.ok, false);
    assert.deepEqual(r.sentence.feedback, wrong.feedback);
    assert.deepEqual(r.state.read.pins, []);
    assert.equal(r.state.read.first, wrong.id);
    s = r.state;
    for (const id of q.read.need) s = M.pinSentence(q, s, id).state;
    assert.equal(s.read.done, true, q.id);
    assert.equal(M.unpinSentence(q, s, q.read.need[0]).read.done, false);
  }
});

test("studios open in order and the current studio resumes where the student left off", () => {
  const s = fresh();
  assert.deepEqual(
    M.STAGES.map((x) => M.stageUnlocked(s, x)),
    [true, false, false, false],
  );
  s.listen.done = true;
  s.speak.done = true;
  assert.equal(M.currentStage(s), "read");
  assert.equal(M.stageUnlocked(s, "write"), false);
  const round = M.cleanQuestState(JSON.parse(JSON.stringify(s)));
  assert.equal(M.currentStage(round), "read");
  assert.deepEqual(M.cleanQuestState({ listen: "bad", support: { level: 9 } }).support.level, 2);
  assert.equal(M.cleanQuestState(null, 0).support.level, 0);
});

test("writing checklist reports transparent hits; publishing needs only the stated length", () => {
  const q = Q68[1];
  let s = fresh();
  for (const c of q.listen.catch.filter((x) => x.said)) s = M.catchWord(q, s, c.w).state;
  for (const id of q.read.need) s = M.pinSentence(q, s, id).state;
  const para =
    "The student council asked 120 seventh graders which lunch station they want. The results show that the salad bar got the most votes. It received 54 votes, which is 45 percent. However, it did not get more than half of the votes. So the council recommends a salad bar and a survey about the other choices next year.";
  const checks = Object.fromEntries(M.paragraphChecks(q, s, para).map((c) => [c.id, c.ok]));
  assert.deepEqual(checks, {
    sentences: true,
    satchel: true,
    evidence: true,
    numbers: true,
    compare: true,
  });
  assert.equal(M.canPublish(q, s, para), true);
  assert.equal(M.canPublish(q, s, "Too short."), false);
  const bbs = M.moveChecks(q, {
    ...s,
    write: {
      ...s.write,
      move: { because: "it got 54 votes", but: "no", so: "we tell the principal" },
    },
  });
  assert.deepEqual(
    bbs.map((c) => c.ok),
    [true, false, true],
  );
  const ant = Q35[1];
  const app = M.moveChecks(ant, {
    ...s,
    write: {
      ...s.write,
      move: { phrase: "a hard worker", final: "The ant, a hard worker, worked all summer." },
    },
  });
  assert.deepEqual(
    app.map((c) => c.ok),
    [true, true],
  );
});

test("supports fade with independence, come back after misses, and can always be restored", () => {
  let s = fresh();
  assert.equal(M.tierOf(s.support), "starting");
  s = M.noteAttempt(s, { correct: true, firstTry: true, helpUsed: false }).state;
  const r = M.noteAttempt(s, { correct: true, firstTry: true, helpUsed: false });
  assert.equal(r.change, "faded");
  assert.equal(M.tierOf(r.state.support), "growing");
  assert.equal(M.tierOf(M.lowerQuestSupport(r.state).support), "expanding");
  assert.equal(M.tierOf(M.restoreQuestSupport(r.state).support), "starting");
  assert.equal(M.levelForTier("C"), 0);
  assert.equal(M.levelForTier("A"), 2);
});

test("math in the lunch survey quest is consistent", () => {
  const counts = { salad: 54, pasta: 42, soup: 24 };
  const total = 120;
  assert.equal(counts.salad + counts.pasta + counts.soup, total);
  assert.equal((counts.salad / total) * 100, 45);
  assert.equal((counts.pasta / total) * 100, 35);
  assert.equal((counts.soup / total) * 100, 20);
  assert.equal(counts.salad - counts.pasta, 12);
  assert.ok(counts.salad < total / 2);
  assert.equal(total - counts.salad, 66);
  assert.equal((36 / 80) * 100, 45, "model paragraph: 36 of 80 is 45 percent");
});
