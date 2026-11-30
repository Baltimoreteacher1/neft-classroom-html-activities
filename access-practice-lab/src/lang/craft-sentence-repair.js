// Sentence Lab repair engine: checks a student's repair of a run-on, comma splice or fragment by structure, not by
// matching one answer. Each item names its two clauses (A and B) and how they relate; the checker finds both clauses
// in the student's text, reads the punctuation and joining words around them, and judges those against grammar rules
// and the authored relation. It never rewrites the student's sentence. Pure logic, no DOM.
const bi = (en, es) => ({ en, es });

/** What each joining word says about the clause it introduces. */
const MEANING = {
  and: "add",
  also: "add",
  "in addition": "add",
  but: "contrast",
  yet: "contrast",
  however: "contrast",
  although: "contrast",
  though: "contrast",
  "even though": "contrast",
  whereas: "contrast",
  while: "contrast-time",
  because: "reason",
  since: "reason",
  for: "reason",
  so: "result",
  therefore: "result",
  "as a result": "result",
  thus: "result",
  if: "condition",
  unless: "negcondition",
  when: "first",
  after: "first",
  once: "first",
  "as soon as": "first",
  before: "later",
  then: "later",
  or: "choice",
  "for example": "example",
};
/** Grammar type of each joining word: c = coordinating, sc = subordinating, t = transition word. */
const TYPE = {
  and: "c",
  but: "c",
  yet: "c",
  so: "c",
  or: "c",
  for: "c",
  nor: "c",
  because: "sc",
  since: "sc",
  although: "sc",
  though: "sc",
  "even though": "sc",
  whereas: "sc",
  while: "sc",
  if: "sc",
  unless: "sc",
  when: "sc",
  after: "sc",
  once: "sc",
  "as soon as": "sc",
  before: "sc",
  however: "t",
  therefore: "t",
  "as a result": "t",
  thus: "t",
  also: "t",
  "in addition": "t",
  "for example": "t",
  then: "t",
};
export const connectorType = (word) => TYPE[String(word || "").toLowerCase()] || "";
export const connectorMeaning = (word) => MEANING[String(word || "").toLowerCase()] || "";
// Longest first, so "as a result" is read before "as".
const CONNECTORS = Object.keys(TYPE).sort((a, b) => b.length - a.length);

/** Joining words offered in the builder, per band. 6-8 adds the semicolon and transition words. */
export const BUILDER_WORDS = {
  "3-5": [
    "and",
    "but",
    "so",
    "or",
    "because",
    "although",
    "when",
    "if",
    "unless",
    "after",
    "before",
  ],
  "6-8": [
    "and",
    "but",
    "so",
    "yet",
    "or",
    "because",
    "since",
    "although",
    "while",
    "when",
    "if",
    "unless",
    "after",
    "before",
    "however",
    "therefore",
    "as a result",
    "for example",
  ],
};
export const BUILDER_MARKS = { "3-5": [".", ",", ""], "6-8": [".", ",", ";", ""] };

/** Feedback for each finding: one thing to fix next. */
export const FEEDBACK = {
  end: bi(
    "End the sentence with an end mark, like a period.",
    "Termina la oración con un signo final, como un punto.",
  ),
  capital: bi("Start the sentence with a capital letter.", "Empieza la oración con mayúscula."),
  "capital-next": bi(
    "A period starts a new sentence. Use a capital letter after it.",
    "Un punto empieza una oración nueva. Usa mayúscula después.",
  ),
  splice: bi(
    "A comma alone cannot join two complete sentences. Add a joining word after the comma, or use a period.",
    "Una coma sola no puede unir dos oraciones completas. Agrega una palabra que une después de la coma o usa un punto.",
  ),
  "splice-trans": bi(
    "Words like however and therefore do not join sentences. Use a period or a semicolon before them.",
    "Palabras como however y therefore no unen oraciones. Usa un punto o un punto y coma antes de ellas.",
  ),
  fused: bi(
    "Two complete sentences run together here. Split them with a period, or join them with a comma and a joining word.",
    "Aquí hay dos oraciones completas pegadas. Sepáralas con un punto o únelas con una coma y una palabra que une.",
  ),
  "coord-comma": bi(
    "When and, but, or so joins two complete sentences, put a comma before it.",
    "Cuando and, but u so une dos oraciones completas, pon una coma antes.",
  ),
  fragment: bi(
    "The part that starts with the joining word cannot stand alone. Attach it to the other idea.",
    "La parte que empieza con la palabra que une no puede ir sola. Únela a la otra idea.",
  ),
  "intro-comma": bi(
    "When the joining word comes first, put a comma after that whole part.",
    "Cuando la palabra que une va primero, pon una coma después de esa parte.",
  ),
  "semi-coord": bi(
    "Use a semicolon or a comma with and, but, or so, not both. Pick one.",
    "Usa punto y coma o coma con and, but o so, no los dos. Elige uno.",
  ),
  "semi-sub": bi(
    "A semicolon needs a complete sentence on each side. The part with the joining word is not complete. Use a comma or no mark.",
    "El punto y coma necesita una oración completa a cada lado. La parte con la palabra que une no está completa. Usa coma o ningún signo.",
  ),
  "trans-comma": bi(
    "Put a comma after a transition word like however or therefore.",
    "Pon una coma después de una palabra de transición como however o therefore.",
  ),
  "extra-comma": bi(
    "Take out the comma right after the joining word.",
    "Quita la coma que está justo después de la palabra que une.",
  ),
  "front-word": bi(
    "And, but, so and words like however go between the two ideas, not in front of both.",
    "And, but, so y palabras como however van entre las dos ideas, no delante de las dos.",
  ),
  "two-joiners": bi(
    "Use one joining word for two ideas.",
    "Usa una sola palabra que une para dos ideas.",
  ),
  meaning: bi(
    "The sentence is built correctly, but this joining word does not match how the two ideas connect. Try a word that shows that link.",
    "La oración está bien construida, pero esta palabra que une no coincide con cómo se conectan las dos ideas. Prueba una palabra que muestre esa relación.",
  ),
  side: bi(
    "This joining word fits these ideas, but it is in front of the wrong idea. Put it in front of the other idea, or switch the order.",
    "Esta palabra que une sirve para estas ideas, pero está delante de la idea equivocada. Ponla delante de la otra idea o cambia el orden.",
  ),
  unchecked: bi(
    "This check needs both ideas with their words as written. Change only the punctuation and joining words, or read your version to a partner or teacher.",
    "Esta revisión necesita las dos ideas con sus palabras tal como están. Cambia solo la puntuación y las palabras que unen, o lee tu versión a un compañero o al maestro.",
  ),
};
/** Shown with every repair check: what the check can and cannot see. */
export const CHECK_LIMIT = bi(
  "This check looks at punctuation and joining words, not your ideas.",
  "Esta revisión mira la puntuación y las palabras que unen, no tus ideas.",
);
export const WEAK_NOTE = bi(
  "This works. A joining word like so, because, but, or if would show how the ideas connect more clearly.",
  "Esto funciona. Una palabra como so, because, but o if mostraría con más claridad cómo se conectan las ideas.",
);
export const METHOD = {
  split: bi("two sentences", "dos oraciones"),
  coord: bi("comma and a joining word", "coma y una palabra que une"),
  sub: bi(
    "a joining word that makes one idea depend on the other",
    "una palabra que hace que una idea dependa de la otra",
  ),
  semi: bi("a semicolon", "un punto y coma"),
};

const clean = (text) =>
  String(text || "")
    .replace(/\s+/g, " ")
    .trim();
const isUpper = (ch) => Boolean(ch) && ch === ch.toUpperCase() && ch !== ch.toLowerCase();
const firstLetter = (text) => (text.match(/[A-Za-z]/) || [""])[0];

/** Finds `needle` in `hay` as whole words; returns the index or -1. Fails when it occurs twice (ambiguous). */
function wordIndex(hay, needle) {
  const re = new RegExp(
    `(^|[^a-z0-9])(${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})(?=$|[^a-z0-9])`,
    "g",
  );
  const hits = [...hay.matchAll(re)].map((m) => m.index + m[1].length);
  return hits.length === 1 ? hits[0] : -1;
}
/** Reads a joining word at the start of `text` (lowercased). Returns { word, rest } or null. */
function readConnector(text) {
  const low = text.toLowerCase();
  for (const word of CONNECTORS)
    if (low === word || low.startsWith(`${word} `) || low.startsWith(`${word},`))
      return { word, rest: text.slice(word.length).trim() };
  return null;
}

/**
 * Reads a repair: where clause A and clause B are, which comes first, and the punctuation and joining words around
 * them. Returns { status: "parsed", ... } or { status: "unknown" } when the clauses cannot be found as written.
 */
export function parseRepair(item, text) {
  const raw = clean(text);
  const low = raw.toLowerCase();
  const a = clean(item.a).toLowerCase();
  const b = clean(item.b).toLowerCase();
  const ia = wordIndex(low, a);
  const ib = wordIndex(low, b);
  if (ia < 0 || ib < 0) return { status: "unknown" };
  const [p1, l1, p2, l2] = ia < ib ? [ia, a.length, ib, b.length] : [ib, b.length, ia, a.length];
  if (p1 + l1 > p2) return { status: "unknown" };
  const pre = raw.slice(0, p1).trim();
  const between = raw.slice(p1 + l1, p2).trim();
  const post = raw.slice(p2 + l2).trim();
  let front = null;
  if (pre) {
    const c = readConnector(pre);
    if (!c || c.rest) return { status: "unknown" };
    front = c.word;
  }
  const markMatch = between.match(/^([,.;:!?]?)\s*(.*)$/);
  const mark = markMatch[1];
  let rest = markMatch[2];
  let conn = null;
  let connComma = false;
  if (rest) {
    const c = readConnector(rest);
    if (!c) return { status: "unknown" };
    conn = c.word;
    rest = c.rest;
    if (rest.startsWith(",")) {
      connComma = true;
      rest = rest.slice(1).trim();
    }
    if (rest) return { status: "unknown" };
  }
  if (post && !/^[.!?]$/.test(post)) return { status: "unknown" };
  const afterMark = raw.slice(p1 + l1).replace(/^\s*[.!?]\s*/, "");
  return {
    status: "parsed",
    order: ia < ib ? "AB" : "BA",
    front,
    mark,
    conn,
    connComma,
    end: post,
    startsUpper: isUpper(firstLetter(raw)),
    nextUpper: isUpper(firstLetter(afterMark)),
  };
}

/**
 * Does `word`, introducing clause `attached` ("A" or "B"), fit the item's relation? "ok", "weak", "side" or "no".
 * Relations: cause:X (X is the reason), cond:X (X is the condition), negcond:X (X must not happen, "unless"),
 * time:X (X happens first), example:X (X is the example), contrast, add, choice. An item may also list extra
 * fitting words in `also`, as "word" or "word>A" (only when it introduces clause A).
 */
export function connectorFits(item, word, attached) {
  const [type, who] = String(item.rel).split(":");
  for (const extra of item.also || []) {
    const [w, side] = extra.split(">");
    if (w === word && (!side || side === attached)) return "ok";
  }
  const other = attached === "A" ? "B" : "A";
  const sided = (good) => (good === attached ? "ok" : good === other ? "side" : "no");
  const flip = (x) => (x === "A" ? "B" : "A");
  switch (MEANING[word]) {
    case "add":
      return type === "add" ? "ok" : type === "contrast" || type === "choice" ? "no" : "weak";
    case "contrast":
      return type === "contrast" ? "ok" : "no";
    case "contrast-time":
      return type === "contrast" ? "ok" : type === "time" ? "weak" : "no";
    case "reason":
      return type === "cause" ? sided(who) : "no";
    case "result":
      return type === "cause" ? sided(flip(who)) : "no";
    case "condition":
      return type === "cond" ? sided(who) : "no";
    case "negcondition":
      return type === "negcond" ? sided(who) : "no";
    case "first":
      return type === "time" || (type === "cond" && word === "when") ? sided(who) : "no";
    case "later":
      return type === "time" ? sided(flip(who)) : "no";
    case "example":
      return type === "example" ? sided(who) : "no";
    case "choice":
      return type === "choice" ? "ok" : "no";
    default:
      return "no";
  }
}

const fail = (code, extra = {}) => ({ ok: false, code, fix: FEEDBACK[code], ...extra });

/**
 * Checks a repair. Returns { ok: true, method, conn, note? } or { ok: false, code, fix } where fix is the one thing
 * to change next. Never rejects a repair for using different valid punctuation or a different fitting joining word.
 */
export function checkRepair(item, text) {
  const p = parseRepair(item, text);
  if (p.status !== "parsed")
    return { ok: false, code: "unchecked", fix: FEEDBACK.unchecked, unchecked: true };
  const first = p.order === "AB" ? "A" : "B";
  const second = first === "A" ? "B" : "A";
  if (!p.end) return fail("end");
  if (!p.startsUpper) return fail("capital");
  let method;
  let word = null;
  let attached = null;
  if (p.front) {
    const t = connectorType(p.front);
    if (t !== "sc") return fail("front-word");
    if (p.conn && !(p.front === "if" && p.conn === "then")) return fail("two-joiners");
    if (p.mark === ".") return fail("fragment");
    if (p.mark === ";") return fail("semi-sub");
    if (p.mark !== ",") return fail(p.mark ? "unchecked" : "intro-comma");
    if (p.connComma) return fail("extra-comma");
    method = "sub";
    word = p.front;
    attached = first;
  } else {
    const t = connectorType(p.conn);
    word = p.conn;
    attached = second;
    if (p.mark === "." || p.mark === "!" || p.mark === "?") {
      if (!p.nextUpper) return fail("capital-next");
      if (t === "sc") return fail("fragment");
      if (t === "t" && !p.connComma && p.conn !== "then") return fail("trans-comma");
      if (t === "c" && p.connComma) return fail("extra-comma");
      method = "split";
    } else if (p.mark === ",") {
      if (!t) return fail("splice");
      if (t === "t") return fail("splice-trans");
      if (p.connComma) return fail("extra-comma");
      method = t === "c" ? "coord" : "sub";
    } else if (p.mark === ";") {
      if (t === "c") return fail("semi-coord");
      if (t === "sc") return fail("semi-sub");
      if (t === "t" && !p.connComma && p.conn !== "then") return fail("trans-comma");
      method = "semi";
    } else if (p.mark === "") {
      if (!t || t === "t") return fail("fused");
      if (t === "c") return fail("coord-comma");
      if (p.connComma) return fail("extra-comma");
      method = "sub";
    } else return fail("unchecked", { unchecked: true });
  }
  if (!word) return { ok: true, method, conn: null };
  const fit = connectorFits(item, word, attached);
  if (fit === "no") return fail("meaning");
  if (fit === "side") return fail("side");
  return fit === "weak"
    ? { ok: true, method, conn: word, note: WEAK_NOTE }
    : { ok: true, method, conn: word };
}

const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
/**
 * Writes the sentence the builder describes. choice = { order: "AB"|"BA", word: "" | joining word,
 * place: "mid"|"front", mark: "." | "," | ";" | "" }. Transition words get their comma automatically.
 */
export function assembleRepair(item, { order = "AB", word = "", place = "mid", mark = "," } = {}) {
  const [x, y] = order === "AB" ? [item.a, item.b] : [item.b, item.a];
  const w = String(word || "");
  const tComma = connectorType(w) === "t" ? "," : "";
  if (w && place === "front") {
    const second = mark === "." ? cap(y) : y;
    return `${cap(w)} ${x}${mark} ${second}.`;
  }
  const join = w ? `${mark === "." ? cap(w) : w}${tComma} ${y}` : mark === "." ? cap(y) : y;
  return `${cap(x)}${mark} ${join}.`;
}

/** The methods the authored correct-repair set covers, so the view can say when several repairs work. */
export const methodsIn = (item) => [
  ...new Set(item.accept.map((t) => checkRepair(item, t).method)),
];
