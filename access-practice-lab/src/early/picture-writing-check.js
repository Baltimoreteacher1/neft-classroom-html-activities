// Kind, deterministic feedback for young writers in Picture to Sentence (/early/picture-writing). Pure, no DOM.
//
// Contract (tools/access-early-writing.test.mjs holds it):
//  * One next step at a time, chosen by a fixed order of simple checks: words, a picture word, a doing word, a capital
//    letter, an end mark, then the stage's own shape (sentence count, because / but / so, order words, a closing).
//  * Never a score, a level or a mark. Never a corrected copy of the writing: the result holds no rewritten text.
//  * Spelling is never checked. Invented spelling counts: "bs" for bus and "apls" for apples are picture words.
//  * No answer leak: messages are written here and use only the student's own words or the word bank's words, never
//    a task's model sentences.
//  * It says plainly what it can and cannot see.
import { COMMON_VERBS } from "../lang/lexicon.js";
import { sentences, tokenize } from "../lang/text.js";

/** Doing words a K-2 writer uses that the 6-8 lexicon leaves out (it lists base forms of content verbs). */
const EXTRA_VERBS = new Set(
  "am is are was were be has have had can will do does did get got go goes went see saw like love want need eat ate drink run ran hop jump swim fly flew sit sat stand stood wave smile hold held pick wear wore melt bend blow rain snow roll ride sleep slept wash rub rinse dry come came put set fall fell feel felt find found make made look give gave take took say said bring brought play help count measure share invite thank".split(
    " ",
  ),
);
const WHEN_WORDS = [
  "today",
  "yesterday",
  "tomorrow",
  "morning",
  "afternoon",
  "night",
  "noon",
  "after",
  "before",
  "winter",
  "summer",
  "spring",
  "fall",
  "day",
  "week",
  "saturday",
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "now",
  "then",
  "always",
  "every",
  "when",
  "once",
];
const WHERE_WORDS = [
  "in",
  "at",
  "on",
  "under",
  "by",
  "near",
  "next",
  "inside",
  "outside",
  "home",
  "school",
  "park",
  "street",
];
const WHY_WORDS = ["because", "so", "to", "for"];
const JOINERS = ["because", "but", "so"];
const FIRST = ["first"];
const MIDDLE = ["next", "then", "second", "after"];
const LAST = ["last", "finally", "end"];
const CLOSERS = [
  "that is",
  "that's",
  "now",
  "in the end",
  "at last",
  "finally",
  "so",
  "i think",
  "i like",
  "i love",
  "i hope",
  "this is how",
  "that is how",
  "from",
];

const LITTLE = new Set(
  "a an and as at be by do go he i if in is it me my no of on or so the to up us we she her his you was are see".split(
    " ",
  ),
);

/** Letters only, lower case. */
const letters = (w) =>
  String(w || "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

/** A sound skeleton: the first letter, then consonants with common spellings of one sound folded together. */
export function skeleton(word) {
  let w = letters(word);
  if (!w) return "";
  w = w
    .replace(/ph/g, "f")
    .replace(/ck/g, "k")
    .replace(/qu/g, "kw")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/c/g, "k")
    .replace(/x/g, "ks")
    .replace(/wh/g, "w");
  const head = w[0];
  const tail = w
    .slice(1)
    .replace(/[aeiouy]/g, "")
    .replace(/(.)\1+/g, "$1");
  return `${head}${tail}`.replace(/(.)\1+/g, "$1");
}

function editDistance(a, b) {
  if (a === b) return 0;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length];
}

/**
 * Whether a written attempt can stand for `target`: the same word, a plural or -s/-ed/-ing form, or an invented
 * spelling with the same first sound and nearly the same consonant skeleton. Generous on purpose: it decides only
 * whether to say "you used a picture word", never whether a word is spelled right.
 */
export function soundsLike(attempt, target) {
  const a = letters(attempt);
  const t = letters(target);
  if (!a || !t) return false;
  if (a === t) return true;
  // A common little word is that word, not an attempt at a picture word ("is" is not "ice").
  if (LITTLE.has(a)) return false;
  const roots = (w) =>
    new Set([
      w,
      w.replace(/s$/, ""),
      w.replace(/es$/, ""),
      w.replace(/ed$/, ""),
      w.replace(/d$/, ""),
      w.replace(/ing$/, ""),
    ]);
  const ra = roots(a);
  const rt = roots(t);
  if (a.length >= 3 && [...ra].some((r) => r.length >= 3 && rt.has(r))) return true;
  if (a.length < 2 || t.length < 3) return false;
  const sa = skeleton(a);
  const st = skeleton(t);
  if (sa[0] !== st[0]) return false;
  if (sa === st || [...rt].some((r) => skeleton(r) === sa)) return true;
  return sa.length >= 3 && st.length >= 3 && editDistance(sa, st) <= 1 && Math.abs(a.length - t.length) <= 3;
}

/** Bank words (single words of multi-word entries too) the student wrote, as [bank word, what the student wrote]. */
export function wordsUsed(text, list) {
  const toks = tokenize(text).map((t) => t.text);
  const found = [];
  for (const entry of list) {
    const parts = String(entry)
      .split(/\s+/)
      .filter((p) => p.length >= 3 && !LITTLE.has(p.toLowerCase()));
    const hit = toks.find((tok) => parts.some((p) => soundsLike(tok, p)));
    if (hit && !found.some(([w]) => w === entry)) found.push([entry, hit]);
  }
  return found;
}

const hasPhrase = (lower, words) =>
  words.some((w) => new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(lower));
const firstAt = (lower, words) =>
  Math.min(
    ...words
      .map((w) => lower.search(new RegExp(`(^|[^a-z])${w}([^a-z]|$)`)))
      .map((i) => (i < 0 ? Infinity : i)),
  );

function hasVerb(text, task) {
  const doWords = (task?.bank || []).filter((b) => b[3] === "do").map((b) => b[0]);
  return tokenize(text).some((t) => {
    const w = t.lower;
    const base = [
      w,
      w.replace(/s$/, ""),
      w.replace(/es$/, ""),
      w.replace(/ed$/, ""),
      w.replace(/d$/, ""),
      w.replace(/ing$/, ""),
      w.replace(/ies$/, "y"),
    ];
    if (base.some((b) => b && (COMMON_VERBS.has(b) || EXTRA_VERBS.has(b)))) return true;
    return doWords.some((d) =>
      String(d)
        .split(/\s+/)
        .some((p) => p.length >= 3 && soundsLike(w, p)),
    );
  });
}

const msg = (id, en, es) => ({ id, en, es });

/** What the check looks at and what it cannot see, shown with every result. */
export const CHECK_LIMITS = [
  "This check looks for a few things: a capital letter, an end mark, a doing word, words from the picture, how many sentences, and joining or order words. It does not check spelling. It cannot tell if your idea is true, if it makes sense, or how good it is. Read it to a grown-up or a friend to find out more.",
  "Esta revisión busca pocas cosas: una letra mayúscula, un signo al final, una palabra de acción, palabras del dibujo, cuántas oraciones hay y palabras para unir o para ordenar. No revisa la ortografía. No puede saber si tu idea es verdad, si tiene sentido ni qué tan buena es. Léela a un adulto o a un amigo para saber más.",
];

/** Stage shapes: how many sentences a stage asks for, and which extra check it adds. */
export const STAGE_SHAPE = {
  build: { min: 1 },
  write: { min: 1 },
  sentence: { min: 1 },
  expand: { min: 1, expand: true },
  connect: { min: 2, order: "some" },
  because: { min: 1, join: true },
  sequence: { min: 3, order: "all" },
  paragraph: { min: 4, closing: true },
};

/**
 * Feedback for one piece of writing. `band` is "K" | "1" | "2-3", `stage` a key of STAGE_SHAPE, `task` a task from
 * content/early-writing/tasks.json. Returns { next, working, seen, limits }: `next` is the one next step (or null when
 * every check this stage makes is met), `working` lists what the writing already does, `seen` the plain counts.
 */
export function checkWriting(text, { band = "K", stage = "write", task = null } = {}) {
  const raw = String(text || "");
  const words = tokenize(raw);
  const sents = sentences(raw).filter((s) => tokenize(s.text).length);
  const lower = raw.toLowerCase();
  const shape = STAGE_SHAPE[stage] || STAGE_SHAPE.write;
  const pictureList = [
    ...new Set([
      ...(task?.keyNouns || []),
      ...(task?.bank || []).filter((b) => ["who", "what", "where"].includes(b[3])).map((b) => b[0]),
    ]),
  ];
  const pictureWords = wordsUsed(raw, pictureList).map(([w, wrote]) => ({ word: w, wrote }));
  const verb = hasVerb(raw, task);
  const startsCapital =
    sents.length > 0 &&
    sents.every((s, i) => (band === "K" && i > 0) || /^[^A-Za-z]*[A-Z]/.test(s.text));
  const ends = /[.!?]["”')\]]*\s*$/.test(raw.trim());
  const working = [];
  const seen = {
    words: words.length,
    sentences: sents.length,
    pictureWords: pictureWords.map((p) => p.wrote),
  };
  const result = (next) => ({ next, working, seen, limits: CHECK_LIMITS });

  if (!words.length)
    return result(
      msg(
        "words",
        "Say your idea out loud first. Then write it, or use the talk button.",
        "Primero di tu idea en voz alta. Después escríbela o usa el botón para hablar.",
      ),
    );

  if (pictureWords.length) {
    const list = pictureWords.map((p) => p.wrote).join(", ");
    working.push(
      msg(
        "picture",
        `You used words from the picture: ${list}.`,
        `Usaste palabras del dibujo: ${list}.`,
      ),
    );
  }
  if (verb) working.push(msg("verb", "You have a doing word.", "Tienes una palabra de acción."));
  if (startsCapital)
    working.push(
      msg(
        "capital",
        band === "K"
          ? "Your sentence starts with a capital letter."
          : "Your sentences start with capital letters.",
        band === "K"
          ? "Tu oración empieza con mayúscula."
          : "Tus oraciones empiezan con mayúscula.",
      ),
    );
  if (ends) working.push(msg("end", "You put an end mark.", "Pusiste un signo al final."));

  if (!pictureWords.length)
    return result(
      msg(
        "picture",
        "Tell about the picture. Look at it again and use a word from the word bank.",
        "Cuenta sobre el dibujo. Míralo otra vez y usa una palabra del banco de palabras.",
      ),
    );
  if (!verb)
    return result(
      msg(
        "verb",
        "Tell what someone is doing. Add a doing word. If you already wrote one, read it to a grown-up.",
        "Di qué está haciendo alguien. Agrega una palabra de acción. Si ya la escribiste, léela a un adulto.",
      ),
    );
  if (!startsCapital)
    return result(
      msg(
        "capital",
        band === "K"
          ? "Start your sentence with a capital letter."
          : "Start each sentence with a capital letter.",
        band === "K" ? "Empieza tu oración con mayúscula." : "Empieza cada oración con mayúscula.",
      ),
    );
  if (!ends)
    return result(
      msg(
        "end",
        "Put an end mark at the end: a period, a question mark or an exclamation mark.",
        "Pon un signo al final: un punto, un signo de pregunta o de exclamación.",
      ),
    );

  if (sents.length < shape.min) {
    const more = shape.min - sents.length;
    return result(
      msg(
        "count",
        more === 1
          ? "Add one more sentence that tells what happens next."
          : `Add ${more} more sentences. Tell what happens next.`,
        more === 1
          ? "Agrega una oración más que diga qué pasa después."
          : `Agrega ${more} oraciones más. Di qué pasa después.`,
      ),
    );
  }
  if (sents.length >= 2)
    working.push(
      msg("count", `You wrote ${sents.length} sentences.`, `Escribiste ${sents.length} oraciones.`),
    );

  if (shape.expand) {
    const answered = ["where", "when", "why"].filter((k) => {
      const bankHit = (task?.bank || []).some((b) => b[3] === k && wordsUsed(raw, [b[0]]).length);
      if (bankHit) return true;
      return hasPhrase(lower, k === "where" ? WHERE_WORDS : k === "when" ? WHEN_WORDS : WHY_WORDS);
    });
    if (!answered.length)
      return result(
        msg(
          "expand",
          "Make your sentence bigger. Answer one more question: where, when or why?",
          "Haz tu oración más grande. Contesta una pregunta más: ¿dónde, cuándo o por qué?",
        ),
      );
    working.push(
      msg(
        "expand",
        `Your sentence tells ${answered.join(" and ")}.`,
        `Tu oración dice ${answered.map((k) => ({ where: "dónde", when: "cuándo", why: "por qué" })[k]).join(" y ")}.`,
      ),
    );
  }
  if (shape.join) {
    if (!hasPhrase(lower, JOINERS))
      return result(
        msg(
          "join",
          "Tell more with a joining word: because, but or so.",
          "Di más con una palabra para unir: because, but o so.",
        ),
      );
    working.push(msg("join", "You used a joining word.", "Usaste una palabra para unir."));
  }
  // A note or an invitation connects its sentences without order words; a story or a how-to uses them.
  if (shape.order === "some" && !["note", "invitation"].includes(task?.form)) {
    if (!hasPhrase(lower, [...FIRST, ...MIDDLE, ...LAST]))
      return result(
        msg(
          "order",
          "Show the order. Start a sentence with First, Then or Last.",
          "Muestra el orden. Empieza una oración con First, Then o Last.",
        ),
      );
    working.push(msg("order", "You used an order word.", "Usaste una palabra de orden."));
  }
  if (shape.order === "all") {
    const a = firstAt(lower, FIRST);
    const b = firstAt(lower, MIDDLE);
    const c = firstAt(lower, LAST);
    const missing = [a, b, c].findIndex((i) => i === Infinity);
    if (missing >= 0) {
      const word = [
        ["First", "First"],
        ["Next", "Next"],
        ["Last", "Last"],
      ][missing];
      return result(
        msg(
          "order",
          `Add the order word ${word[0]} to one of your steps.`,
          `Agrega la palabra de orden ${word[1]} a uno de tus pasos.`,
        ),
      );
    }
    if (!(a < b && b < c))
      return result(
        msg(
          "order",
          "Check the order: First comes before Next, and Next comes before Last.",
          "Revisa el orden: First va antes de Next, y Next va antes de Last.",
        ),
      );
    working.push(
      msg(
        "order",
        "Your steps are in order: first, next, last.",
        "Tus pasos están en orden: primero, después, al final.",
      ),
    );
  }
  if (shape.closing) {
    const lastSent = sents.at(-1).text.toLowerCase();
    const firstSent = sents[0].text;
    const topicWords = wordsUsed(firstSent, pictureList).map(([w]) => w);
    if (!topicWords.length)
      return result(
        msg(
          "topic",
          "Start with a topic sentence that tells what your writing is about.",
          "Empieza con una oración principal que diga de qué trata tu escrito.",
        ),
      );
    working.push(
      msg("topic", "Your first sentence tells the topic.", "Tu primera oración dice el tema."),
    );
    const closes =
      CLOSERS.some((c) => lastSent.startsWith(c) || lastSent.includes(` ${c} `)) ||
      wordsUsed(sents.at(-1).text, topicWords).length > 0;
    if (!closes)
      return result(
        msg(
          "closing",
          "Add a closing sentence that wraps up your idea.",
          "Agrega una oración final que cierre tu idea.",
        ),
      );
    working.push(
      msg("closing", "Your last sentence wraps it up.", "Tu última oración cierra la idea."),
    );
  }
  return result(null);
}
