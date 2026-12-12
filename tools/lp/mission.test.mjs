// node --test tools/lp/mission.test.mjs — Language Mission model and content (docs/language-page/language-missions.md).
// Expected results below are written out by hand from the notice text, not derived from the model under test.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import * as M from "../../lp/assets/mission-model.js";

const content = JSON.parse(
  fs.readFileSync(
    new URL("./data/missions/grades-6-8/community-garden.json", import.meta.url),
    "utf8",
  ),
);
const idx = (qid, text) =>
  content.listen.find((q) => q.id === qid).choices.findIndex((c) => c.text === text);
const RIGHT = {
  l1: idx("l1", "Which days and times a volunteer is there"),
  l2: idx("l2", "Some paths have new gravel"),
};

/** Drive a full run the way a student does. Returns the record. */
function run(mate, { listenWrong = [], askOrder, evidenceTries, decisions, draft, talk = "type" }) {
  let r = M.chooseTeammate(M.blank(), mate, content);
  for (const [qid, wrongs] of [
    ["l1", listenWrong[0] || []],
    ["l2", listenWrong[1] || []],
  ]) {
    for (const w of wrongs) r = M.answerListen(r, content, qid, w).r;
    r = M.answerListen(r, content, qid, RIGHT[qid]).r;
  }
  for (const q of askOrder) r = M.askQuestion(r, content, q).r;
  for (const ev of evidenceTries) r = M.submitEvidence(r, content, ev).r;
  r =
    talk === "say"
      ? { ...r, talk: { mode: "say", text: "", said: true, checks: [true, true, true] } }
      : {
          ...r,
          talk: {
            mode: "type",
            text: "The message did not say when the gate is open.",
            said: false,
            checks: [true, true, true],
          },
        };
  for (const d of decisions) r = M.chooseDecision(r, content, d).r;
  r = { ...r, draft };
  return M.finish(r, content, 1000);
}

test("content: every key evidence line says what its teammate's supported plan relies on (hand-checked facts)", () => {
  const n = Object.fromEntries(content.notice.lines.map((l) => [l.id, l.text]));
  // Jordan: paved route is the main gate, open Saturdays only; side path is gravel.
  assert.match(n.n5, /main gate is paved and 5 feet wide/);
  assert.match(n.n3, /main gate on Elm Street is unlocked on Saturdays only/);
  assert.match(n.n4, /side gate is loose gravel/);
  // Sofia: weekday volunteer hours start 3:30, after her 3:15 availability; side gate unlocked then.
  assert.match(n.n1, /Tuesdays and Thursdays, 3:30–5:30 p\.m\./);
  assert.match(n.n2, /side gate .* unlocked during all volunteer hours/);
  assert.match(content.teammates.sofia.need, /after 3:15/);
  const decMap = (m, id) => content.teammates[m].decisions.find((d) => d.id === id).map;
  assert.deepEqual(decMap("jordan", "j-saturday"), {
    gate: "main",
    when: "Saturdays, 9:00–12:00",
    whenEs: "los sábados, 9:00–12:00",
    pending: false,
  });
  assert.deepEqual(decMap("sofia", "s-weekdays"), {
    gate: "side",
    when: "Tuesdays and Thursdays, 3:30–5:30",
    whenEs: "los martes y jueves, 3:30–5:30",
    pending: false,
  });
  // Spanish times carry the same numbers as the English ones
  for (const m of Object.values(content.teammates))
    for (const d of m.decisions.filter((x) => x.map))
      assert.deepEqual(d.map.when.match(/\d+:\d+/g), d.map.whenEs.match(/\d+:\d+/g), d.id);
  assert.equal(decMap("jordan", "j-ask-thursday").pending, true);
  // Durations stated or implied: 3:30–5:30 is 2 h; the worked example 3:30 to 4:30 is 1 h; transfer room 3:15–4:45 is 90 min.
  const mins = (a, b) => {
    const m = (s) =>
      s
        .split(":")
        .map(Number)
        .reduce((h, x) => h * 60 + x);
    return m(b) - m(a);
  };
  assert.equal(mins("3:30", "5:30"), 120);
  assert.equal(mins("3:30", "4:30"), 60);
  assert.match(
    content.talkModel.en,
    /closes at 4:30\. We get there at 3:30, so our group has one hour/,
  );
  assert.equal(mins("3:15", "4:45"), 90);
});

test("content: each teammate has exactly one strong question, keys exist, and every wrong choice carries feedback and a code", () => {
  for (const [id, m] of Object.entries(content.teammates)) {
    assert.equal(m.questions.filter((q) => q.quality === "strong").length, 1, id);
    assert.ok(
      Object.values(m.evidence).some(([v]) => v === "key"),
      id,
    );
    assert.ok(
      m.decisions.some((d) => d.verdict !== "conflicts"),
      id,
    );
    for (const d of m.decisions) assert.ok(d.feedback.en && d.feedback.es, `${id} ${d.id}`);
    for (const lineId of Object.keys(m.evidence))
      assert.ok(content.notice.lines.some((l) => l.id === lineId));
  }
  for (const q of content.listen) {
    assert.equal(q.choices.filter((c) => c.correct).length, 1);
    for (const c of q.choices) assert.ok(c.feedback.en && c.feedback.es);
    for (const c of q.choices.filter((x) => !x.correct)) assert.ok(c.code, `${q.id}: ${c.text}`);
  }
  // Feedback for a wrong choice never names the right answer word for word.
  for (const q of content.listen) {
    const right = q.choices.find((c) => c.correct).text.toLowerCase();
    for (const c of q.choices.filter((x) => !x.correct))
      assert.ok(!c.feedback.en.toLowerCase().includes(right));
  }
});

test("content: no score, percent, level or WIDA claim in student-facing text except the disclaimer that it is not one", () => {
  const text = JSON.stringify(content);
  assert.doesNotMatch(text, /\d+\s?%/);
  const sentences = text.split(/(?<=[.!?])\s+|"/).filter((x) => x.includes("WIDA"));
  assert.ok(sentences.length > 0);
  for (const s of sentences) assert.match(s, /\bnot\b|\bno es\b|\bni\b/, s);
  assert.doesNotMatch(text, /proficiency level|mastered|mastery/i);
  assert.equal(content.review.es, "machine-draft");
});

test("strong student: first tries all right, independent support default, full outcome", () => {
  let r = M.chooseTeammate(M.blank(), "jordan", content);
  r = M.answerListen(r, content, "l1", RIGHT.l1).r;
  r = M.answerListen(r, content, "l2", RIGHT.l2).r;
  r = M.askQuestion(r, content, "j-strong").r;
  r = M.submitEvidence(r, content, ["n3", "n4", "n5", "n6"]).r;
  assert.equal(M.defaultSupport(r, content), "own");
  r = {
    ...r,
    talk: {
      mode: "type",
      text: "The message did not say when the gate is open.",
      said: false,
      checks: [true, true, true],
    },
  };
  r = M.chooseDecision(r, content, "j-saturday").r;
  r = { ...r, draft: "I recommend Saturdays because the main gate path is paved and 5 feet wide." };
  r = M.finish(r, content, 5);
  assert.equal(r.step, 6);
  assert.equal(r.doneAt, 5);
  assert.deepEqual(M.outcome(r, content), {
    teammate: "jordan",
    gate: "main",
    when: "Saturdays, 9:00–12:00",
    whenEs: "los sábados, 9:00–12:00",
    pending: false,
  });
  const e = M.evidenceReport(r, content);
  assert.equal(e.firstTryRight, 5);
  assert.equal(e.firstTryTotal, 5);
  assert.deepEqual(e.supportsUsed, []);
  assert.ok(e.writing.signals.recommends && e.writing.signals.reason);
  assert.ok(e.writing.signals.evidence.includes("paved"));
});

test("guesser: trying every listening choice reaches the answer but never counts as a first-try success; pointer opens after 2 misses", () => {
  let r = M.chooseTeammate(M.blank(), "sofia", content);
  const wrong = [0, 1, 2].filter((i) => i !== RIGHT.l1);
  let res = M.answerListen(r, content, "l1", wrong[0]);
  assert.equal(res.result.correct, false);
  assert.equal(res.result.code, content.listen[0].choices[wrong[0]].code);
  assert.equal(res.result.pointer, false);
  r = res.r;
  res = M.answerListen(r, content, "l1", wrong[1]);
  assert.equal(res.result.pointer, true);
  r = M.answerListen(res.r, content, "l1", RIGHT.l1).r;
  const e = M.evidenceReport(r, content);
  assert.equal(e.listen[0].firstTry, false);
  assert.equal(e.listen[0].afterFeedback, true);
  assert.ok(e.supportsUsed.includes("pointer:l1"));
  assert.equal(M.defaultSupport(r, content), "some");
  // Answering again after success does not add tries.
  const again = M.answerListen(r, content, "l1", wrong[0]);
  assert.equal(again.r.tries.l1.length, 3);
});

test("misconceptions are named per choice and become tentative recommendations, never facts about the student", () => {
  const r = run("sofia", {
    listenWrong: [
      [idx("l1", "Which street the side gate is on")],
      [idx("l2", "Volunteers should wear sturdy shoes")],
    ],
    askOrder: ["s-off", "s-strong"],
    evidenceTries: [
      ["n1", "n4"],
      ["n1", "n2"],
    ],
    decisions: ["s-key", "s-weekdays"],
    draft: "Sofia should come on Tuesday and Thursday after school.",
  });
  const e = M.evidenceReport(r, content);
  assert.deepEqual(e.listen[0].codes, ["where-not-when"]);
  assert.deepEqual(e.listen[1].codes, ["surface-link"]);
  assert.equal(e.ask.firstTry, false);
  assert.equal(e.ask.revised, true);
  assert.equal(e.read.firstTry, false);
  assert.equal(e.read.incomplete, true);
  assert.equal(e.read.offTopic, true);
  assert.equal(e.decide.conflicts, 1);
  const rec = e.recommendations.join(" ");
  assert.match(rec, /Possible confusion between where and when/);
  assert.match(rec, /related word \(shoes\)/);
  assert.match(rec, /no reason word/);
  for (const line of e.recommendations)
    assert.doesNotMatch(line, /level|score|mastered|proficien/i);
});

test("revision is safe: a vague question shows its reply, the step stays open, and a strong revision unlocks it", () => {
  let r = run("jordan", { askOrder: ["j-vague"], evidenceTries: [], decisions: [], draft: "" });
  assert.equal(M.stepComplete(r, content, 2), false);
  assert.equal(r.doneAt, 0);
  r = M.askQuestion(r, content, "j-strong").r;
  assert.equal(M.stepComplete(r, content, 2), true);
});

test("evidence: each missing key and each non-answering selection is reported; helpful extras are allowed", () => {
  const mate = content.teammates.jordan;
  const a = M.checkEvidence(["n4"], mate);
  assert.equal(a.ok, false);
  assert.deepEqual(a.missing.map((x) => x.id).sort(), ["n3", "n5"]);
  const b = M.checkEvidence(["n3", "n4", "n5", "n8"], mate);
  assert.deepEqual(
    b.wrong.map((x) => x.id),
    ["n8"],
  );
  assert.equal(M.checkEvidence(["n1", "n2", "n3", "n4", "n5", "n6"], mate).ok, true);
  assert.equal(M.checkEvidence(["n1", "n2"], content.teammates.sofia).ok, true);
  assert.equal(M.checkEvidence(["n1", "n2", "n5"], content.teammates.sofia).ok, false);
});

test("a conflicting plan never reaches the result, and the map draws only a supported or pending plan", () => {
  let r = run("jordan", {
    askOrder: ["j-strong"],
    evidenceTries: [["n3", "n4", "n5"]],
    decisions: ["j-side"],
    draft: "I recommend the side gate on Tuesdays because it is open then.",
  });
  assert.equal(r.doneAt, 0);
  assert.equal(M.outcome(r, content).gate, "");
  r = M.chooseDecision(r, content, "j-ask-thursday").r;
  r = M.finish(r, content, 9);
  assert.deepEqual(M.outcome(r, content), {
    teammate: "jordan",
    gate: "main",
    when: "Thursdays, 3:30–5:30 (if Ms. Rivera agrees)",
    whenEs: "los jueves, 3:30–5:30 (si la Sra. Rivera está de acuerdo)",
    pending: true,
  });
});

test("switching teammate starts a clean run, keeps listening, and archives the earlier run with its first tries", () => {
  let r = run("jordan", {
    askOrder: ["j-strong"],
    evidenceTries: [["n3", "n4", "n5"]],
    decisions: ["j-saturday"],
    draft: "I recommend Saturdays because the main path is paved.",
  });
  r = { ...r, step: 0 };
  const s = M.chooseTeammate(r, "sofia", content);
  assert.equal(s.question, "");
  assert.deepEqual(s.evidence, []);
  assert.equal(s.decision, "");
  assert.equal(s.tries.ask.length, 0);
  assert.equal(s.tries.l1.length, 1);
  assert.equal(s.draft, "");
  assert.deepEqual(s.talk.checks, [false, false, false]);
  assert.equal(s.doneAt, 0);
  assert.ok(s.reached <= 2);
  assert.equal(s.history.length, 1);
  assert.deepEqual(
    [s.history[0].teammate, s.history[0].done, s.history[0].total],
    ["jordan", true, 5],
  );
});

test("resume: a stored record round-trips through JSON; tampered or stale fields are pulled back", () => {
  const r = run("sofia", {
    askOrder: ["s-strong"],
    evidenceTries: [["n1", "n2", "n3"]],
    decisions: ["s-weekdays"],
    draft: "I recommend Tuesdays and Thursdays because the side gate is unlocked then.",
    talk: "say",
  });
  const back = M.clean(JSON.parse(JSON.stringify(r)), content);
  assert.deepEqual(back, r);
  // tampering: claims the last step without the answers that earn it
  const fake = M.clean(
    { ...M.blank(), teammate: "jordan", reached: 6, step: 6, evidenceOk: true, evidence: ["n8"] },
    content,
  );
  assert.equal(fake.reached, 1); // teammate chosen, listening not answered
  assert.equal(fake.evidenceOk, false);
});

test("resume: malformed, wrong-version and foreign records become a fresh record", () => {
  for (const raw of [
    null,
    "x",
    7,
    [],
    { v: 2, step: 3 },
    { v: 1, teammate: "nobody", step: 5, reached: 5 },
  ]) {
    const r = M.clean(raw, content);
    assert.equal(r.teammate, "");
    assert.equal(r.step, 0);
  }
  const odd = M.clean(
    {
      ...M.blank(),
      tries: { l1: [99, -1, "a"], ask: ["zzz"] },
      helps: { frames: "yes" },
      support: "max",
    },
    content,
  );
  assert.deepEqual(odd.tries.l1, []);
  assert.equal(odd.helps.frames, false);
  assert.equal(odd.support, "");
});

test("talk step: typing needs a sentence and all self-checks; saying aloud needs the said box; no microphone anywhere", () => {
  const base = M.blank();
  assert.equal(
    M.talkReady({
      ...base,
      talk: { mode: "type", text: "ok", said: false, checks: [true, true, true] },
    }),
    false,
  );
  assert.equal(
    M.talkReady({
      ...base,
      talk: {
        mode: "type",
        text: "The notice says the side path is gravel.",
        said: false,
        checks: [true, true, false],
      },
    }),
    false,
  );
  assert.equal(
    M.talkReady({
      ...base,
      talk: { mode: "say", text: "", said: true, checks: [true, true, true] },
    }),
    true,
  );
  const src = fs.readFileSync(new URL("../../lp/assets/mission.js", import.meta.url), "utf8");
  assert.doesNotMatch(
    src,
    /getUserMedia|MediaRecorder|SpeechRecognition|fetch\(|sendBeacon|XMLHttpRequest/,
  );
});

test("writing support: recoverable at any level, every level seen is remembered, default fades with independence", () => {
  let r = M.blank();
  r = M.setSupport(r, "more");
  r = M.setSupport(r, "own");
  r = M.setSupport(r, "bogus");
  assert.equal(r.support, "own");
  assert.deepEqual(r.supportsSeen, ["more", "own"]);
});

test("draft signals: word checks only", () => {
  const s = M.draftSignals(
    "We should go Saturday since the path is paved.",
    content.teammates.jordan.evidenceWords,
  );
  assert.deepEqual([s.recommends, s.reason], [true, true]);
  assert.deepEqual(s.evidence.sort(), ["paved", "saturday"]);
  const none = M.draftSignals("Ok fine.", content.teammates.jordan.evidenceWords);
  assert.deepEqual([none.recommends, none.reason, none.evidence.length], [false, false, 0]);
});

test("transfer: independent only when done without help; first tries recorded; abandoned runs are reported", () => {
  let r = run("sofia", {
    askOrder: ["s-strong"],
    evidenceTries: [["n1", "n2"]],
    decisions: ["s-weekdays"],
    draft: "I recommend Tuesdays and Thursdays because the side gate is unlocked then.",
  });
  let e = M.evidenceReport(r, content);
  assert.equal(e.transfer.attempted, false);
  assert.match(e.recommendations.join(" "), /new-situation task was not tried/);
  r = M.transferAsk(r, content, "t-vague").r;
  r = M.transferAsk(r, content, "t-strong").r;
  r = M.transferEvidence(r, content, ["t1"]).r;
  assert.equal(M.transferStrong(r, content), true);
  assert.equal(M.transferEvidenceOk(r, content), true);
  r = {
    ...r,
    transfer: {
      ...r.transfer,
      text: "Malia can help on Wednesdays from 3:15 to 4:45.",
      done: true,
    },
  };
  e = M.evidenceReport(r, content);
  assert.equal(e.transfer.questionFirst, false);
  assert.equal(e.transfer.evidenceFirst, true);
  assert.equal(
    e.transfer.independent,
    false,
    "a vague first question means the transfer was not independent",
  );
  let clean = M.transferAsk(
    { ...r, transfer: { q: [], ev: [], text: "", help: false, done: false } },
    content,
    "t-strong",
  ).r;
  clean = M.transferEvidence(clean, content, ["t1"]).r;
  clean = {
    ...clean,
    transfer: {
      ...clean.transfer,
      text: "Malia can help on Wednesdays from 3:15 to 4:45.",
      done: true,
    },
  };
  assert.equal(M.evidenceReport(clean, content).transfer.independent, true);
  assert.equal(
    M.evidenceReport({ ...clean, transfer: { ...clean.transfer, help: true } }, content).transfer
      .independent,
    false,
  );
  const partial = M.evidenceReport(
    M.answerListen(M.chooseTeammate(M.blank(), "jordan", content), content, "l1", 0).r,
    content,
  );
  assert.equal(partial.complete, false);
  assert.equal(partial.abandonedAt, "listen");
});

/* ---------- regressions from the independent review (2026-12-12) ---------- */

const doneRun = () =>
  run("jordan", {
    askOrder: ["j-strong"],
    evidenceTries: [["n3", "n4", "n5"]],
    decisions: ["j-saturday"],
    draft: "I recommend Saturdays because the main gate path is paved and wide.",
  });

test("review #1: unselecting evidence after finishing pulls the result back; finish needs every step to hold", () => {
  let r = doneRun();
  assert.equal(r.step, 6);
  r = { ...r, evidence: ["n3", "n4"], evidenceOk: false };
  assert.equal(M.furthestAllowed(r, content), 3);
  assert.equal(M.finish({ ...r, step: 5, doneAt: 0 }, content).doneAt, 0);
  assert.equal(M.clean(JSON.parse(JSON.stringify(r)), content).step, 3);
});

test("review #3: a conflicting plan after finishing locks the result instead of drawing it", () => {
  const r = M.chooseDecision(doneRun(), content, "j-side").r;
  assert.equal(M.furthestAllowed(r, content), 5);
  assert.equal(M.outcome(r, content).gate, "");
});

test("review #4: repeated clicks are not extra tries (listen, ask, evidence check, plan)", () => {
  let r = M.chooseTeammate(M.blank(), "jordan", content);
  r = M.answerListen(r, content, "l2", 2).r;
  r = M.answerListen(r, content, "l2", 2).r;
  assert.deepEqual(r.tries.l2, [2]);
  assert.equal(r.pointer.l2, false);
  r = M.askQuestion(M.askQuestion(r, content, "j-vague").r, content, "j-vague").r;
  assert.equal(r.tries.ask.length, 1);
  r = M.submitEvidence(M.submitEvidence(r, content, ["n4"]).r, content, ["n4"]).r;
  assert.equal(r.tries.read.length, 1);
  r = M.chooseDecision(M.chooseDecision(r, content, "j-side").r, content, "j-side").r;
  assert.equal(r.tries.decide.length, 1);
});

test("review #6: the automatic writing level is not logged as help the student opened", () => {
  let r = M.setSupport(M.blank(), "some", false);
  assert.equal(r.support, "some");
  assert.deepEqual(r.supportsSeen, []);
  r = M.setSupport(r, "more");
  assert.deepEqual(r.supportsSeen, ["more"]);
});

test("review #8/#9: select-all is flagged; nonsense words do not finish the mission", () => {
  let r = M.chooseTeammate(M.blank(), "jordan", content);
  r = M.submitEvidence(
    r,
    content,
    content.notice.lines.map((l) => l.id),
  ).r;
  assert.equal(M.evidenceReport(r, content).read.selectAll, true);
  const mate = content.teammates.jordan;
  assert.equal(M.draftReady({ draft: "asdf asdf asdf asdf asdf asdf asdf asdf" }, mate), false);
  assert.equal(
    M.draftReady({ draft: "We should go on Saturday morning with the whole team." }, mate),
    true,
  );
});
