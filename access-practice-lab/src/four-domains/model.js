// Four-Domain Quest rules (/four-domains): one school situation played Listen → Speak → Read → Write.
// Pure: no DOM, no storage, no clock. The view (src/views/four-domains.js) draws and stores; node tests in
// tools/access-four-domains.test.mjs cover every rule here and the authored quests (quests-35.js, quests-68.js).
//
// Language is the mechanism:
//   Listen  the words a student catches (and only words that were really said) fill the word satchel
//   Speak   the scripted partner reacts to WHICH satchel words and which sentence frame the student used
//   Read    the right evidence sentences unlock the Write studio; a wrong pin gets feedback written for that sentence
//   Write   the checklist shows which satchel words and pinned evidence the paragraph uses (transparent hits only)
// Nothing here scores a student. Completion is never mastery; first tries are kept apart from later tries.
import { readSupport, recordAttempt, restoreSupport } from "../ui/support-fade.js";

export const STAGES = Object.freeze(["listen", "speak", "read", "write"]);
export const KEY_USES = Object.freeze(["Narrate", "Inform", "Explain", "Argue"]);
export const AREAS = Object.freeze(["Science", "Social Studies", "Math", "ELA"]);
export const MOVES = Object.freeze(["bbs", "appositive"]);

/** Support level (support-fade.js: 2 full, 1 lighter, 0 on your own) → the lab's tier names. */
export const TIER_OF_LEVEL = Object.freeze({ 2: "starting", 1: "growing", 0: "expanding" });
export const TIER_LABELS = Object.freeze({
  starting: ["Starting", "Comenzando"],
  growing: ["Growing", "Creciendo"],
  expanding: ["Expanding", "Ampliando"],
});
export const tierOf = (support) => TIER_OF_LEVEL[readSupport(support).level];
/** The lab's saved tier choice (A/B/C) as a starting support level. */
export const levelForTier = (tier) => (tier === "C" ? 0 : tier === "B" ? 1 : 2);

// Partner reactions to the sentence frame a student chose (frame.move). Authored once, shared by every quest.
export const MOVE_REPLIES = Object.freeze({
  describe: ["You described it clearly.", "Lo describiste con claridad."],
  reason: ['You gave a reason with "because."', 'Diste una razón con "because".'],
  suggest: ["You suggested a next step.", "Sugeriste un siguiente paso."],
  sequence: ["You told it in order.", "Lo contaste en orden."],
  predict: ["You said what you think will happen.", "Dijiste lo que crees que va a pasar."],
  claim: ["You said clearly what you think.", "Dijiste con claridad lo que piensas."],
  evidence: ["You used evidence to show why.", "Usaste evidencia para mostrar por qué."],
  counter: ["You answered someone who does not agree.", "Respondiste a alguien que no está de acuerdo."],
  data: ["You used numbers from the facts.", "Usaste números de los datos."],
  compare: ["You compared two results.", "Comparaste dos resultados."],
  name: ["You named who is in the story.", "Nombraste quién está en el cuento."],
});

// ── text helpers ──────────────────────────────────────────────────────────────
const norm = (s) =>
  ` ${String(s ?? "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9%,.'\s-]/g, " ")
    .replace(/[,.](?!\d)/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Simple inflected forms of one word (plant → plants, planted, planting; carry → carries). */
export function wordForms(word) {
  const w = String(word || "")
    .toLowerCase()
    .trim();
  if (!w || /\s/.test(w) || /\d/.test(w)) return [w];
  const forms = new Set([w, `${w}s`, `${w}es`, `${w}ed`, `${w}d`, `${w}ing`]);
  if (w.endsWith("e")) forms.add(`${w.slice(0, -1)}ing`);
  if (/[^aeiou]y$/.test(w)) {
    forms.add(`${w.slice(0, -1)}ies`);
    forms.add(`${w.slice(0, -1)}ied`);
  }
  if (w.endsWith("f")) forms.add(`${w.slice(0, -1)}ves`);
  return [...forms];
}

/** Does `text` contain `word` (or a simple form of it, or the whole phrase)? Case and punctuation do not matter. */
export function hasWord(text, word) {
  const t = norm(text);
  const w = norm(word).trim();
  if (!w) return false;
  if (/\s/.test(w)) return t.includes(` ${w} `) || t.includes(` ${w}s `);
  return wordForms(w).some((f) => new RegExp(`(?:^|[\\s-])${escRe(f)}(?=[\\s-]|$)`).test(t));
}

/** A satchel card appears in text as its word or one of its authored alternate forms (carrying → carried). */
export const cardIn = (text, card) => [card.w, ...(card.alt || [])].some((w) => hasWord(text, w));

export const countWords = (text) =>
  String(text ?? "")
    .trim()
    .split(/\s+/)
    .filter((w) => /[a-z0-9]/i.test(w)).length;

/** Sentences with at least two words, split on . ! ? (decimals like 1.5 stay whole). */
export const countSentences = (text) =>
  String(text ?? "")
    .split(/(?<!\d)[.!?]+(?!\d)|[.!?]+(?=\s|$)/)
    .filter((s) => countWords(s) >= 2).length;

// ── quest state ──────────────────────────────────────────────────────────────
export const emptyQuestState = (level = 2) => ({
  v: 1,
  listen: {
    played: 0,
    transcript: false,
    pick: null,
    first: null,
    tries: 0,
    solved: false,
    caught: [],
    missed: [],
    done: false,
  },
  speak: { turn: 0, turns: {}, done: false },
  read: { pins: [], wrong: [], first: null, last: null, done: false },
  write: { move: {}, para: "", published: false },
  support: { ...readSupport({ level }), restored: false },
});

const bool = (v) => v === true;
const int = (v) => (Number.isInteger(v) && v >= 0 && v < 10000 ? v : 0);
const strOrNull = (v) => (typeof v === "string" && v.length < 200 ? v : null);
const strList = (v) =>
  Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 40) : [];
const text = (v, max = 4000) => (typeof v === "string" ? v.slice(0, max) : "");
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});

/** Read a stored quest state defensively. Unknown or malformed fields fall back to a fresh state. */
export function cleanQuestState(raw, level = 2) {
  const base = emptyQuestState(level);
  const r = obj(raw);
  if (!Object.keys(r).length) return base;
  const l = obj(r.listen);
  const s = obj(r.speak);
  const rd = obj(r.read);
  const w = obj(r.write);
  const turns = {};
  for (const [k, t] of Object.entries(obj(s.turns))) {
    if (!/^\d{1,2}$/.test(k)) continue;
    const o = obj(t);
    turns[k] = {
      text: text(o.text, 600),
      sends: int(o.sends),
      quality: [0, 1, 2].includes(o.quality) ? o.quality : null,
      first: [0, 1, 2].includes(o.first) ? o.first : null,
      aloud: bool(o.aloud),
      recorded: bool(o.recorded),
      modelOpened: bool(o.modelOpened),
    };
  }
  const move = {};
  for (const [k, v] of Object.entries(obj(w.move)))
    if (/^[a-z]{1,12}$/.test(k)) move[k] = text(v, 600);
  return {
    v: 1,
    listen: {
      played: int(l.played),
      transcript: bool(l.transcript),
      pick: strOrNull(l.pick),
      first: strOrNull(l.first),
      tries: int(l.tries),
      solved: bool(l.solved),
      caught: strList(l.caught),
      missed: strList(l.missed),
      done: bool(l.done),
    },
    speak: { turn: int(s.turn), turns, done: bool(s.done) },
    read: {
      pins: strList(rd.pins),
      wrong: strList(rd.wrong),
      first: strOrNull(rd.first),
      last: strOrNull(rd.last),
      done: bool(rd.done),
    },
    write: { move, para: text(w.para, 6000), published: bool(w.published) },
    support: readSupport(r.support),
  };
}

export const stageDone = (state, stage) =>
  stage === "write" ? state.write.published === true : state[stage]?.done === true;

/** A studio opens when every studio before it is done. */
export const stageUnlocked = (state, stage) => {
  const i = STAGES.indexOf(stage);
  return i >= 0 && STAGES.slice(0, i).every((s) => stageDone(state, s));
};

/** Where the student should be: the first studio not done (Write once everything is published). */
export const currentStage = (state) => STAGES.find((s) => !stageDone(state, s)) || "write";
export const doneCount = (state) => STAGES.filter((s) => stageDone(state, s)).length;
export const questStarted = (state) =>
  state.listen.played > 0 ||
  state.listen.transcript ||
  state.listen.tries > 0 ||
  doneCount(state) > 0;

/** Bring supports back (always allowed), or step them down one level when the student asks. */
export const restoreQuestSupport = (state) => ({ ...state, support: restoreSupport() });
export function lowerQuestSupport(state) {
  const s = readSupport(state.support);
  return { ...state, support: { ...s, level: Math.max(0, s.level - 1), streak: 0, misses: 0 } };
}
/** Record one judged attempt and return { state, change } (change: "faded" | "restored" | null). */
export function noteAttempt(state, outcome) {
  const { support, change } = recordAttempt(state.support, outcome);
  return { state: { ...state, support }, change };
}

// ── Listen ───────────────────────────────────────────────────────────────────
/** The question opens once the message was heard or its words were read (the no-sound path). */
export const canAnswerListen = (state) => state.listen.played > 0 || state.listen.transcript;

/** Judge a detail-question choice. First try is recorded once; repeated clicks on the same wrong choice are not tries. */
export function answerListen(quest, state, choiceId) {
  const l = { ...state.listen };
  const option = quest.listen.options.find((o) => o.id === choiceId);
  if (!option || l.solved) return { state, ok: l.solved, option: null, counted: false };
  const ok = choiceId === quest.listen.answer;
  const counted = l.pick !== choiceId || l.tries === 0;
  if (counted) l.tries += 1;
  if (l.first == null) l.first = choiceId;
  l.pick = choiceId;
  l.solved = ok;
  let next = { ...state, listen: l };
  if (counted)
    next = noteAttempt(next, {
      correct: ok,
      firstTry: l.tries === 1,
      helpUsed: l.transcript,
    }).state;
  next.listen.done = listenDone(quest, next);
  return { state: next, ok, option, counted };
}

/** Catch a word. Only words that were really said go in the satchel; a word that was not said gets feedback. */
export function catchWord(quest, state, word) {
  const card = quest.listen.catch.find((c) => c.w === word);
  if (!card) return { state, said: false, added: false };
  const l = { ...state.listen, caught: [...state.listen.caught], missed: [...state.listen.missed] };
  if (card.said) {
    const added = !l.caught.includes(word);
    if (added) l.caught.push(word);
    const next = { ...state, listen: l };
    next.listen.done = listenDone(quest, next);
    return { state: next, said: true, added };
  }
  if (!l.missed.includes(word)) l.missed.push(word);
  return { state: { ...state, listen: l }, said: false, added: false };
}

/** Remove a word from the satchel (the student changed their mind). */
export function dropWord(quest, state, word) {
  const l = { ...state.listen, caught: state.listen.caught.filter((w) => w !== word) };
  const next = { ...state, listen: l };
  next.listen.done = listenDone(quest, next);
  return next;
}

export const minCatch = (quest) => quest.listen.minCatch || 4;
export const listenDone = (quest, state) =>
  state.listen.solved && state.listen.caught.length >= minCatch(quest);

/** Satchel word cards in quest order. */
export const satchel = (quest, state) =>
  quest.listen.catch.filter((c) => c.said && state.listen.caught.includes(c.w));

// ── Speak ────────────────────────────────────────────────────────────────────
/** Put a frame into the turn box (replacing an unfinished frame, keeping anything the student typed). */
export function insertFrame(current, frame) {
  const t = String(current ?? "").trim();
  if (!t || t.includes("___")) return frame;
  return `${t} ${frame}`;
}
/** Put a word into the first blank, or add it at the end. */
export function insertWord(current, word) {
  const t = String(current ?? "");
  if (t.includes("___")) return t.replace("___", word);
  const trimmed = t.trimEnd();
  return trimmed ? `${trimmed} ${word}` : word;
}

const frameParts = (frame) =>
  frame
    .split("___")
    .map((p) => norm(p).trim())
    .filter((p) => p.length > 2);
/** The frame a turn uses: every fixed part of the frame appears, in order. */
export function frameUsed(turn, value) {
  const t = norm(value);
  return (
    turn.frames.find((f) => {
      let at = 0;
      for (const p of frameParts(f.text)) {
        const i = t.indexOf(p, at);
        if (i < 0) return false;
        at = i + p.length;
      }
      return frameParts(f.text).length > 0;
    }) || null
  );
}

/**
 * What the partner notices in one turn: quality 2 (answers with a key word, in a frame or a full sentence),
 * 1 (a reply, but none of the turn's key words), 0 (unfinished: a blank left or too short to answer).
 */
export function analyzeTurn(turn, value, satchelCards = []) {
  const words = countWords(value);
  const blank = String(value ?? "").includes("___");
  const targets = turn.targets.filter((w) => hasWord(value, w));
  const fromSatchel = satchelCards
    .map((c) => (typeof c === "string" ? { w: c } : c))
    .filter((c) => cardIn(value, c))
    .map((c) => c.w);
  const frame = frameUsed(turn, value);
  let quality = 2;
  if (blank || words < 3) quality = 0;
  else if (!targets.length && !fromSatchel.length) quality = 1;
  else if (!frame && words < 5) quality = 1;
  return { quality, words, blank, targets, fromSatchel, frame };
}

/** The partner's scripted reply ([en, es]) for an analysis. Reacts to the frame move and to the first key word. */
export function partnerReply(turn, a) {
  if (a.quality === 0)
    return a.blank
      ? [
          "Part of your sentence is still blank. What word goes there?",
          "Una parte de tu oración está en blanco. ¿Qué palabra va ahí?",
        ]
      : [
          "I only heard a few words. Can you say a whole sentence?",
          "Solo escuché unas palabras. ¿Puedes decir una oración completa?",
        ];
  if (a.quality === 1) return turn.reply.some;
  const said = [...a.targets, ...a.fromSatchel].find((w) => turn.wordReplies?.[w]);
  const main = said ? turn.wordReplies[said] : turn.reply.strong;
  const move = a.frame ? MOVE_REPLIES[a.frame.move] : null;
  return move ? [`${move[0]} ${main[0]}`, `${move[1]} ${main[1]}`] : main;
}

/** Partner mood for the Rive/SVG portrait (future-language partner moods). */
export const partnerMood = (quality, done = false) =>
  done
    ? "celebrating"
    : quality === 2
      ? "encouraging"
      : quality === 1
        ? "clarifying"
        : quality === 0
          ? "thinking"
          : "curious";

/** Send a turn. Returns the new state and the analysis. A turn can move on after a workable reply or two tries. */
export function sendTurn(quest, state, n, value) {
  const turn = quest.speak.turns[n];
  const prev = state.speak.turns[n] || {};
  const a = analyzeTurn(turn, value, satchel(quest, state));
  const sends = int(prev.sends) + 1;
  const t = {
    ...prev,
    text: text(value, 600),
    sends,
    quality: a.quality,
    first: prev.first ?? a.quality,
  };
  let next = { ...state, speak: { ...state.speak, turns: { ...state.speak.turns, [n]: t } } };
  next = noteAttempt(next, {
    correct: a.quality === 2,
    firstTry: sends === 1,
    helpUsed: t.modelOpened === true,
  }).state;
  return { state: next, analysis: a };
}
export const turnCanMove = (t) => Boolean(t && (t.quality >= 1 || t.sends >= 2));
export function nextTurn(quest, state, n) {
  const last = n >= quest.speak.turns.length - 1;
  return {
    ...state,
    speak: { ...state.speak, turn: last ? n : n + 1, done: state.speak.done || last },
  };
}

// ── Read ─────────────────────────────────────────────────────────────────────
/** Pin a sentence. Right evidence goes on the board; a wrong pin returns that sentence's own feedback. */
export function pinSentence(quest, state, id) {
  const r = quest.read;
  const s = r.text.find((x) => x.id === id);
  if (!s || state.read.pins.includes(id))
    return { state, ok: false, sentence: s || null, counted: false };
  const ok = r.need.includes(id);
  const rd = { ...state.read, pins: [...state.read.pins], wrong: [...state.read.wrong], last: id };
  const counted = ok || !rd.wrong.includes(id);
  if (rd.first == null) rd.first = id;
  if (ok) rd.pins.push(id);
  else if (!rd.wrong.includes(id)) rd.wrong.push(id);
  rd.done = r.need.every((x) => rd.pins.includes(x));
  let next = { ...state, read: rd };
  if (counted)
    next = noteAttempt(next, {
      correct: ok,
      firstTry: rd.pins.length + rd.wrong.length === 1,
      helpUsed: false,
    }).state;
  return { state: next, ok, sentence: s, counted };
}
export const unpinSentence = (quest, state, id) => {
  const pins = state.read.pins.filter((x) => x !== id);
  return {
    ...state,
    read: { ...state.read, pins, done: quest.read.need.every((x) => pins.includes(x)) },
  };
};
export const pinnedEvidence = (quest, state) =>
  quest.read.text.filter((s) => state.read.pins.includes(s.id));

// ── Write ────────────────────────────────────────────────────────────────────
export const MOVE_FIELDS = Object.freeze({
  bbs: ["because", "but", "so"],
  appositive: ["phrase", "final"],
});
/** Planning move checks (the Writing Revolution step before the paragraph). */
export function moveChecks(quest, state) {
  const w = quest.write;
  const v = state.write.move;
  if (w.move === "bbs")
    return MOVE_FIELDS.bbs.map((k) => ({
      id: `move-${k}`,
      en: `Finish the "${k}" sentence.`,
      es: `Termina la oración con "${k}".`,
      ok: countWords(v[k]) >= 3,
    }));
  const phrase = String(v.phrase || "").trim();
  return [
    {
      id: "move-phrase",
      en: "Write an appositive. It is two or more words that rename the noun.",
      es: "Escribe una aposición. Son dos o más palabras que nombran otra vez al sustantivo.",
      ok: countWords(phrase) >= 2,
    },
    {
      id: "move-final",
      en: "Put your appositive in the sentence. Use commas around it.",
      es: "Pon tu aposición en la oración. Ponla entre comas.",
      ok:
        countWords(phrase) >= 2 &&
        String(v.final || "").includes(",") &&
        hasPhrase(v.final, phrase),
    },
  ];
}
const hasPhrase = (t, p) => norm(t).includes(norm(p).trim());

/** Which pinned evidence sentences the paragraph uses (any of the sentence's key words or phrases). */
export const evidenceUsed = (quest, state, para) =>
  pinnedEvidence(quest, state).filter((s) => (s.keys || []).some((k) => hasWord(para, k)));
export const satchelUsed = (quest, state, para) =>
  satchel(quest, state).filter((c) => cardIn(para, c));
const numbersIn = (t) => (String(t ?? "").match(/\d[\d,]*(?:\.\d+)?/g) || []).length;

/** The paragraph checklist. Each line is a visible text feature; none of them judges ideas or grades. */
export function paragraphChecks(quest, state, para = state.write.para) {
  const w = quest.write;
  const used = satchelUsed(quest, state, para);
  const ev = evidenceUsed(quest, state, para);
  const list = [
    {
      id: "sentences",
      en: `Write ${w.minSentences || 3} or more sentences (${countSentences(para)} so far).`,
      es: `Escribe ${w.minSentences || 3} oraciones o más (${countSentences(para)} hasta ahora).`,
      ok: countSentences(para) >= (w.minSentences || 3),
    },
    {
      id: "satchel",
      en: `Use 2 or more words from your satchel (${used.length} used).`,
      es: `Usa 2 o más palabras de tu bolsa (${used.length} usadas).`,
      ok: used.length >= 2,
    },
    {
      id: "evidence",
      en: `Use an idea from a sentence you pinned (${ev.length} of ${pinnedEvidence(quest, state).length}).`,
      es: `Usa una idea de una oración que fijaste (${ev.length} de ${pinnedEvidence(quest, state).length}).`,
      ok: ev.length >= 1,
    },
  ];
  for (const c of w.checks || [])
    list.push({
      id: c.id,
      en: c.en,
      es: c.es,
      ok: c.numbers ? numbersIn(para) >= c.numbers : (c.any || []).some((x) => hasWord(para, x)),
    });
  return list;
}
export const minWords = (quest) => quest.write.minWords || 25;
/** Publishing needs only length (stated on screen). The checklist is guidance, never a gate or a grade. */
export const canPublish = (quest, state, para = state.write.para) =>
  countWords(para) >= minWords(quest) && countSentences(para) >= (quest.write.minSentences || 3);

// ── content contract ─────────────────────────────────────────────────────────
const pair = (v) =>
  Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === "string" && x.trim());
const said = (quest) => quest.listen.script.join(" ");

/** Every authored quest must pass this; returns a list of problems (empty when valid). */
export function validateQuest(q) {
  const e = [];
  const need = (cond, msg) => {
    if (!cond) e.push(`${q?.id || "?"}: ${msg}`);
  };
  need(/^[a-z0-9-]+$/.test(q?.id || ""), "id is a lowercase slug");
  for (const k of ["title", "titleEs", "situation", "situationEs", "goal", "goalEs", "areaEs"])
    need(typeof q?.[k] === "string" && q[k].trim(), `has ${k}`);
  need(["3-5", "6-8"].includes(q?.band), "band is 3-5 or 6-8");
  need(AREAS.includes(q?.area), "content area is known");
  need(KEY_USES.includes(q?.klu), "Key Language Use is known");
  if (e.length) return e;
  const L = q.listen;
  need(pair(L.speaker), "listen speaker [en, es]");
  need(Array.isArray(L.script) && L.script.length >= 3, "script has 3+ lines");
  need(pair(L.question), "listen question [en, es]");
  need(
    L.options.some((o) => o.id === L.answer),
    "answer is an option",
  );
  for (const o of L.options) {
    need(typeof o.text === "string" && typeof o.es === "string", `option ${o.id} has text and es`);
    if (o.id !== L.answer) need(pair(o.feedback), `wrong option ${o.id} has its own feedback`);
  }
  need(L.hints?.length >= 2 && L.hints.every(pair), "listen has 2+ hints [en, es]");
  const heard = said(q);
  for (const c of L.catch) {
    need(c.said === hasWord(heard, c.w), `catch word "${c.w}" said=${c.said} matches the script`);
    if (c.said)
      need(
        typeof c.meaning === "string" && typeof c.es === "string",
        `"${c.w}" has meaning and es`,
      );
  }
  const saidCount = L.catch.filter((c) => c.said).length;
  need(saidCount >= minCatch(q) + 1, "more said words than the catch minimum");
  need(
    L.catch.some((c) => !c.said),
    "at least one word that was not said",
  );
  const S = q.speak;
  need(typeof S.partner?.name === "string" && pair(S.partner.role), "partner name and role");
  need(S.turns.length >= 3, "speak has 3+ turns");
  S.turns.forEach((t, i) => {
    need(pair(t.ask), `turn ${i} ask [en, es]`);
    need(
      t.frames.length >= 2 && t.frames.every((f) => f.text.includes("___") && MOVE_REPLIES[f.move]),
      `turn ${i} frames have blanks and known moves`,
    );
    need(t.targets.length >= 2, `turn ${i} has 2+ target words`);
    need(pair(t.reply?.strong) && pair(t.reply?.some), `turn ${i} replies [en, es]`);
    for (const [w, r] of Object.entries(t.wordReplies || {}))
      need(pair(r) && t.targets.includes(w), `turn ${i} word reply "${w}" is a target`);
    const m = analyzeTurn(t, t.model, []);
    need(m.quality === 2, `turn ${i} model reaches a full reply`);
    need(
      typeof t.model === "string" && typeof t.modelEs === "string",
      `turn ${i} model and modelEs`,
    );
  });
  const R = q.read;
  need(pair(R.title) && pair(R.question), "read title and question [en, es]");
  const ids = new Set(R.text.map((s) => s.id));
  need(ids.size === R.text.length, "sentence ids are unique");
  need(R.need.length >= 2 && R.need.every((id) => ids.has(id)), "2+ needed evidence ids exist");
  for (const s of R.text) {
    if (R.need.includes(s.id)) need(s.keys?.length >= 2, `evidence ${s.id} has key words`);
    else need(pair(s.feedback), `sentence ${s.id} has its own feedback`);
  }
  for (const s of R.text.filter((x) => R.need.includes(x.id)))
    need(
      s.keys.filter((k) => hasWord(s.s, k)).length >= 2,
      `evidence ${s.id} has 2+ keys that appear in the sentence`,
    );
  need(R.glossary.length >= 3, "glossary has 3+ words");
  for (const g of R.glossary)
    need(
      hasWord([R.title[0], ...R.text.map((s) => s.s)].join(" "), g.w) && pair([g.def, g.es]),
      `glossary "${g.w}" is in the text`,
    );
  need(R.hints?.length >= 2 && R.hints.every(pair), "read has 2+ hints");
  const W = q.write;
  need(MOVES.includes(W.move), "write move is known");
  if (W.move === "bbs") {
    need(typeof W.stem === "string", "bbs stem");
    for (const k of MOVE_FIELDS.bbs) need(pair(W.prompts?.[k]), `bbs prompt ${k}`);
  } else {
    need(typeof W.sentence === "string" && W.facts?.length >= 2, "appositive sentence and facts");
  }
  need(pair(W.prompt), "paragraph prompt [en, es]");
  need(W.frames?.length >= 3, "paragraph frames");
  need(typeof W.model === "string" && countSentences(W.model) >= 3, "model paragraph");
  need(W.minWords >= 15, "minWords set");
  return e;
}
