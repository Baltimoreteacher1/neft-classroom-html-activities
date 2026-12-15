// Grammar program model: grades, the compact lesson notation in content/grammar/program/*.json, and the checks.
// Pure functions only, so tools/access-grammar-program.test.mjs can read every lesson without a browser.
//
// Notation, one string per item:
//   show  "The {n:dog} {v:runs}."                          a labelled part: role letter, then the words
//   flip  "I am|I*'*m"                                     one state per column; *stars* mark what changed
//   tap   "The *dog* eats."                                the starred words are the answer
//   build "I like cats. | another right order"
//   pick  "She {runs|run}. ## why ## por qué"              the first option is right; order is shuffled on screen
//   fix   "He ~walk|walks~ home. ## why ## por qué"        wrong, right, then any extra wrong choices
//   scene "The dog runs. | o:🐶💨 = alt = alt es | … ## why ## por qué"   the first picture is right; "/" starts a new row
//   make  { s: "The dog|The dogs / runs.|run.", ok: "00 11" }             one digit per slot, * is any choice, _ is no word
//   paint "The {n:dog} {v:runs}."                          the labelled parts are the answer
//   mark  "Yes, I can. ## cue ## pista"                    the marks listed in mark.m are removed and put back

export const GRADES = Object.freeze([
  { id: "k", key: "gK", file: "k-2", band: "K", picker: "K", n: ["K", "K"], name: ["Kindergarten", "Kínder"] },
  { id: "1", key: "g1", file: "k-2", band: "1", picker: "1", n: ["1", "1"], name: ["Grade 1", "Grado 1"] },
  { id: "2", key: "g2", file: "k-2", band: "2-3", picker: "2-3", n: ["2", "2"], name: ["Grade 2", "Grado 2"] },
  { id: "3", key: "g3", file: "3-5", band: "2-3", picker: "2-3", n: ["3", "3"], name: ["Grade 3", "Grado 3"] },
  { id: "4", key: "g4", file: "3-5", band: "3-5", picker: "4-5", n: ["4", "4"], name: ["Grade 4", "Grado 4"] },
  { id: "5", key: "g5", file: "3-5", band: "3-5", picker: "4-5", n: ["5", "5"], name: ["Grade 5", "Grado 5"] },
  { id: "6", key: "g6", file: "6-8", band: "6-8", picker: "6-8", n: ["6", "6"], name: ["Grade 6", "Grado 6"] },
  { id: "7", key: "g7", file: "6-8", band: "6-8", picker: "6-8", n: ["7", "7"], name: ["Grade 7", "Grado 7"] },
  { id: "8", key: "g8", file: "6-8", band: "6-8", picker: "6-8", n: ["8", "8"], name: ["Grade 8", "Grado 8"] },
]);
export const LESSONS_PER_GRADE = 8;
export const isEarlyGrade = (g) => g.id === "k" || g.id === "1";
/** "grade-4" → the grade, or null. */
export const gradeOfSlug = (slug) =>
  GRADES.find((g) => `grade-${g.id}` === String(slug || "").toLowerCase()) || null;
/** The grade to open for a grade band: the one last used on this device when it fits, else the band's first. */
export const gradeForBand = (band, last = null) =>
  GRADES.find((g) => g.band === band && g.id === last) ||
  GRADES.find((g) => g.band === band) ||
  GRADES[0];

/** Word roles: the label under a highlighted part. The label carries the meaning; the colour only repeats it. */
export const ROLES = Object.freeze({
  n: ["noun", "sustantivo"],
  v: ["verb", "verbo"],
  a: ["adjective", "adjetivo"],
  d: ["adverb", "adverbio"],
  r: ["pronoun", "pronombre"],
  p: ["phrase", "frase"],
  j: ["joining word", "palabra que une"],
  s: ["subject", "sujeto"],
  c: ["clause", "cláusula"],
  m: ["detail", "detalle"],
  q: ["look here", "mira aquí"],
  x: ["look here", "mira aquí"],
});

const EMOJI = /[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}‍️♂♀]+/gu;
const squash = (s) => String(s).replace(/\s+/g, " ").trim();
/** A dash is written with a space after it in the data so it stays its own gap; readers see it closed up. */
export const closeDash = (s) => String(s).replace(/— /g, "—");
/** Words only, for the read-aloud voice and for print. */
export const plain = (s) =>
  squash(
    closeDash(
      String(s)
        .replace(/\{[a-z]:([^}]*)\}/g, "$1")
        .replace(/\*/g, "")
        .replace(EMOJI, " "),
    ),
  ).replace(/\s+([.,!?;])/g, "$1");

/** "The {n:dog} runs" → [{t:"The "},{t:"dog",role:"n"},{t:" runs"}] */
export function parseRich(text) {
  const out = [];
  let at = 0;
  for (const m of String(text).matchAll(/\{([a-z]):([^}]*)\}/g)) {
    if (m.index > at) out.push({ t: text.slice(at, m.index) });
    out.push({ t: m[2], role: m[1] });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ t: text.slice(at) });
  return out;
}
/** "dog*s*" → [{t:"dog"},{t:"s",on:true}] */
export const parseStars = (text) =>
  String(text)
    .split("*")
    .map((t, i) => ({ t, on: i % 2 === 1 }))
    .filter((p) => p.t);

const withWhy = (text) => {
  const [body, en = "", es = ""] = String(text)
    .split(" ## ")
    .map((s) => s.trim());
  return { body, why: [en, es] };
};
const isPicture = (w) => !/[\p{L}\p{N}]/u.test(w);

export function parseTap(text) {
  const words = String(text)
    .split(" ")
    .filter(Boolean)
    .map((w) => ({ t: w.replace(/\*/g, ""), on: w.includes("*"), still: isPicture(w) }));
  return { words, need: words.filter((w) => w.on).length };
}
export function parseBuild(text) {
  const answers = String(text)
    .split("|")
    .map((s) => squash(s));
  return { answers, words: answers[0].split(" ") };
}
export const buildIsRight = (item, words) => item.answers.includes(words.join(" "));

export function parsePick(text) {
  const { body, why } = withWhy(text);
  const m = body.match(/^(.*?)\{([^}]*)\}(.*)$/s);
  if (!m) throw new Error(`pick needs {right|wrong}: ${text}`);
  const options = m[2].split("|");
  // Options that begin with a space or a mark are hard to read alone, so the whole sentence is offered instead.
  const whole = options.some((o) => /^[^\p{L}\p{N}\p{Extended_Pictographic}“]/u.test(o));
  return { before: m[1], after: m[3], options, whole, why };
}
export const pickSentence = (item, i = 0) => closeDash(`${item.before}${item.options[i]}${item.after}`);

export function parseFix(text) {
  const { body, why } = withWhy(text);
  const m = body.match(/^(.*?)~([^~]*)~(.*)$/s);
  if (!m) throw new Error(`fix needs ~wrong|right~: ${text}`);
  const [wrong, right, ...extra] = m[2].split("|").map((s) => s.trim());
  return { before: m[1], after: m[3], wrong, right, extra, why };
}
const plainMarks = (s) => squash(s).replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
/** Capitals count only when the correction is about a capital. */
export function fixIsRight(item, typed) {
  const a = plainMarks(typed).replace(/[.!?]+$/, "");
  const b = plainMarks(item.right);
  if (item.wrong.toLowerCase() === item.right.toLowerCase()) return a === b;
  return a.toLowerCase() === b.toLowerCase();
}

/** Each word keeps any closing quote that follows its mark, so the mark goes back in the right place. */
export function parseMark(text, set) {
  const { body, why } = withWhy(text);
  const marks = [...set];
  const words = body.split(" ").map((w) => {
    const at = [...w].findIndex((ch) => marks.includes(ch));
    return at < 0
      ? { t: w, rest: "", mark: "" }
      : { t: w.slice(0, at), mark: w[at], rest: w.slice(at + 1) };
  });
  return { words, marks, cue: why, need: words.filter((w) => w.mark).length };
}
export const markIsRight = (item, placed) =>
  item.words.every((w, i) => (placed[i] || "") === w.mark);
export const markSentence = (item) =>
  closeDash(item.words.map((w) => w.t + w.mark + w.rest).join(" "));

const SEGMENTS = new Intl.Segmenter("en", { granularity: "grapheme" });
/** "o:🐦/🏠" → the backdrop and its rows; a run of letters is a name tag. */
export function parsePicture(code) {
  const [, bg, body] = code.match(/^([a-z]):(.*)$/s) || [];
  if (!bg) throw new Error(`picture needs a backdrop letter: ${code}`);
  const rows = body.split("/").map((row) =>
    [...row.matchAll(/\p{L}+|[^\p{L}\s]+/gu)].flatMap(([t]) =>
      /\p{L}/u.test(t)
        ? [{ t, tag: true }]
        : [...SEGMENTS.segment(t)].map((x) => ({ t: x.segment })).filter((x) => x.t !== "🏷️"),
    ),
  );
  const width = (r) => r.reduce((n, x) => n + (x.tag ? 1.6 : 1), 0);
  return { bg, rows, n: Math.max(2, ...rows.map(width)) };
}
export function parseScene(text) {
  const { body, why } = withWhy(text);
  const [sentence, ...pics] = body.split(" | ").map((s) => s.trim());
  return {
    sentence,
    why,
    pics: pics.map((p) => {
      const [code, ...alt] = p.split(" = ").map((s) => s.trim());
      return { ...parsePicture(code), code, alt };
    }),
  };
}

export const MAKE_GOAL = 3;
export function parseMake(raw) {
  const slots = raw.s.split(" / ").map((s) => s.split("|").map((x) => x.trim()));
  const rules = raw.ok.split(" ");
  const all = slots.reduce((acc, s) => acc.flatMap((a) => s.map((_, i) => [...a, i])), [[]]);
  const ok = all.filter((sel) => rules.some((r) => [...r].every((c, i) => c === "*" || Number(c) === sel[i])));
  return { slots, rules, all, ok, goal: Math.min(MAKE_GOAL, ok.length) };
}
export const makeSentence = (item, sel) =>
  plain(sel.map((i, k) => item.slots[k][i]).filter((w) => w !== "_").join(" "));
export const makePicture = (item, sel) =>
  sel.flatMap((i, k) => (i == null ? [] : item.slots[k][i].match(EMOJI) || []));
export const makeIsRight = (item, sel) => item.ok.some((o) => o.every((x, i) => x === sel[i]));

export function parsePaint(text) {
  const parts = parseRich(text);
  return { text, parts, roles: [...new Set(parts.map((p) => p.role).filter(Boolean))], need: parts.filter((p) => p.role).length };
}

/** A stable shuffle: the same seed always gives the same order, so a redraw never moves the answers. */
export function shuffled(list, seed) {
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const next = () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
/** Shuffled, but never left in the answer order. */
export function scrambled(list, seed) {
  for (let i = 0; i < 12; i += 1) {
    const out = shuffled(list, `${seed}:${i}`);
    if (out.some((x, k) => x !== list[k])) return out;
  }
  return [...list].reverse();
}

export const flipRows = (lesson) => lesson.flip.r.map((r) => r.split("|").map((s) => s.trim()));
export const sortCards = (lesson) =>
  lesson.sort.w.flatMap((group, bin) => group.split(";").map((t) => ({ t: t.trim(), bin })));

const FLAT = { scene: "try", paint: "try", make: "practice", tap: "try", sort: "try", match: "try", build: "practice", mark: "practice", pick: "practice", fix: "practice" };
/** Every activity in a lesson, in teaching order: guided first, then practice. The writing step follows. */
export function activitiesOf(lesson) {
  const scene = (i) => ({ type: "scene", id: `scene${i}`, raw: lesson.scene[i] });
  const paint = (i) => ({ type: "paint", id: `paint${i}`, raw: lesson.paint[i] });
  const list = [scene(0), { type: "sort", id: "sort", raw: lesson.sort }];
  lesson.tap.slice(1).forEach((raw, i) => list.push({ type: "tap", id: `tap${i}`, raw, ask: lesson.tap[0] }));
  list.push(paint(0), { type: "match", id: "match", raw: lesson.flip });
  list.push({ type: "make", id: "make", raw: lesson.make });
  (lesson.build || []).forEach((raw, i) => list.push({ type: "build", id: `build${i}`, raw }));
  (lesson.mark?.s || []).forEach((raw, i) => list.push({ type: "mark", id: `mark${i}`, raw, set: lesson.mark.m }));
  (lesson.pick || []).forEach((raw, i) => list.push({ type: "pick", id: `pick${i}`, raw }));
  (lesson.fix || []).forEach((raw, i) => list.push({ type: "fix", id: `fix${i}`, raw }));
  list.push({ ...scene(1), step: "practice" }, { ...paint(1), step: "practice" });
  return list.map((a) => ({ step: FLAT[a.type], ...a, lesson }));
}
/** How many answers a learner gives in a lesson: each sorted card and matched pair counts, plus the writing. */
export const responsesIn = (lesson) =>
  activitiesOf(lesson).reduce(
    (n, a) =>
      n +
      (a.type === "sort" ? sortCards(lesson).length
      : a.type === "match" ? flipRows(lesson).length
      : a.type === "make" ? parseMake(a.raw).goal
      : a.type === "paint" ? parsePaint(a.raw).need
      : 1),
    1,
  );

export const REVIEW_SIZE = 10;
/** A mixed review for one grade: items from every lesson, lessons with more misses first, no two alike. */
export function reviewSet(lessons, seed, missesOf = () => 0) {
  const pools = shuffled(lessons, `${seed}:lessons`)
    .sort((a, b) => missesOf(b) - missesOf(a))
    .map((l) =>
      shuffled(
        activitiesOf(l).filter((a) => a.type !== "sort" && a.type !== "match"),
        `${seed}:${l.id}`,
      ),
    );
  const out = [];
  for (let round = 0; out.length < REVIEW_SIZE && round < 20; round += 1)
    for (const pool of pools) {
      const last = out.at(-1)?.type;
      const at = Math.max(0, pool.findIndex((a) => a.type !== last));
      const [a] = pool.splice(at, 1);
      if (a && out.length < REVIEW_SIZE) out.push({ ...a, id: `${a.lesson.id}:${a.id}` });
    }
  return out;
}

/** Plain checks on a learner's own sentence. They look at form only and never judge the idea. */
export function writingChecks(text) {
  const t = squash(text);
  return {
    words: t ? t.split(" ").length : 0,
    capital: /^["“'‘(¿¡]*\p{Lu}/u.test(t),
    end: /[.!?…]["”'’)]*$/.test(t),
    loneI: /(^|\s)i(?=[\s'’,.!?]|$)/.test(t),
  };
}
