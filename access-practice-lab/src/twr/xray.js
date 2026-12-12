// TWR Sentence X-Ray: split a sentence (a set's model or the learner's own writing) into labeled parts, so a learner
// can see how the move works: the reason after because, the phrase between an appositive's commas, the signal word
// that opens a step. Pure functions, no DOM: the player draws the parts, tools/twr-xray.test.mjs pins every model.
//
// Two sources of labels, tried in this order:
// 1. The set's own "notice" line, when it names parts in parentheses: "where (south), when (in the fall)".
// 2. Rules for the strategy: joining words, appositive commas, opening signal words, topic and detail sentences.
// Anything the rules cannot read stays plain text. Nothing is graded here; the X-ray only shows structure.

/** Every role the X-ray can show, with its English and Spanish label. One list: the legend and the parts read it. */
export const ROLES = Object.freeze({
  main: ["Main idea", "Idea principal"],
  reason: ["Reason: why", "Razón: por qué"],
  contrast: ["Contrast: a surprise", "Contraste: una sorpresa"],
  result: ["Result: what happened", "Resultado: lo que pasó"],
  time: ["Time: when", "Tiempo: cuándo"],
  condition: ["Condition: if", "Condición: si"],
  join: ["Joining word", "Palabra que une"],
  noun: ["The noun", "El sustantivo"],
  appositive: ["Renames the noun", "Renombra el sustantivo"],
  signal: ["Signal word", "Palabra señal"],
  who: ["Who or what", "Quién o qué"],
  does: ["What happens", "Qué pasa"],
  when: ["When", "Cuándo"],
  where: ["Where", "Dónde"],
  why: ["Why", "Por qué"],
  how: ["How", "Cómo"],
  topic: ["Topic sentence", "Oración temática"],
  detail: ["Detail", "Detalle"],
  closing: ["Closing", "Cierre"],
  kernel: ["Kernel: the short sentence", "Núcleo: la oración corta"],
  key: ["The key point", "La idea clave"],
  weak: ["Weak", "Débil"],
  strong: ["Stronger", "Más fuerte"],
  claim: ["Claim: takes a side", "Afirmación: toma una postura"],
});

/** Joining words and the job each one does. Longest first so "even though" wins over "though". */
const JOINERS = [
  ["even though", "contrast"],
  ["as soon as", "time"],
  ["so that", "result"],
  ["because", "reason"],
  ["although", "contrast"],
  ["though", "contrast"],
  ["since", "reason"],
  ["unless", "condition"],
  ["until", "time"],
  ["while", "time"],
  ["when", "time"],
  ["after", "time"],
  ["before", "time"],
  ["if", "condition"],
  ["but", "contrast"],
  ["yet", "contrast"],
  ["so", "result"],
];

/** Opening signal words (transitions). Longest first. */
const SIGNALS = [
  "on the other hand",
  "in conclusion",
  "as a result",
  "for example",
  "for instance",
  "in addition",
  "in contrast",
  "after that",
  "because of this",
  "in summary",
  "to sum up",
  "in short",
  "at last",
  "first of all",
  "consequently",
  "furthermore",
  "additionally",
  "meanwhile",
  "afterward",
  "therefore",
  "similarly",
  "moreover",
  "however",
  "finally",
  "instead",
  "overall",
  "second",
  "third",
  "lastly",
  "later",
  "first",
  "next",
  "then",
  "also",
  "last",
  "soon",
];

/** Words in a notice's "label (phrase)" pairs and the role they name. */
const NOTICE_LABELS = [
  [/^(?:the )?(?:who|subject)$/, "who"],
  [/^(?:who or what|what it is about|who it is about)$/, "who"],
  [/^(?:what happens|what it does|what they do|the action|verb|predicate|what)$/, "does"],
  [/^when$/, "when"],
  [/^where$/, "where"],
  [/^why$/, "why"],
  [/^how$/, "how"],
];

const wordAt = (low, w, i) =>
  low.startsWith(w, i) &&
  !/[a-z0-9']/.test(low[i - 1] || "") &&
  !/[a-z0-9']/.test(low[i + w.length] || "");

/** Sentences with their end punctuation. A new sentence starts after . ! or ? and a space, before a capital, a digit,
 *  a quote or an emoji, so "8:30 a.m. because" and "2.5 meters" stay inside one sentence. */
export function sentencesOf(text) {
  const t = String(text || "").trim();
  if (!t) return [];
  return t
    .split(/(?<=[.!?]["')\u201d]?)\s+(?=["\u201c'(]?[A-Z0-9\p{Extended_Pictographic}])/u)
    .filter(Boolean);
}

/** "where (south), when (in the fall)" → [{ role: "where", phrase: "south" }, …]. Pieces split on ", " too. */
export function noticeLabels(notice) {
  const out = [];
  for (const m of String(notice || "").matchAll(/([A-Za-z][A-Za-z ]{0,24}?)\s*\(([^)]{2,80})\)/g)) {
    const label = m[1]
      .trim()
      .toLowerCase()
      .replace(/^(?:and|or|the|find|look at)\s+/, "")
      .split(/\s+(?:and|of|is|are)\s+/)
      .pop()
      .trim();
    const hit = NOTICE_LABELS.find(([re]) => re.test(label));
    const role = hit?.[1];
    if (!role) continue;
    for (const phrase of m[2].split(/,\s*|\s+and\s+/))
      if (phrase.trim().length > 1) out.push({ role, phrase: phrase.trim() });
  }
  return out;
}

/** Mark notice phrases inside one sentence. Returns parts or null when nothing matched. */
function byNotice(sentence, labels) {
  const low = sentence.toLowerCase();
  const marks = [];
  for (const { role, phrase } of labels) {
    const p = phrase.toLowerCase();
    let i = low.indexOf(p);
    while (i >= 0 && !(wordAt(low, p, i) || /^[^a-z]/.test(p))) i = low.indexOf(p, i + 1);
    if (i < 0) continue;
    if (marks.some((m) => i < m.end && i + p.length > m.start)) continue;
    marks.push({ start: i, end: i + p.length, role });
  }
  if (!marks.length) return null;
  marks.sort((a, b) => a.start - b.start);
  const parts = [];
  let at = 0;
  for (const m of marks) {
    if (m.start > at) parts.push({ text: sentence.slice(at, m.start), role: null });
    parts.push({ text: sentence.slice(m.start, m.end), role: m.role });
    at = m.end;
  }
  if (at < sentence.length) parts.push({ text: sentence.slice(at), role: null });
  return parts;
}

/** The first joining word in a sentence that a rule allows. `so` and `but` need a comma or a clear clause before. */
function findJoiner(sentence, allowed) {
  const low = sentence.toLowerCase();
  for (let i = 0; i < low.length; i++) {
    if (i && /[a-z0-9']/.test(low[i - 1])) continue;
    for (const [w, role] of JOINERS) {
      if (!allowed.has(w) || !wordAt(low, w, i)) continue;
      const before = low.slice(0, i).trim();
      // "so" as in "so many" or "but" as in "all but" is not a joining word: require a clause before it.
      if (
        (w === "so" || w === "yet") &&
        i > 0 &&
        !/,$/.test(before) &&
        before.split(/\s+/).length < 3
      )
        continue;
      if (
        w === "so" &&
        /^(?:much|many|few|far|long|fast|big|small|happy|that)\b/.test(low.slice(i + 3))
      ) {
        if (!low.slice(i).startsWith("so that")) continue;
      }
      return { at: i, word: sentence.slice(i, i + w.length), role };
    }
  }
  return null;
}

/** Split one sentence at a joining word: main idea, the joining word, then the clause it starts. */
function byJoiner(sentence, allowed) {
  const j = findJoiner(sentence, allowed);
  if (!j) return null;
  const end = sentence.match(/[.!?]+["')]?$/)?.[0] || "";
  const body = sentence.slice(0, sentence.length - end.length);
  if (j.at === 0) {
    // "Although the desert receives little rain, many plants survive there."
    const comma = body.indexOf(",", j.word.length);
    if (comma < 0) return null;
    return [
      { text: j.word, role: "join" },
      { text: body.slice(j.word.length, comma), role: j.role },
      { text: body.slice(comma, comma + 1), role: null },
      { text: body.slice(comma + 1) + end, role: "main" },
    ].filter((p) => p.text);
  }
  const head = body.slice(0, j.at);
  const tail = body.slice(j.at + j.word.length);
  const lead = head.match(/[\s,]*$/)[0];
  // The end punctuation belongs to the clause it closes, so the colored part reads as a whole sentence part.
  return [
    { text: head.slice(0, head.length - lead.length), role: "main" },
    { text: lead, role: null },
    { text: j.word, role: "join" },
    { text: tail + end, role: j.role },
  ].filter((p) => p.text);
}

/** "Jupiter, the largest planet, has a storm." → noun, the appositive between commas, the rest. */
function byAppositive(sentence) {
  const m = sentence.match(/^(.*?)(,\s*)([^,]{3,90}?)(\s*,)(.+)$/);
  if (!m) return null;
  const noun = m[1].match(
    /(?:[A-Z][\w'-]*(?:\s+[A-Z][\w'-]*)*|(?:the|a|an|our|my|his|her|their)\s+[\w'-]+(?:\s+[\w'-]+)?)\s*$/i,
  );
  if (!noun || /^(?:first|next|then|finally|however|also|later|last)$/i.test(m[1].trim()))
    return null;
  // A list ("Apples, pears, and plums") or a one-word aside is not an appositive.
  if (/^\s*(?:and|or)\b/i.test(m[5]) || /^(?:and|or)\b/i.test(m[3]) || !/\s/.test(m[3].trim()))
    return null;
  const before = m[1].slice(0, m[1].length - noun[0].length);
  return [
    { text: before, role: null },
    { text: noun[0], role: "noun" },
    { text: m[2], role: null },
    { text: m[3], role: "appositive" },
    { text: m[4], role: null },
    { text: m[5], role: null },
  ].filter((p) => p.text);
}

/** Single words that are only signal words when a comma follows ("Last, I rinse." but not "Last summer, …"). */
const NEEDS_COMMA = new Set(["last", "later", "soon", "second", "third", "instead", "overall"]);

/** "However, the plant …" → the opening signal word, then the sentence. */
function bySignal(sentence) {
  const low = sentence.toLowerCase();
  const lead = low.match(/^\W*/)[0].length;
  const w = SIGNALS.find((s) => wordAt(low, s, lead));
  if (!w || (NEEDS_COMMA.has(w) && low[lead + w.length] !== ",")) return null;
  return [
    { text: sentence.slice(0, lead), role: null },
    { text: sentence.slice(lead, lead + w.length), role: "signal" },
    { text: sentence.slice(lead + w.length), role: null },
  ].filter((p) => p.text);
}

/** Sentence combining: mark the glue (and, with, who, which, joining words) that holds the short sentences together. */
const GLUE = [
  "and",
  "with",
  "who",
  "which",
  "that",
  "where",
  "but",
  "because",
  "so",
  "while",
  "when",
  "after",
  "although",
];
function byGlue(sentence) {
  const low = sentence.toLowerCase();
  const parts = [];
  let plain = "";
  for (let i = 0; i < sentence.length;) {
    const w = GLUE.find((g) => wordAt(low, g, i));
    if (w && i > 0) {
      if (plain) parts.push({ text: plain, role: null });
      plain = "";
      parts.push({ text: sentence.slice(i, i + w.length), role: "join" });
      i += w.length;
    } else {
      plain += sentence[i];
      i += 1;
    }
  }
  if (plain) parts.push({ text: plain, role: null });
  return parts.some((p) => p.role) ? parts : null;
}

/** "Weak: …", "Topic sentence: …", "Detail 2: …" prefixes name the whole sentence. */
const PREFIX =
  /^(weak|draft|revised|strong(?:er)?|better|topic(?: sentence)?|detail(?: \d)?|concluding (?:point|sentence)|conclusion|closing|thesis|claim)\s*:\s*/i;
const PREFIX_ROLE = (p) => {
  const k = p.toLowerCase();
  if (/^(?:weak|draft)/.test(k)) return "weak";
  if (/^(?:strong|better|revised)/.test(k)) return "strong";
  if (k.startsWith("topic")) return "topic";
  if (k.startsWith("detail")) return "detail";
  if (/^(?:thesis|claim)/.test(k)) return "claim";
  return "closing";
};

const ALL_JOINERS = new Set(JOINERS.map(([w]) => w));
const RULES = {
  "because-but-so": new Set(["because", "but", "so", "so that"]),
  conjunctions: new Set([...ALL_JOINERS].filter((w) => !["but", "yet", "so"].includes(w))),
  combine: new Set([
    "because",
    "but",
    "so",
    "when",
    "after",
    "before",
    "although",
    "while",
    "since",
    "until",
    "if",
  ]),
  thesis: new Set(["because", "since"]),
};
/** Strategies that read a short text sentence by sentence as topic, details and a closing. */
const PARAGRAPH = new Set(["paragraph-parts", "outline", "thesis"]);

/** Split one sentence by the strategy's rule. Returns parts or null. */
function oneSentence(slug, sentence, labels) {
  const viaNotice = labels.length ? byNotice(sentence, labels) : null;
  if (viaNotice) return viaNotice;
  if (slug === "combine") return byGlue(sentence);
  if (slug === "appositives" || slug === "auto") {
    const app = byAppositive(sentence);
    if (app) return app;
  }
  const allowed = RULES[slug] || (slug === "auto" ? ALL_JOINERS : RULES["because-but-so"]);
  // An opening signal word, then a joining word in the rest: "However, the plant did not grow because …".
  const sig = bySignal(sentence);
  if (!sig) return byJoiner(sentence, allowed);
  const rest = sig.pop().text;
  const gap = rest.match(/^[\s,]*/)[0];
  const joined = byJoiner(rest.slice(gap.length), allowed);
  return [...sig, { text: gap, role: null }, ...(joined || [{ text: rest.slice(gap.length), role: null }])];
}

/** Merge neighbours with the same role and drop empty text. */
function tidy(parts) {
  const out = [];
  for (const p of parts) {
    if (!p.text && !p.tag) continue;
    const last = out[out.length - 1];
    if (last && last.role === p.role && !p.sentence && !last.sentence) last.text += p.text;
    else out.push({ ...p });
  }
  return out;
}

/**
 * The X-ray of a text for a strategy: { parts: [{ text, role, sentence? }], roles: [role, …] } or null when nothing
 * can be labeled. `sentence` on a part marks a whole-sentence role (topic, detail, weak, strong, claim, closing).
 * Joining the parts' text gives back the original text exactly (tools/twr-xray.test.mjs checks this).
 */
export function xray(slug, text, notice = "", marks = null) {
  const src = String(text || "");
  if (!src.trim()) return null;
  const labels = marks ? marks.map(([phrase, role]) => ({ phrase, role })) : noticeLabels(notice);
  const parts = [];
  const sentences = [];
  // Keep the exact spacing between sentences so the parts rebuild the text.
  let at = 0;
  for (const s of sentencesOf(src)) {
    const i = src.indexOf(s, at);
    if (i < 0) continue;
    if (i > at) sentences.push({ gap: src.slice(at, i) });
    sentences.push({ s });
    at = i + s.length;
  }
  if (at < src.length) sentences.push({ gap: src.slice(at) });
  const real = sentences.filter((x) => x.s);
  real.forEach((x, n) => {
    x.n = n;
  });
  for (const x of sentences) {
    if (x.gap !== undefined) {
      parts.push({ text: x.gap, role: null });
      continue;
    }
    let s = x.s;
    const pre = s.match(PREFIX);
    let whole = null;
    if (pre) {
      whole = PREFIX_ROLE(pre[1]);
      parts.push({ text: pre[0], role: whole, sentence: true, tag: true });
      s = s.slice(pre[0].length);
    } else if (PARAGRAPH.has(slug) && real.length >= 2 && slug !== "thesis") {
      whole =
        x.n === 0
          ? "topic"
          : /^(?:in conclusion|overall|in short|to sum up|in summary)\b/i.test(s)
            ? "closing"
            : "detail";
      parts.push({ text: "", role: whole, sentence: true, tag: true });
    } else if (
      slug === "thesis" &&
      /\b(?:should|must|best|need|needs|ought)\b/i.test(s) &&
      x.n === 0
    ) {
      whole = "claim";
      parts.push({ text: "", role: "claim", sentence: true, tag: true });
    } else if (
      slug === "thesis" &&
      x.n > 0 &&
      /^(?:in conclusion|overall|in short|to sum up|in summary|that is why|for these reasons|clearly|ultimately)\b/i.test(
        s,
      )
    ) {
      whole = "closing";
      parts.push({ text: "", role: "closing", sentence: true, tag: true });
    }
    const inner = oneSentence(slug, s, labels) || [{ text: s, role: null }];
    parts.push(...inner);
  }
  const out = tidy(parts.filter((p) => p.text || p.tag));
  const roles = [...new Set(out.filter((p) => p.role).map((p) => p.role))];
  if (!roles.length || (roles.length === 1 && roles[0] === "main")) return null;
  return { parts: out, roles };
}

/** The roles a learner's writing shows, for the live legend: a short, readable list of what the X-ray found. */
export const rolesFound = (slug, text) => xray(slug, text)?.roles || [];

/** Rebuild the text from X-ray parts (the round-trip the test checks). Tags with empty text add nothing. */
export const xrayText = (parts) => parts.map((p) => p.text).join("");
