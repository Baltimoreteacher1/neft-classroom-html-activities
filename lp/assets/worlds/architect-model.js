// Idea Architect: a draft read as a structure the student can see. Pure and deterministic (no DOM, no storage, no
// network): the same draft always builds the same thing, so a teacher can explain every piece.
//
// It describes what the writing already does and shows the rest as ghost parts. It never scores, ranks, rewrites or
// guesses a level. The connecting-word groups are Language Lens's own (language-lens.js), so the build and the lens's
// one next step always agree about what a draft contains.
//
// One structure per Key Language Use (WIDA):
//   Argue   -> bridge: claim tower, closing tower, a deck span per supporting sentence, pillars under evidence,
//              the other side as wind and the answer to it as a stay cable.
//   Explain -> gears: one gear per sentence; a cause or order word meshes a gear with the one before it.
//   Inform  -> tower: the first sentence is the foundation, details are floors, a closing sentence is the roof.
//   Narrate -> trail: one stepping stone per event; order and time words are signposts; an ending lights the house.
import { has, KLU_WORDS, norm, sentencesIn, usesTerm } from "../language-lens.js";

export const LAYOUTS = { Argue: "bridge", Explain: "gears", Inform: "tower", Narrate: "trail" };
export const KLUS = Object.keys(LAYOUTS);

/** Numbers and data words: a sentence with one is a stone pillar (it brings data, not just an opinion). */
const NUMBER = /\d|\b(hundred|thousand|million|percent|half|twice|double|triple)\b/i;
const QUOTE = /["“”]/;
const FEELINGS = [
  "happy",
  "sad",
  "scared",
  "afraid",
  "proud",
  "excited",
  "nervous",
  "surprised",
  "worried",
  "glad",
  "upset",
  "angry",
  "mad",
  "lonely",
  "brave",
  "thankful",
  "grateful",
  "sorry",
  "confused",
  "relieved",
  "felt",
  "feel",
];
/** Words that close a piece of informational writing (the tower's roof). Argue uses Lens's own "close" group. */
const CLOSE_INFORM = [
  "in conclusion",
  "all in all",
  "in short",
  "to sum up",
  "as you can see",
  "that is why",
  "this shows",
  "this is how",
  "overall",
  "these are",
];
/** A closing sentence often points back at the topic ("Without these rivers, …"): one of these words plus a content
 *  word the first sentence also used. */
const ECHO = ["these", "this", "those", "all", "without", "so", "it"];
const STOP = new Set([
  "about",
  "after",
  "also",
  "because",
  "been",
  "before",
  "every",
  "from",
  "have",
  "into",
  "many",
  "more",
  "most",
  "much",
  "other",
  "some",
  "such",
  "than",
  "that",
  "their",
  "them",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "very",
  "what",
  "when",
  "where",
  "which",
  "while",
  "with",
  "would",
  "could",
  "should",
  "will",
  "your",
  "were",
  "make",
  "made",
]);
/** Words that end a story (the lit house at the end of the trail); a feeling in the last sentence ends it too. */
const ENDING = [
  "in the end",
  "at the end",
  "from then on",
  "since then",
  "at last",
  "finally",
  "the end",
  "now",
  "later",
  "by the time",
];
/** Reflective closings ("Looking back, I realize...") end a story even without a time word or a feeling word. */
const REFLECT = [
  "looking back",
  "i realize",
  "i realized",
  "i learned",
  "never forget",
  "i will remember",
];
/** Words that give a reason (a pillar under the bridge), beside Lens's own evidence words. */
const REASON = [
  "the first reason",
  "one reason",
  "another reason",
  "this means",
  "which means",
  "so that",
  "since",
  "first",
  "second",
  "third",
  "also",
  "so",
];
/** A turn that answers the other side inside the same sentence ("Some people say …, but …"). */
const TURN = ["but", "however", "still", "yet", "even so"];
/** A sentence that starts by answering the sentence before it. */
const ANSWER_START = [
  "but",
  "however",
  "still",
  "yet",
  "even so",
  "that is not true",
  "i disagree",
  "this is wrong",
];

const words = (s) => (norm(s).trim() ? norm(s).trim().split(" ").length : 0);

/** The first few words of a sentence, so a part can name the student's own words without repeating all of them. */
export function excerpt(text, max = 8) {
  const w = String(text).trim().split(/\s+/);
  return w.length <= max ? String(text).trim() : `${w.slice(0, max).join(" ")}…`;
}

/** Which of a group's phrases a piece of text uses, longest first, each counted once ("after that" is not "after"). */
function found(hay, list) {
  const out = [];
  let rest = hay;
  for (const p of [...list].sort((a, b) => b.length - a.length)) {
    if (has(rest, p)) {
      out.push(p);
      rest = rest.split(` ${p} `).join(" ");
    }
  }
  return out;
}

/** One sentence, read: its Lens groups (by id), its number, quote, feeling and task words. */
function readSentence(text, i, bank, glossary) {
  const hay = norm(text);
  const groups = {};
  for (const [id, list] of Object.entries(bank)) {
    const f = found(hay, list);
    if (f.length) groups[id] = f;
  }
  return {
    i,
    text,
    excerpt: excerpt(text),
    words: words(text),
    groups,
    joins: Object.values(groups).flat(),
    number: NUMBER.test(text),
    quote: QUOTE.test(text),
    feeling: FEELINGS.some((f) => has(hay, f)),
    reason: found(hay, REASON),
    content: contentWords(hay),
    terms: glossary.filter((g) => usesTerm(hay, g)),
  };
}

/** Content-word stems (4+ letters, not function words): "rivers" and "river" share "rive". */
function contentWords(hay) {
  return new Set(
    hay
      .trim()
      .split(" ")
      .filter((w) => w.length >= 4 && !STOP.has(w))
      .map((w) => w.replace(/(ing|ed|es|s)$/, "").slice(0, 6)),
  );
}

/** Does the last sentence close the piece: a closing phrase, the last step, or a pointer back at the topic? */
function closes(first, last) {
  const hay = norm(last.text);
  if (found(hay, [...CLOSE_INFORM, "finally", "in the end"]).length) return true;
  const echoes = [...last.content].some((w) => first.content.has(w));
  return echoes && ECHO.some((w) => has(hay, w));
}

const startsWith = (text, list) => {
  const hay = norm(text).trim();
  return list.some((p) => hay === p || hay.startsWith(`${p} `));
};

const ids = (list) => list.map((x) => x.sentence);

/* ---------- the four structures ---------- */

/** Does a sentence that names the other side also answer it, in the same sentence? */
function answersItself(s) {
  const phrases = s.groups.counter;
  if (phrases.every((p) => TURN.includes(p))) return true; // "…, but …" is a concession and its answer
  if (startsWith(s.text, ["although", "even though"]) && s.text.includes(",")) return true;
  const hay = norm(s.text);
  const lead = phrases.filter((p) => !TURN.includes(p)).map((p) => hay.indexOf(` ${p} `));
  const first = Math.min(...lead.filter((n) => n >= 0));
  return TURN.some((t) => hay.indexOf(` ${t} `) > first);
}

function bridge(S) {
  const claimAt = S.findIndex((s) => s.groups.claim);
  let closeAt = -1;
  for (let i = S.length - 1; i > claimAt && i >= 0; i--)
    if (S[i].groups.close) {
      closeAt = i;
      break;
    }
  const span = (s) => ({
    sentence: s.i,
    kind: s.number ? "stone" : s.groups.evidence || s.reason.length ? "pillar" : "plank",
    joins: s.joins,
    terms: s.terms,
  });
  const counters = [];
  const spans = [];
  for (const s of S) {
    if (s.i === claimAt || s.i === closeAt) continue;
    // "However, we can work in teams." right after the other side is the answer to it: a stay cable that holds the
    // bridge against the wind, so it supports the claim even without a reason word.
    const prev = counters.at(-1);
    const turnOnly = !!s.groups.counter?.every((p) => TURN.includes(p));
    if (prev && prev.sentence === s.i - 1 && (startsWith(s.text, ANSWER_START) || turnOnly)) {
      spans.push({ ...span(s), kind: s.number ? "stone" : "pillar", answer: prev.sentence });
      continue;
    }
    if (!s.groups.counter) {
      spans.push(span(s));
      continue;
    }
    const inside = answersItself(s);
    const next = S[s.i + 1];
    const byNext = !!next && (startsWith(next.text, ANSWER_START) || !!next.groups.claim);
    counters.push({ sentence: s.i, answered: inside || byNext, inside });
    // A sentence that concedes and answers ("Although …, Plan B …") also carries the argument forward.
    if (inside) spans.push(span(s));
  }
  const claim =
    claimAt >= 0 ? { sentence: claimAt, reasonInside: !!S[claimAt].groups.evidence } : null;
  const close = closeAt >= 0 ? { sentence: closeAt } : null;
  const held = spans.filter((p) => p.kind !== "plank");
  const stones = spans.filter((p) => p.kind === "stone");
  const planks = spans.filter((p) => p.kind === "plank");
  return {
    claim,
    close,
    spans,
    counters,
    parts: [
      { id: "claim", state: claim ? "built" : "ghost", sentences: claim ? [claim.sentence] : [] },
      {
        id: "pillars",
        state: held.length ? "built" : "ghost",
        count: held.length,
        sentences: ids(held),
      },
      {
        id: "stones",
        state: stones.length ? "built" : "ghost",
        count: stones.length,
        sentences: ids(stones),
      },
      {
        id: "planks",
        state: planks.length ? "built" : "none",
        count: planks.length,
        sentences: ids(planks),
      },
      {
        id: "wind",
        state: counters.length ? (counters.every((c) => c.answered) ? "built" : "open") : "ghost",
        count: counters.length,
        sentences: ids(counters),
      },
      { id: "close", state: close ? "built" : "ghost", sentences: close ? [close.sentence] : [] },
    ],
  };
}

function tower(S) {
  const n = S.length;
  const roofAt = n >= 3 && closes(S[0], S[n - 1]) ? n - 1 : -1;
  const floors = S.slice(1, roofAt >= 0 ? roofAt : n).map((s) => ({
    sentence: s.i,
    balcony: !!s.groups.example,
    stair: !!s.groups.adding,
    place: !!s.groups.place,
    windows: s.terms.length,
    joins: s.joins,
  }));
  const balconies = floors.filter((f) => f.balcony);
  return {
    base: n ? { sentence: 0 } : null,
    floors,
    roof: roofAt >= 0 ? { sentence: roofAt } : null,
    parts: [
      { id: "base", state: n ? "built" : "ghost", sentences: n ? [0] : [] },
      {
        id: "floors",
        state: floors.length ? "built" : "ghost",
        count: floors.length,
        sentences: ids(floors),
      },
      {
        // An example is a choice, not a required part: no balcony is simply none.
        id: "balconies",
        state: balconies.length ? "built" : "none",
        count: balconies.length,
        sentences: ids(balconies),
      },
      {
        id: "roof",
        state: roofAt >= 0 ? "built" : "ghost",
        sentences: roofAt >= 0 ? [roofAt] : [],
      },
    ],
  };
}

function gears(S) {
  const list = S.map((s, k) => ({
    sentence: s.i,
    meshed: k > 0 && !!(s.groups.cause || s.groups.order || s.groups.condition),
    inside: k === 0 && !!s.groups.cause,
    step: s.groups.order?.[0] || "",
    joins: s.joins,
  }));
  const meshed = list.filter((g) => g.meshed);
  const steps = list.filter((g) => g.step);
  const links = meshed.length;
  const possible = Math.max(0, list.length - 1);
  // The lamp lights when the explanation links at least two steps and at least half of its sentences: a good
  // explanation does not need a connecting word in every sentence.
  const lit = links >= 2 && links * 2 >= possible;
  return {
    gears: list,
    links,
    possible,
    lit,
    // How much of the chain turns, 0-1, for drawing the lamp only.
    power: possible ? links / possible : 0,
    parts: [
      {
        id: "gears",
        state: list.length ? "built" : "ghost",
        count: list.length,
        sentences: ids(list),
      },
      {
        id: "links",
        state: links ? (links === possible ? "built" : "open") : "ghost",
        count: links,
        sentences: ids(meshed),
      },
      {
        id: "steps",
        state: steps.length ? "built" : "none",
        count: steps.length,
        sentences: ids(steps),
      },
      { id: "lamp", state: lit ? "built" : links ? "open" : "ghost", sentences: [] },
    ],
  };
}

function trail(S) {
  const n = S.length;
  const stones = S.map((s) => ({
    sentence: s.i,
    sign: (s.groups.sequence || s.groups.time || [])[0] || "",
    lantern: s.feeling,
    bubble: s.quote,
    flowers: s.terms.length,
  }));
  const signs = stones.filter((s) => s.sign);
  const lanterns = stones.filter((s) => s.lantern);
  const last = S[n - 1];
  const reflects = (s) => found(norm(s.text), REFLECT).length > 0;
  const closes = (s) => found(norm(s.text), ENDING).length > 0 || s.feeling || reflects(s);
  // A reflection can sit one sentence before the last ("Looking back, I realize ... It took a dark night.").
  let endAt = -1;
  if (n >= 2) endAt = closes(last) ? n - 1 : reflects(S[n - 2]) ? n - 2 : -1;
  return {
    stones,
    home: endAt >= 0 ? { sentence: endAt } : null,
    parts: [
      { id: "stones", state: n ? "built" : "ghost", count: n, sentences: ids(stones) },
      {
        id: "signs",
        state: signs.length >= 2 ? "built" : signs.length ? "open" : "ghost",
        count: signs.length,
        sentences: ids(signs),
      },
      {
        id: "lanterns",
        state: lanterns.length ? "built" : "none",
        count: lanterns.length,
        sentences: ids(lanterns),
      },
      { id: "home", state: endAt >= 0 ? "built" : "ghost", sentences: endAt >= 0 ? [endAt] : [] },
    ],
  };
}

const BUILD = { bridge, tower, gears, trail };

/**
 * Read a draft as a structure.
 * Returns { klu, layout, words, sentences, terms: {used, unused}, parts: [{id, state, count?, sentences}], ...pieces }
 * where a part's state is "built", "open" (started, not finished), "ghost" (not there yet) or "none" (nothing to
 * show). Counts describe the draft; they are never a grade.
 */
export function buildArchitecture(text = "", { klu = "Inform", glossary = [] } = {}) {
  const k = LAYOUTS[klu] ? klu : "Inform";
  const layout = LAYOUTS[k];
  const bank = KLU_WORDS[k];
  const sentences = sentencesIn(text).map((t, i) => readSentence(t, i, bank, glossary));
  const used = [...new Set(sentences.flatMap((s) => s.terms))];
  return {
    klu: k,
    layout,
    words: words(text),
    sentences,
    terms: { used, unused: glossary.filter((g) => !used.includes(g)) },
    ...BUILD[layout](sentences),
  };
}

/** Counts by part id (built or open parts only), for "since your last change". */
export function summarize(arch) {
  const out = {};
  for (const p of arch.parts)
    out[p.id] = p.state === "ghost" || p.state === "none" ? 0 : (p.count ?? 1);
  out.terms = arch.terms.used.length;
  return out;
}

/** What changed between two summaries: [{id, delta}] for each count that went up or down, in summary order. */
export function compareBuilds(before, after) {
  if (!before || !after) return [];
  return Object.keys(after)
    .filter((id) => (after[id] || 0) !== (before[id] || 0))
    .map((id) => ({ id, delta: (after[id] || 0) - (before[id] || 0) }));
}

/** The built pieces in reading order, one stop per sentence: [{part, sentence}]. Ghost parts have no words to visit. */
export function tourStops(arch) {
  const stops = [];
  for (const p of arch.parts) {
    if (p.state === "ghost" || p.state === "none") continue;
    for (const s of p.sentences)
      if (!stops.some((x) => x.sentence === s)) stops.push({ part: p.id, sentence: s });
  }
  return stops.sort((a, b) => a.sentence - b.sentence);
}
