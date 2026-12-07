// Domain Lab: pure rules for the context activities (listening scenes, partner talk, reading graphics, TWR
// planning). No DOM, so the Node tests and the view use the same code. Every check reports only what it can
// actually detect in the learner's work (a word is present, an order matches the text, a part is filled in).
// Nothing here scores proficiency, and nothing is timed or sent anywhere.
import { ruleMet, wordList } from "../twr/model.js";

export const DL_DOMAINS = Object.freeze(["Listening", "Speaking", "Reading", "Writing"]);
export const DL_BANDS = Object.freeze(["3-5", "6-8"]);
export const KINDS = Object.freeze({
  Listening: ["scene"],
  Speaking: ["partner"],
  Reading: ["process", "sequence", "causeEffect", "structure", "vocab"],
  Writing: ["expand", "bbs", "appositive", "sequence", "spo", "claim", "revise"],
});

export const emptyTaskState = () => ({
  read: false,
  played: 0,
  pick: null,
  order: null,
  picks: {},
  tries: 0,
  hints: 0,
  solved: false,
  turn: 0,
  turns: {},
  text: {},
  checked: false,
  done: false,
});

/** Merge a stored task state over the empty shape; anything malformed falls back to the default. */
export function cleanTaskState(raw) {
  const base = emptyTaskState();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const out = { ...base };
  for (const k of ["read", "solved", "checked", "done"]) out[k] = raw[k] === true;
  for (const k of ["played", "tries", "hints", "turn"])
    out[k] = Number.isInteger(raw[k]) && raw[k] >= 0 ? raw[k] : 0;
  out.pick = typeof raw.pick === "string" ? raw.pick : null;
  out.order =
    Array.isArray(raw.order) && raw.order.every((x) => typeof x === "string") ? raw.order : null;
  for (const k of ["picks", "turns", "text"])
    out[k] = raw[k] && typeof raw[k] === "object" && !Array.isArray(raw[k]) ? raw[k] : {};
  return out;
}

// ── ordering ──────────────────────────────────────────────────────────────────
/** A deterministic shuffle that never returns the original order (when there are 2+ items). */
export function startOrder(ids, seed = 7) {
  const out = [...ids];
  let s = seed >>> 0 || 7;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out.length > 1 && out.every((x, i) => x === ids[i])) out.push(out.shift());
  return out;
}

/** Move one id up (-1) or down (+1). Returns a new array; out-of-range moves return a copy unchanged. */
export function moveItem(order, id, dir) {
  const out = [...order];
  const i = out.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= out.length) return out;
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

/** Positional check: each slot is right when the learner's id matches the text's order. */
export function checkOrder(correct, order) {
  const got = Array.isArray(order) ? order : [];
  const slots = correct.map((id, i) => got[i] === id);
  const right = slots.filter(Boolean).length;
  return {
    ok: right === correct.length && got.length === correct.length,
    right,
    total: correct.length,
    slots,
  };
}

/** Slot check: `slots` = [{ id, answer }], `picks` = { id: chosen }. */
export function checkSlots(slots, picks = {}) {
  const wrong = slots.filter((s) => picks[s.id] !== s.answer).map((s) => s.id);
  const empty = slots.filter((s) => !picks[s.id]).map((s) => s.id);
  return {
    ok: wrong.length === 0,
    right: slots.length - wrong.length,
    total: slots.length,
    wrong,
    empty,
  };
}

// ── listening ─────────────────────────────────────────────────────────────────
/** The scene's outcome layer (where the book went, what the experiment showed) appears only after a right answer. */
export const outcomeVisible = (state) => state.solved === true;

/** Learners answer after hearing the message at least once (the transcript stays available as a reading fallback). */
export const canAnswerListening = (state, { speechAvailable = true } = {}) =>
  !speechAvailable || state.played > 0;

export function checkListening(task, state) {
  if (task.answerType === "order")
    return checkOrder(
      task.steps.map((s) => s.id),
      state.order,
    );
  return { ok: state.pick === task.answer, right: state.pick === task.answer ? 1 : 0, total: 1 };
}

// ── speaking ──────────────────────────────────────────────────────────────────
/**
 * Progressive independence across the turns of one conversation: frames open on the first turn, folded on the
 * middle turns, key words only on the next to last, and nothing on the final turn. A learner can always open
 * the rehearsal frames again on the first turns; the final turn is their own.
 */
export function supportForTurn(i, total) {
  if (total <= 1) return "frames";
  if (i === 0) return "frames";
  if (i === total - 1) return "independent";
  if (i === total - 2 && total > 2) return "words";
  return "folded";
}

export const SPEAKING_CHECKS = Object.freeze([
  {
    id: "answer",
    en: "I answered what my partner asked.",
    es: "Respondí lo que preguntó mi compañero.",
  },
  { id: "reason", en: "I gave a reason or a detail.", es: "Di una razón o un detalle." },
  { id: "words", en: "I used a word from the scenario.", es: "Usé una palabra de la situación." },
  {
    id: "clear",
    en: "I spoke in full sentences, loud and clear.",
    es: "Hablé con oraciones completas, fuerte y claro.",
  },
]);

/** A turn is finished when the learner responded (a recording or "I said it aloud") and used the self-check. */
export function turnStatus(turnState = {}) {
  const responded = turnState.recorded === true || turnState.aloud === true;
  const checks = turnState.checks || {};
  const checked = SPEAKING_CHECKS.filter((c) => checks[c.id]).map((c) => c.id);
  const missing = SPEAKING_CHECKS.filter((c) => !checks[c.id]).map((c) => c.id);
  return { responded, checked, missing, ready: responded && checked.length > 0 };
}

// ── reading ───────────────────────────────────────────────────────────────────
export function checkReading(task, state) {
  if (task.kind === "sequence")
    return checkOrder(
      task.events.map((e) => e.id),
      state.order,
    );
  return checkSlots(task.slots, state.picks);
}

// ── writing ───────────────────────────────────────────────────────────────────
const STOP = new Set(
  "a an the and or but so because of to in on at for with from by is are was were be it its this that these those they them he she his her we our you your i my as into than then".split(
    " ",
  ),
);
export const contentWords = (text) => wordList(text).filter((w) => w.length > 2 && !STOP.has(w));
const sentences = (text) =>
  String(text || "")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
const isSentence = (t) => ruleMet({ cap: true }, t) && ruleMet({ end: true }, t);
/** True when `text` reuses at least `min` content words from `source` (the learner built on their own notes). */
export function reuses(text, source, min = 1) {
  const have = new Set(contentWords(text));
  const want = [...new Set(contentWords(source))];
  if (!want.length) return false;
  return want.filter((w) => have.has(w)).length >= Math.min(min, want.length);
}
/** Share of `part`'s content words found in one sentence of `source` (evidence that really comes from the text). */
export function fromSource(part, source) {
  const words = [...new Set(contentWords(part))];
  if (words.length < 2) return false;
  return sentences(source).some((s) => {
    const have = new Set(contentWords(s));
    return words.filter((w) => have.has(w)).length / words.length >= 0.6;
  });
}

export const TRANSITIONS = Object.freeze([
  "first",
  "next",
  "then",
  "after",
  "afterward",
  "later",
  "finally",
  "last",
  "second",
  "third",
  "meanwhile",
  "before",
  "during",
  "eventually",
]);
export const REASONING = Object.freeze([
  "because",
  "this shows",
  "this means",
  "which means",
  "so",
  "therefore",
  "as a result",
  "this proves",
]);
export const CONNECTIVES = Object.freeze([
  "because",
  "but",
  "so",
  "although",
  "however",
  "therefore",
  "since",
  "while",
  "unless",
]);

const c = (id, en, es, ok) => ({ id, en, es, ok: Boolean(ok) });

/**
 * The live checklist for one TWR writing task. Each line is something the code can see in the text.
 * `t` is the learner's text map (field id -> string).
 */
export function writingChecks(task, t = {}) {
  const v = (k) => String(t[k] || "").trim();
  const final = v("final");
  switch (task.kind) {
    case "expand": {
      const filled = task.questions.filter((q) => wordList(v(q.id)).length > 0);
      const used = filled.filter((q) => reuses(final, v(q.id)));
      return [
        c(
          "notes",
          `Answered ${task.need} or more question words (${filled.length} so far)`,
          `Respondiste ${task.need} o más preguntas (${filled.length} hasta ahora)`,
          filled.length >= task.need,
        ),
        c(
          "kernel",
          "Your sentence keeps the kernel's subject",
          "Tu oración conserva el sujeto de la oración base",
          reuses(final, task.subject),
        ),
        c(
          "used",
          `Your sentence uses words from ${task.need} of your answers (${used.length} so far)`,
          `Tu oración usa palabras de ${task.need} de tus respuestas (${used.length} hasta ahora)`,
          used.length >= task.need,
        ),
        c(
          "form",
          "One sentence: capital letter and end mark",
          "Una oración: mayúscula y signo final",
          isSentence(final) && sentences(final).length === 1,
        ),
      ];
    }
    case "bbs": {
      const stem = task.stem;
      const part = (k) => v(k);
      const real = (k) => wordList(part(k)).length >= 3 && !reuses(stem, part(k), 99);
      return [
        c(
          "because",
          "Because part has 3 or more words",
          "La parte con because tiene 3 o más palabras",
          real("because"),
        ),
        c(
          "but",
          "But part has 3 or more words",
          "La parte con but tiene 3 o más palabras",
          real("but"),
        ),
        c(
          "so",
          "So part has 3 or more words",
          "La parte con so tiene 3 o más palabras",
          real("so"),
        ),
        c(
          "different",
          "The three endings are different",
          "Los tres finales son diferentes",
          new Set(["because", "but", "so"].map((k) => part(k).toLowerCase())).size === 3,
        ),
      ];
    }
    case "appositive": {
      const phrase = v("phrase");
      const low = final.toLowerCase();
      const noun = task.noun.toLowerCase();
      const at = low.indexOf(`${noun},`);
      const closes = at >= 0 && low.indexOf(",", at + noun.length + 1) > at;
      return [
        c(
          "phrase",
          "Your appositive has 2 or more words",
          "Tu aposición tiene 2 o más palabras",
          wordList(phrase).length >= 2,
        ),
        c(
          "place",
          `A comma comes right after "${task.noun}"`,
          `Hay una coma justo después de "${task.noun}"`,
          at >= 0,
        ),
        c(
          "close",
          "A second comma (or the end mark) closes the appositive",
          "Una segunda coma (o el signo final) cierra la aposición",
          closes ||
            (at >= 0 &&
              phrase.length > 0 &&
              low
                .replace(/[.!?]["')]?$/, "")
                .endsWith(phrase.toLowerCase().replace(/[.,!?]+$/, "")) &&
              /[.!?]["')]?$/.test(final)),
        ),
        c(
          "uses",
          "Your sentence includes your appositive",
          "Tu oración incluye tu aposición",
          phrase && low.includes(phrase.toLowerCase().replace(/[.,]$/, "")),
        ),
        c("form", "Capital letter and end mark", "Mayúscula y signo final", isSentence(final)),
      ];
    }
    case "sequence": {
      const order = checkOrder(
        task.events.map((e) => e.id),
        t.__order || null,
      );
      const words = new Set(wordList(final));
      const trans = TRANSITIONS.filter((w) => words.has(w));
      const covered = task.events.filter((e) => reuses(final, e.key));
      return [
        c(
          "order",
          "Events are in the order the text gives",
          "Los sucesos están en el orden del texto",
          order.ok,
        ),
        c(
          "transitions",
          `Uses 3 or more time words (${trans.length} so far)`,
          `Usa 3 o más palabras de tiempo (${trans.length} hasta ahora)`,
          trans.length >= 3,
        ),
        c(
          "events",
          `Tells every event (${covered.length} of ${task.events.length})`,
          `Cuenta cada suceso (${covered.length} de ${task.events.length})`,
          covered.length === task.events.length,
        ),
        c(
          "form",
          "Written in sentences",
          "Escrito en oraciones",
          sentences(final).length >= 3 && isSentence(sentences(final).at(-1) || ""),
        ),
      ];
    }
    case "spo": {
      const notes = ["d1", "d2", "d3"].map(v);
      const short = notes.every((n) => wordList(n).length >= 1 && wordList(n).length <= 8);
      const covered = notes.filter((n) => n && reuses(final, n));
      return [
        c(
          "topic",
          "Topic sentence is a full sentence",
          "La oración temática es una oración completa",
          isSentence(v("ts")) && wordList(v("ts")).length >= 5,
        ),
        c(
          "notes",
          "Three detail notes, each 8 words or fewer",
          "Tres notas de detalle, cada una de 8 palabras o menos",
          short,
        ),
        c(
          "concluding",
          "Concluding sentence is a full sentence",
          "La oración de cierre es una oración completa",
          isSentence(v("cs")) && wordList(v("cs")).length >= 4,
        ),
        c(
          "paragraph",
          `Paragraph uses all three notes (${covered.length} of 3)`,
          `El párrafo usa las tres notas (${covered.length} de 3)`,
          covered.length === 3,
        ),
        c(
          "sentences",
          "Paragraph has 5 or more sentences",
          "El párrafo tiene 5 o más oraciones",
          sentences(final).length >= 5,
        ),
      ];
    }
    case "claim": {
      const src = task.source.join(" ");
      const low = ` ${v("reason").toLowerCase()} `;
      return [
        c(
          "claim",
          "Claim is a full sentence about the question",
          "La afirmación es una oración completa sobre la pregunta",
          isSentence(v("claim")) && reuses(v("claim"), task.question),
        ),
        c(
          "e1",
          "Evidence 1 comes from the text",
          "La evidencia 1 viene del texto",
          fromSource(v("e1"), src),
        ),
        c(
          "e2",
          "Evidence 2 comes from the text",
          "La evidencia 2 viene del texto",
          fromSource(v("e2"), src) && v("e2").toLowerCase() !== v("e1").toLowerCase(),
        ),
        c(
          "reason",
          "Reasoning links evidence to the claim (because, this shows ...)",
          "El razonamiento une la evidencia con la afirmación (because, this shows ...)",
          REASONING.some((w) => low.includes(` ${w} `)) && wordList(v("reason")).length >= 6,
        ),
      ];
    }
    case "revise": {
      const before = task.draft.join(" ");
      const was = new Set(wordList(before));
      const added = wordList(final).filter((w) => !was.has(w));
      const conn = (txt) => CONNECTIVES.filter((w) => new Set(wordList(txt)).has(w)).length;
      const trans = (txt) => TRANSITIONS.filter((w) => new Set(wordList(txt)).has(w)).length;
      const changed = sentences(final).filter((s) => !sentences(before).includes(s)).length;
      return [
        c(
          "changed",
          `Changed 2 or more sentences (${changed} so far)`,
          `Cambiaste 2 o más oraciones (${changed} hasta ahora)`,
          changed >= 2,
        ),
        c(
          "connective",
          "Added a connective (because, but, so, although ...)",
          "Agregaste un conector (because, but, so, although ...)",
          conn(final) > conn(before),
        ),
        c(
          "transition",
          "Added a transition word",
          "Agregaste una palabra de transición",
          trans(final) > trans(before),
        ),
        c(
          "detail",
          `Added 8 or more new words of detail (${added.length} so far)`,
          `Agregaste 8 o más palabras nuevas de detalle (${added.length} hasta ahora)`,
          added.length >= 8,
        ),
      ];
    }
    default:
      return [];
  }
}

export const writingComplete = (task, t) => {
  const list = writingChecks(task, t);
  return list.length > 0 && list.every((x) => x.ok);
};

/** Fields a writing task asks for, in the order they appear. "final" is always the learner's own sentence or paragraph. */
export function writingFields(task) {
  switch (task.kind) {
    case "expand":
      return [...task.questions.map((q) => q.id), "final"];
    case "bbs":
      return ["because", "but", "so"];
    case "appositive":
      return ["phrase", "final"];
    case "sequence":
      return ["final"];
    case "spo":
      return ["ts", "d1", "d2", "d3", "cs", "final"];
    case "claim":
      return ["claim", "e1", "e2", "reason"];
    case "revise":
      return ["final"];
    default:
      return [];
  }
}

// ── content validation (used by the Node test on every task) ─────────────────
export function validateTask(task) {
  const errs = [];
  const need = (cond, msg) => {
    if (!cond) errs.push(`${task?.id || "?"}: ${msg}`);
  };
  need(task && typeof task.id === "string" && /^[a-z0-9-]+$/.test(task.id), "id is kebab-case");
  need(DL_DOMAINS.includes(task?.domain), "domain");
  need(KINDS[task?.domain]?.includes(task?.kind), `kind ${task?.kind} fits ${task?.domain}`);
  need(typeof task?.title === "string" && task.title.length > 3, "title");
  need(Array.isArray(task?.hints) && task.hints.length === 3, "three hint rungs");
  if (!task || errs.length) return errs;
  if (task.domain === "Listening") {
    need(Array.isArray(task.script) && task.script.length >= 2, "script lines");
    need(
      task.scene &&
        typeof task.scene.setting === "string" &&
        Array.isArray(task.scene.props) &&
        task.scene.props.length >= 2,
      "scene props",
    );
    need(typeof task.outcome?.caption === "string", "outcome caption");
    if (task.answerType === "order")
      need(Array.isArray(task.steps) && task.steps.length >= 3, "order steps");
    else {
      need(
        Array.isArray(task.options) && task.options.some((o) => o.id === task.answer),
        "answer is an option",
      );
      need(
        task.scene.props.some((p) => p.id === task.outcome.highlight),
        "outcome highlights a prop",
      );
      need(
        task.options.every((o) => task.scene.props.some((p) => p.id === o.id)),
        "every option is drawn in the scene, so the picture alone cannot give the answer",
      );
    }
    const spoken = task.script.join(" ").toLowerCase();
    need(!task.scene.props.some((p) => p.tag), "props carry no answer tags");
    need(spoken.length > 40, "script is a real message");
  }
  if (task.domain === "Speaking") {
    need(Array.isArray(task.turns) && task.turns.length >= 3, "three or more turns");
    need(task.partner && typeof task.partner.name === "string", "partner name");
    for (const [i, tn] of (task.turns || []).entries()) {
      need(typeof tn.partner === "string" && tn.partner.length > 10, `turn ${i} partner line`);
      need(Array.isArray(tn.frames) && tn.frames.length >= 1, `turn ${i} frames`);
      need(Array.isArray(tn.words) && tn.words.length >= 2, `turn ${i} key words`);
    }
  }
  if (task.domain === "Reading") {
    need(
      Array.isArray(task.passage) && task.passage.join(" ").split(/\s+/).length >= 60,
      "passage of 60+ words",
    );
    if (task.kind === "sequence")
      need(Array.isArray(task.events) && task.events.length >= 4, "four or more events");
    else {
      need(Array.isArray(task.slots) && task.slots.length >= 2, "two or more slots");
      for (const s of task.slots || [])
        need(
          Array.isArray(s.options) && s.options.includes(s.answer),
          `slot ${s.id} answer is an option`,
        );
    }
  }
  if (task.domain === "Writing") {
    if (task.kind === "expand")
      need(
        Array.isArray(task.questions) && task.questions.length >= task.need && task.subject,
        "expand questions",
      );
    if (task.kind === "bbs") need(typeof task.stem === "string", "bbs stem");
    if (task.kind === "appositive")
      need(
        typeof task.noun === "string" && task.sentence.includes(task.noun),
        "appositive noun appears in sentence",
      );
    if (task.kind === "sequence")
      need(
        Array.isArray(task.events) && task.events.length >= 4 && task.events.every((e) => e.key),
        "sequence events with keys",
      );
    if (task.kind === "claim")
      need(Array.isArray(task.source) && task.source.length >= 3 && task.question, "claim source");
    if (task.kind === "revise")
      need(Array.isArray(task.draft) && task.draft.length >= 3, "revise draft");
  }
  return errs;
}
