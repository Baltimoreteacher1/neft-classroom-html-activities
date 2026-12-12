// Language Mission model: pure functions, no DOM, no storage, no network. lp/assets/mission.js draws and saves;
// this file decides. Every mission is content (tools/lp/data/missions/**) run through these same rules.
// Contracts: docs/language-page/language-missions.md. Tests: tools/lp/mission.test.mjs.

export const VERSION = 1;
export const STEPS = ["meet", "listen", "ask", "read", "talk", "decide", "result"];
export const SUPPORT_LEVELS = ["own", "some", "more"];
const MIN_TALK_WORDS = 5;
const MIN_DRAFT_WORDS = 8;
const MIN_TRANSFER_WORDS = 6;

const isObj = (x) => x != null && typeof x === "object" && !Array.isArray(x);
const str = (x, max = 4000) => (typeof x === "string" ? x.slice(0, max) : "");
const bool = (x) => x === true;
const list = (x, ok, max = 40) => (Array.isArray(x) ? x.filter(ok).slice(0, max) : []);
const int = (x, lo, hi, def) => (Number.isInteger(x) && x >= lo && x <= hi ? x : def);
export const wordCount = (text) =>
  (
    str(text)
      .trim()
      .match(/[A-Za-zÀ-ÿ0-9']+/g) || []
  ).length;

/** A fresh record. */
export function blank(now = Date.now()) {
  return {
    v: VERSION,
    step: 0,
    reached: 0,
    teammate: "",
    // Every scored interaction keeps its tries in order: [0] is the first, independent try.
    tries: { l1: [], l2: [], ask: [], read: [], decide: [] },
    pointer: { l1: false, l2: false }, // the line pointer opened after two misses
    question: "",
    evidence: [],
    checked: [], // the selection last submitted with "Check my evidence"
    evidenceOk: false,
    talk: { mode: "type", text: "", said: false, checks: [false, false, false] },
    decision: "",
    support: "",
    supportsSeen: [], // every writing support level the student had on screen
    helps: { frames: false, words: false, model: false },
    draft: "",
    transfer: { q: [], ev: [], text: "", help: false, done: false },
    history: [],
    startedAt: now,
    updatedAt: now,
    doneAt: 0,
  };
}

/** Validate a stored record against the mission content. Anything malformed becomes a fresh record or a safe default. */
export function clean(raw, content) {
  const r = blank(isObj(raw) && Number.isFinite(raw.startedAt) ? raw.startedAt : Date.now());
  if (!isObj(raw) || raw.v !== VERSION) return r;
  const mates = Object.keys(content.teammates);
  r.teammate = mates.includes(raw.teammate) ? raw.teammate : "";
  const mate = content.teammates[r.teammate];
  const listenIds = new Set(content.listen.map((q) => q.id));
  const choiceOk = (qid) => (i) =>
    Number.isInteger(i) &&
    i >= 0 &&
    i < (content.listen.find((q) => q.id === qid)?.choices.length || 0);
  const qIds = new Set(mate ? mate.questions.map((q) => q.id) : []);
  const lineIds = new Set(content.notice.lines.map((l) => l.id));
  const decIds = new Set(mate ? mate.decisions.map((d) => d.id) : []);
  const t = isObj(raw.tries) ? raw.tries : {};
  for (const id of listenIds) r.tries[id] = list(t[id], choiceOk(id), 10);
  r.tries.ask = list(t.ask, (x) => qIds.has(x), 20);
  r.tries.read = list(
    t.read,
    (x) => isObj(x) && Number.isInteger(x.missing) && Number.isInteger(x.wrong),
    20,
  ).map((x) => ({ missing: x.missing, wrong: x.wrong, all: bool(x.all) }));
  r.tries.decide = list(t.decide, (x) => decIds.has(x), 20);
  for (const id of listenIds) r.pointer[id] = bool(raw.pointer?.[id]);
  r.question = qIds.has(raw.question) ? raw.question : "";
  r.evidence = [...new Set(list(raw.evidence, (x) => lineIds.has(x), 20))];
  r.checked = [...new Set(list(raw.checked, (x) => lineIds.has(x), 20))];
  r.evidenceOk = bool(raw.evidenceOk) && mate ? checkEvidence(r.evidence, mate).ok : false;
  const tk = isObj(raw.talk) ? raw.talk : {};
  r.talk = {
    mode: tk.mode === "say" ? "say" : "type",
    text: str(tk.text),
    said: bool(tk.said),
    checks: [0, 1, 2].map((i) => bool(tk.checks?.[i])),
  };
  r.decision = decIds.has(raw.decision) ? raw.decision : "";
  r.support = SUPPORT_LEVELS.includes(raw.support) ? raw.support : "";
  r.supportsSeen = [...new Set(list(raw.supportsSeen, (x) => SUPPORT_LEVELS.includes(x), 3))];
  for (const k of Object.keys(r.helps)) r.helps[k] = bool(raw.helps?.[k]);
  r.draft = str(raw.draft);
  const tr = isObj(raw.transfer) ? raw.transfer : {};
  const tq = new Set((content.transfer?.questions || []).map((q) => q.id));
  const tl = new Set((content.transfer?.sign || []).map((l) => l.id));
  r.transfer = {
    q: list(tr.q, (x) => tq.has(x), 10),
    ev: list(tr.ev, (x) => Array.isArray(x) && x.every((y) => tl.has(y)), 10).map((x) => [
      ...new Set(x),
    ]),
    text: str(tr.text, 1000),
    help: bool(tr.help),
    done: bool(tr.done),
    ...(tr.open === true ? { open: true } : {}),
    ...(Array.isArray(tr.selection) ? { selection: [...new Set(list(tr.selection, (x) => tl.has(x), 20))] } : {}),
  };
  r.history = list(
    raw.history,
    (h) => isObj(h) && mates.includes(h.teammate) && Number.isFinite(h.at),
    10,
  ).map((h) => ({
    teammate: h.teammate,
    decision: str(h.decision, 40),
    at: h.at,
    done: bool(h.done),
    right: int(h.right, 0, 99, 0),
    total: int(h.total, 0, 99, 0),
  }));
  r.doneAt = Number.isFinite(raw.doneAt) && raw.doneAt > 0 ? raw.doneAt : 0;
  r.updatedAt = Number.isFinite(raw.updatedAt) ? raw.updatedAt : r.startedAt;
  // Steps can only be where the record's own answers allow: a tampered or stale "reached" is pulled back.
  r.reached = Math.min(int(raw.reached, 0, STEPS.length - 1, 0), furthestAllowed(r, content));
  r.step = Math.min(int(raw.step, 0, STEPS.length - 1, 0), r.reached);
  return r;
}

/* ---------- step rules ---------- */

export const listenCorrect = (r, content, qid) => {
  const q = content.listen.find((x) => x.id === qid);
  return Boolean(q && r.tries[qid].some((i) => q.choices[i]?.correct));
};
const strongAsked = (r, mate) =>
  mate?.questions.find((q) => q.id === r.question)?.quality === "strong";
export const talkReady = (r) =>
  r.talk.checks.every(Boolean) &&
  (r.talk.mode === "say" ? r.talk.said : wordCount(r.talk.text) >= MIN_TALK_WORDS);
export function decisionOk(r, mate) {
  const d = mate?.decisions.find((x) => x.id === r.decision);
  return Boolean(d && d.verdict !== "conflicts");
}
/** At least one full sentence that says what to do or names evidence: eight nonsense tokens do not finish the mission. */
export function draftReady(r, mate) {
  if (wordCount(r.draft) < MIN_DRAFT_WORDS) return false;
  const s = draftSignals(r.draft, mate?.evidenceWords || []);
  return s.recommends || s.evidence.length > 0;
}

/** True when the student may leave step `i` forward. One rule per step, so the Next button never lies. */
export function stepComplete(r, content, i) {
  const mate = content.teammates[r.teammate];
  switch (STEPS[i]) {
    case "meet":
      return Boolean(mate);
    case "listen":
      return content.listen.every((q) => listenCorrect(r, content, q.id));
    case "ask":
      return strongAsked(r, mate);
    case "read":
      return Boolean(mate) && r.evidenceOk;
    case "talk":
      return talkReady(r);
    case "decide":
      return decisionOk(r, mate) && draftReady(r, mate);
    default:
      return false;
  }
}
export function furthestAllowed(r, content) {
  let i = 0;
  while (i < STEPS.length - 1 && stepComplete(r, content, i)) i++;
  return i;
}

/* ---------- actions (each returns a new record plus what to tell the student) ---------- */

const touch = (r, patch) => ({ ...r, ...patch, updatedAt: Date.now() });

export function chooseTeammate(r, id, content) {
  if (!content.teammates[id] || r.teammate === id) return r;
  // A new teammate is a new run: question, evidence, explanation, plan and writing start again. The finished or
  // abandoned run is archived (with its first tries), so a guessed first round never disappears from the report.
  const history = [...r.history];
  if (r.teammate && r.tries.ask.length) {
    const e = evidenceReport(r, content);
    history.push({
      teammate: r.teammate,
      decision: r.decision,
      at: Date.now(),
      done: r.doneAt > 0,
      right: e.firstTryRight,
      total: e.firstTryTotal,
    });
  }
  return touch(r, {
    teammate: id,
    question: "",
    evidence: [],
    checked: [],
    evidenceOk: false,
    decision: "",
    talk: { mode: r.talk.mode, text: "", said: false, checks: [false, false, false] },
    draft: "",
    support: "",
    supportsSeen: [],
    tries: { ...r.tries, ask: [], read: [], decide: [] },
    reached: Math.min(r.reached, STEPS.indexOf("ask")),
    doneAt: 0,
    history: history.slice(-10),
  });
}

export function answerListen(r, content, qid, choice) {
  const q = content.listen.find((x) => x.id === qid);
  const c = q?.choices[choice];
  if (!c) return { r, result: null };
  // A repeat of a choice already tried (double click, second tap) is not another try.
  if (listenCorrect(r, content, qid) || r.tries[qid].includes(choice))
    return { r, result: { correct: c.correct, feedback: c.feedback, code: c.code || "", repeat: true, pointer: r.pointer[qid] } };
  const tries = [...r.tries[qid], choice];
  const misses = tries.filter((i) => !q.choices[i].correct).length;
  const next = touch(r, { tries: { ...r.tries, [qid]: tries } });
  // After two misses the pointer to the line opens, and the try is recorded as supported.
  if (!c.correct && misses >= 2) next.pointer = { ...next.pointer, [qid]: true };
  return {
    r: next,
    result: {
      correct: c.correct,
      feedback: c.feedback,
      code: c.code || "",
      pointer: next.pointer[qid],
    },
  };
}

export function askQuestion(r, content, qid) {
  const mate = content.teammates[r.teammate];
  const q = mate?.questions.find((x) => x.id === qid);
  if (!q) return { r, result: null };
  if (r.question === qid) return { r, result: q };
  const next = touch(r, { question: qid, tries: { ...r.tries, ask: [...r.tries.ask, qid] } });
  return { r: next, result: q };
}

/** Per-line verdicts for a selection: what supports, what is missing, what does not answer. */
export function checkEvidence(selected, mate) {
  const sel = new Set(selected);
  const verdicts = Object.entries(mate.evidence).map(([id, [verdict, en, es]]) => ({
    id,
    verdict,
    en,
    es,
    selected: sel.has(id),
  }));
  const missing = verdicts.filter((v) => v.verdict === "key" && !v.selected);
  const wrong = verdicts.filter((v) => v.verdict === "no" && v.selected);
  return { ok: missing.length === 0 && wrong.length === 0, verdicts, missing, wrong };
}

export function submitEvidence(r, content, selected) {
  const mate = content.teammates[r.teammate];
  if (!mate) return { r, result: null };
  const ids = [...new Set(selected)].filter((id) => id in mate.evidence);
  const result = checkEvidence(ids, mate);
  const same = r.tries.read.length > 0 && [...ids].sort().join() === [...r.checked].sort().join();
  if (same) return { r: { ...r, evidence: ids, evidenceOk: result.ok }, result };
  const next = touch(r, {
    evidence: ids,
    checked: ids,
    evidenceOk: result.ok,
    tries: {
      ...r.tries,
      read: [
        ...r.tries.read,
        { missing: result.missing.length, wrong: result.wrong.length, all: ids.length === Object.keys(mate.evidence).length },
      ],
    },
  });
  return { r: next, result };
}

export function chooseDecision(r, content, id) {
  const mate = content.teammates[r.teammate];
  const d = mate?.decisions.find((x) => x.id === id);
  if (!d) return { r, result: null };
  if (r.decision === id) return { r, result: d };
  return {
    r: touch(r, { decision: id, tries: { ...r.tries, decide: [...r.tries.decide, id] } }),
    result: d,
  };
}

/** Writing support: start without frames when the student has shown independence on the scored steps; any level can be
 *  chosen at any time (recovery), and every level the student had on screen is remembered. */
export function defaultSupport(r, content) {
  if (r.support) return r.support;
  const firstTries = content.listen.map((q) => q.choices[r.tries[q.id][0]]?.correct === true);
  const evidenceFirst =
    r.tries.read[0] && r.tries.read[0].missing === 0 && r.tries.read[0].wrong === 0;
  return firstTries.every(Boolean) && evidenceFirst ? "own" : "some";
}
/** `chosen` = the student picked it. The automatic starting level is shown but not logged as help the student asked for. */
export function setSupport(r, level, chosen = true) {
  if (!SUPPORT_LEVELS.includes(level)) return r;
  return touch(r, {
    support: level,
    supportsSeen: chosen ? [...new Set([...r.supportsSeen, level])] : r.supportsSeen,
  });
}

/** What a draft shows, by words only. Never a score; the student sees exactly these three checks. */
export function draftSignals(text, evidenceWords = []) {
  const t = ` ${str(text).toLowerCase().replace(/[’]/g, "'")} `;
  const found = evidenceWords.filter((w) => t.includes(w.toLowerCase()));
  return {
    words: wordCount(text),
    recommends: /\b(recommend|suggest|should|propose|plan is|let's|we can)\b/.test(t),
    evidence: [...new Set(found)],
    reason: /\b(because|so|since|that means|this means)\b/.test(t),
  };
}

export function finish(r, content, now = Date.now()) {
  const last = STEPS.length - 1;
  if (furthestAllowed(r, content) !== last) return r; // every step's answers must still hold, not only the last one
  return touch(r, { step: last, reached: last, doneAt: r.doneAt || now });
}

/* ---------- transfer: same skill, new situation, supports closed ---------- */

export function transferAsk(r, content, qid) {
  const q = content.transfer.questions.find((x) => x.id === qid);
  if (!q) return { r, result: null };
  return { r: touch(r, { transfer: { ...r.transfer, q: [...r.transfer.q, qid] } }), result: q };
}
/** One rule for the transfer sign, used for the check and for reading a saved check back. */
export function judgeTransfer(content, selected) {
  const sign = content.transfer.sign;
  const sel = new Set(selected);
  const missing = sign.filter((l) => l.verdict === "key" && !sel.has(l.id));
  const wrong = sign.filter((l) => l.verdict === "no" && sel.has(l.id));
  return { ok: !missing.length && !wrong.length, missing, wrong };
}
export function transferEvidence(r, content, selected) {
  const sel = [...new Set(selected.filter((id) => content.transfer.sign.some((l) => l.id === id)))];
  return {
    r: touch(r, { transfer: { ...r.transfer, ev: [...r.transfer.ev, sel] } }),
    result: judgeTransfer(content, sel),
  };
}
export const transferStrong = (r, content) =>
  r.transfer.q.some(
    (id) => content.transfer.questions.find((q) => q.id === id)?.quality === "strong",
  );
export const transferEvidenceOk = (r, content) => {
  const last = r.transfer.ev.at(-1);
  return Boolean(last) && judgeTransfer(content, last).ok;
};
export const transferTextReady = (r) => wordCount(r.transfer.text) >= MIN_TRANSFER_WORDS;

/* ---------- outcome and evidence ---------- */

/** The plan the map draws. Comes only from the student's own teammate and decision. */
export function outcome(r, content) {
  const mate = content.teammates[r.teammate];
  const d = mate?.decisions.find((x) => x.id === r.decision && x.verdict !== "conflicts");
  if (!mate || !d) return { teammate: r.teammate, gate: "", when: "", whenEs: "", pending: false };
  return {
    teammate: r.teammate,
    gate: d.map.gate,
    when: d.map.when,
    whenEs: d.map.whenEs || "",
    pending: Boolean(d.map.pending),
  };
}

const firstTryOf = (tries, isRight) => (tries.length ? isRight(tries[0]) : null);

/** Evidence of learning on this device, as observations (what happened) and possible reasons (to check, not facts).
 *  Completion, time and repeated correct answers never count as independence. */
export function evidenceReport(r, content) {
  const mate = content.teammates[r.teammate];
  const listen = content.listen.map((q) => {
    const tries = r.tries[q.id];
    const misses = tries.filter((i) => !q.choices[i].correct).map((i) => q.choices[i].code);
    return {
      id: q.id,
      firstTry: firstTryOf(tries, (i) => q.choices[i].correct === true),
      afterFeedback: listenCorrect(r, content, q.id) && tries.length > 1,
      tries: tries.length,
      pointer: r.pointer[q.id],
      codes: misses,
    };
  });
  const askQ = (id) => mate?.questions.find((q) => q.id === id);
  const ask = {
    firstTry: firstTryOf(r.tries.ask, (id) => askQ(id)?.quality === "strong"),
    revised: r.tries.ask.length > 1 && askQ(r.tries.ask.at(-1))?.quality === "strong",
    tried: r.tries.ask.map((id) => askQ(id)?.quality || "unknown"),
  };
  const read = {
    firstTry: firstTryOf(r.tries.read, (x) => x.missing === 0 && x.wrong === 0),
    tries: r.tries.read.length,
    incomplete: r.tries.read.some((x) => x.missing > 0),
    offTopic: r.tries.read.some((x) => x.wrong > 0),
    selectAll: r.tries.read.some((x) => x.all),
    ok: r.evidenceOk,
  };
  const decQ = (id) => mate?.decisions.find((d) => d.id === id);
  const decide = {
    firstTry: firstTryOf(r.tries.decide, (id) => decQ(id)?.verdict !== "conflicts"),
    tries: r.tries.decide.length,
    conflicts: r.tries.decide.filter((id) => decQ(id)?.verdict === "conflicts").length,
    ok: decisionOk(r, mate),
  };
  const signals = draftSignals(r.draft, mate?.evidenceWords || []);
  const t = content.transfer;
  const transfer = t
    ? {
        attempted: r.transfer.q.length > 0,
        done: r.transfer.done,
        questionFirst: firstTryOf(
          r.transfer.q,
          (id) => t.questions.find((q) => q.id === id)?.quality === "strong",
        ),
        evidenceFirst: firstTryOf(r.transfer.ev, (ev) => judgeTransfer(content, ev).ok),
        help: r.transfer.help,
        // Independent transfer = finished with help closed AND right on the first try at both choices. Guessing through
        // the question or the sign does not count.
        independent: false,
      }
    : null;
  if (transfer) transfer.independent = transfer.done && !transfer.help && transfer.questionFirst === true && transfer.evidenceFirst === true;
  // Scored first tries (each null when not attempted).
  const firsts = [
    ...listen.map((x) => x.firstTry),
    ask.firstTry,
    read.firstTry,
    decide.firstTry,
  ].filter((x) => x !== null);
  const supportsUsed = [
    ...Object.entries(r.helps)
      .filter(([, v]) => v)
      .map(([k]) => k),
    ...r.supportsSeen.filter((s) => s !== "own").map((s) => `writing:${s}`),
    ...listen.filter((x) => x.pointer).map((x) => `pointer:${x.id}`),
  ];
  return {
    complete: r.doneAt > 0,
    abandonedAt: r.doneAt ? "" : STEPS[Math.max(r.reached, furthestAllowed(r, content))],
    firstTryRight: firsts.filter(Boolean).length,
    firstTryTotal: firsts.length,
    listen,
    ask,
    read,
    decide,
    writing: { support: r.support, supportsSeen: r.supportsSeen, signals },
    history: r.history,
    supportsUsed,
    transfer,
    recommendations: recommend({ listen, ask, read, decide, signals, transfer, supportsUsed }),
  };
}

/** Next instructional steps from the observations. Each says what it rests on; none is a level or a score. */
function recommend({ listen, ask, read, decide, signals, transfer, supportsUsed }) {
  const out = [];
  const codes = listen.flatMap((x) => x.codes);
  if (codes.includes("where-not-when"))
    out.push(
      "Possible confusion between where and when information: practice sorting message details into place and time.",
    );
  if (codes.includes("stated-detail") || codes.includes("off-question"))
    out.push(
      "Chose a detail the message already made clear, or one that answers a different question: practice restating the question before answering.",
    );
  if (codes.includes("surface-link"))
    out.push(
      "Matched a related word (shoes) rather than the cause (gravel): ask the student to explain why each detail matters.",
    );
  if (ask.firstTry === false && ask.revised)
    out.push(
      "Revised a vague or off-target question after seeing the reply: model naming the place, the need and an alternative in a question.",
    );
  if (read.incomplete)
    out.push(
      "Evidence was incomplete on an earlier try: practice checking that every part of the question has a detail.",
    );
  if (read.selectAll)
    out.push(
      "Selected every sentence on a check, which suggests sorting by trial rather than by meaning: ask which sentence answers which part of the question.",
    );
  if (read.offTopic)
    out.push(
      'Selected topic-related details that do not answer the question: practice the test "does this answer what we asked?"',
    );
  if (decide.conflicts)
    out.push(
      "Chose a plan the evidence did not support (it conflicted with a need or was not needed): practice checking a plan against every stated fact and need.",
    );
  if (signals.words && !signals.evidence.length)
    out.push(
      "The written recommendation names no detail from the evidence: conference on adding one.",
    );
  if (signals.words && !signals.reason)
    out.push(
      "The recommendation has no reason word: practice because / but / so sentence expansion.",
    );
  if (transfer?.independent)
    out.push(
      "Transfer task done without help and right on the first try: try a new situation with less familiar wording.",
    );
  else if (transfer && !transfer.attempted)
    out.push("The new-situation task was not tried: use it to check transfer before moving on.");
  if (supportsUsed.length >= 3 && !transfer?.independent)
    out.push("Used several supports: next time, start with fewer and add them only when stuck.");
  return out;
}
