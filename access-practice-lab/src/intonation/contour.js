// Contours for the Intonation Mirror: authored guide lines, the learner's contour, shape labels and the one
// shape-based observation. Pure functions (no DOM) so tools/intonation.test.mjs can check them in Node.
//
// Honesty rules (PLATFORM.md rule 1): nothing here scores, rates or grades. A contour is described by its shape
// ("rises at the end"); the observation compares shapes and is withheld when the signal is not clear enough.

export const PATTERNS = Object.freeze(["rise", "fall", "rise-fall", "list", "wh-fall", "yn-rise"]);

/** The shape the end of each authored pattern makes. */
export const PATTERN_SHAPE = Object.freeze({
  rise: "rise",
  "yn-rise": "rise",
  fall: "fall",
  "wh-fall": "fall",
  list: "fall",
  "rise-fall": "rise-fall",
});

export const POINTS = 48;

const letters = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z]/g, "");

/**
 * Parse an authored syllable line. Words are separated by spaces, syllables by "-".
 * A leading ' marks a stressed syllable and ! the main stress (where the voice moves most).
 * "Do you 'like !piz-za" → [{ text:"Do", word:0, stress:0 }, …, { text:"piz", word:3, stress:2 }, …]
 */
export function parseSyllables(line) {
  const out = [];
  String(line)
    .trim()
    .split(/\s+/)
    .forEach((word, w) => {
      for (const part of word.split("-")) {
        const stress = part.startsWith("!") ? 2 : part.startsWith("'") ? 1 : 0;
        out.push({ text: part.replace(/^[!']/, ""), word: w, stress });
      }
    });
  return out;
}

/** True when the syllable line spells exactly the words of the sentence (letters only, any case). */
export function syllablesMatchText(line, text) {
  const words = String(text).split(/\s+/).map(letters).filter(Boolean);
  const sylWords = [];
  for (const s of parseSyllables(line))
    sylWords[s.word] = (sylWords[s.word] || "") + letters(s.text);
  return words.length === sylWords.length && words.every((w, i) => w === sylWords[i]);
}

/** The word carrying the main stress (falls back to the last stressed word, then the last word). */
export function nucleusWord(sentence) {
  const syl = parseSyllables(sentence.syllables);
  const words = String(sentence.text).split(/\s+/);
  const main =
    syl.find((s) => s.stress === 2) || [...syl].reverse().find((s) => s.stress === 1) || syl.at(-1);
  return (words[main?.word] || "").replace(/[^\p{L}'’-]/gu, "");
}

// Smoothstep between two key points.
const ease = (t) => t * t * (3 - 2 * t);
function interpolate(keys, x) {
  if (x <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [x1, y1] = keys[i];
    const [x0, y0] = keys[i - 1];
    if (x <= x1) return y0 + (y1 - y0) * ease((x - x0) / Math.max(1e-9, x1 - x0));
  }
  return keys.at(-1)[1];
}

/**
 * Where each syllable sits in time, as fractions of the sentence: [{ start, centre, end }].
 * Stressed syllables are a little longer, the main stress much longer and the syllables after it lengthen too
 * (speakers slow down at the end), so the pitch movement on the last word gets room, as it does in real speech.
 */
export function syllableTimes(syl) {
  const main = mainStressIndex(syl);
  const w = syl.map((s, i) => (i === main ? 2.5 : i > main ? 1.4 : s.stress ? 1.3 : 1));
  const total = w.reduce((a, b) => a + b, 0) || 1;
  let at = 0;
  return w.map((wi) => {
    const start = at / total;
    at += wi;
    const end = at / total;
    return { start, centre: (start + end) / 2, end };
  });
}

/** Index of the main-stress syllable (else the last stressed one, else the last syllable). */
export function mainStressIndex(syl) {
  const main = syl.findIndex((s) => s.stress === 2);
  if (main >= 0) return main;
  return syl.reduce((last, s, i) => (s.stress ? i : last), Math.max(0, syl.length - 1));
}

/**
 * The authored guide as POINTS samples over [0, 1], in semitones around the speaker's middle.
 * Stressed syllables get a small lift; the pattern decides what the voice does from the main stress on.
 * Lists rise at each comma and fall on the last item.
 */
export function guideContour(sentence, n = POINTS) {
  const syl = parseSyllables(sentence.syllables);
  const times = syllableTimes(syl);
  const mainIdx = mainStressIndex(syl);
  const xs = times[mainIdx]?.start ?? 0.7;
  const xc = times[mainIdx]?.centre ?? 0.8;
  const lead = (x) => Math.max(0.03, x);
  const pattern = sentence.pattern;
  // Key points: [x, semitones].
  let keys;
  if (pattern === "rise" || pattern === "yn-rise")
    keys = [
      [0, 0.5],
      [lead(xs), -1.5],
      [1, 5],
    ];
  else if (pattern === "rise-fall")
    keys = [
      [0, -1.5],
      [lead(xs), -1],
      [xs + 0.4 * (xc - xs) + 0.02, 4],
      [1, -4],
    ];
  else if (pattern === "list") {
    // Each comma closes an item that ends higher; the last item falls.
    const words = String(sentence.text).split(/\s+/);
    const commaWords = words.map((w, i) => (/,$/.test(w) ? i : -1)).filter((i) => i >= 0);
    keys = [[0, 1]];
    for (const w of commaWords) {
      const lastSyl = syl.reduce((last, s, i) => (s.word === w ? i : last), -1);
      if (lastSyl < 0 || lastSyl >= mainIdx) continue;
      const x = times[lastSyl].end;
      keys.push([Math.max(keys.at(-1)[0] + 0.02, x - 0.07), -0.5], [x, 2.5]);
    }
    keys.push([Math.max(keys.at(-1)[0] + 0.02, xs), 2], [1, -4]);
  } else if (pattern === "wh-fall")
    keys = [
      [0, 2.5],
      [lead(xs - 0.06), 1],
      [Math.max(lead(xs - 0.06) + 0.01, xs), 2.5],
      [1, -4],
    ];
  else
    keys = [
      [0, 1.5],
      [lead(xs - 0.06), 0.5],
      [Math.max(lead(xs - 0.06) + 0.01, xs), 2],
      [1, -4],
    ];
  keys.sort((a, b) => a[0] - b[0]);
  // Stress bumps for the other stressed syllables (before the main one), small so they never change the shape.
  const bumps = syl
    .map((s, i) => ({ s, i }))
    .filter(({ s, i }) => s.stress === 1 && i < mainIdx)
    .map(({ i }) => times[i].centre);
  const points = [];
  for (let k = 0; k < n; k++) {
    const x = k / (n - 1);
    let y = interpolate(keys, x);
    for (const b of bumps) y += 1.1 * Math.exp(-(((x - b) / 0.045) ** 2));
    points.push(y);
  }
  return points;
}

/** Stressed syllables of the guide as dots: [{ x, size, text }], size 1 (stressed) or 2 (main stress). */
export function guideDots(sentence) {
  const syl = parseSyllables(sentence.syllables);
  const times = syllableTimes(syl);
  return syl.map((s, i) => ({ x: times[i].centre, size: s.stress, text: s.text })).filter((d) => d.size > 0);
}

/**
 * The learner's contour, normalised to their own voiced span and resampled to `n` points.
 * Unvoiced gaps inside the span are bridged linearly so the line stays smooth. Returns null with too few voiced frames.
 */
export function learnerContour(frames, n = POINTS) {
  const voiced = frames.filter((f) => f.st !== null && f.st !== undefined);
  if (voiced.length < 2) return null;
  const t0 = voiced[0].t;
  const t1 = voiced.at(-1).t;
  if (t1 - t0 <= 0) return null;
  const pts = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const t = t0 + ((t1 - t0) * k) / (n - 1);
    while (j < voiced.length - 2 && voiced[j + 1].t < t) j++;
    const a = voiced[j];
    const b = voiced[j + 1];
    const u = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0;
    pts.push(a.st + (b.st - a.st) * u);
  }
  return smooth(pts, 3);
}

/** Moving average (odd window). */
export function smooth(values, k = 3) {
  const h = Math.floor(k / 2);
  return values.map((_, i) => {
    let s = 0;
    let c = 0;
    for (let j = Math.max(0, i - h); j <= Math.min(values.length - 1, i + h); j++) {
      s += values[j];
      c++;
    }
    return s / c;
  });
}

const meanOf = (pts, a, b) => {
  const lo = Math.floor(a * (pts.length - 1));
  const hi = Math.max(lo, Math.ceil(b * (pts.length - 1)));
  let s = 0;
  for (let i = lo; i <= hi; i++) s += pts[i];
  return s / (hi - lo + 1);
};

/**
 * Shape of a contour: "rise", "fall", "rise-fall" or "level".
 * End direction compares the last 15% with the stretch at 55–75%; a rise-fall needs a clear peak in the middle
 * (well above the start and the end) and a falling end.
 */
export function classifyContour(pts) {
  if (!pts || pts.length < 8) return "level";
  const end = meanOf(pts, 0.88, 1);
  const before = meanOf(pts, 0.55, 0.75);
  const start = meanOf(pts, 0, 0.15);
  const endDelta = end - before;
  let peak = -Infinity;
  let peakAt = 0;
  pts.forEach((y, i) => {
    if (y > peak) {
      peak = y;
      peakAt = i / (pts.length - 1);
    }
  });
  if (endDelta > 1.5) return "rise";
  const midPeak = peakAt > 0.2 && peakAt < 0.85 && peak - start > 2.5 && peak - end > 3;
  if (midPeak && endDelta < -1) return "rise-fall";
  if (endDelta < -1.5 || end - Math.max(start, before) < -2.5) return "fall";
  return "level";
}

const SHAPE_TEXT = {
  rise: { en: "rises at the end", es: "sube al final" },
  fall: { en: "falls at the end", es: "baja al final" },
  "rise-fall": { en: "goes up in the middle, then falls", es: "sube en el medio y luego baja" },
  level: { en: "stays mostly level", es: "se mantiene casi al mismo nivel" },
};

/** Screen-reader (and visible) description of a contour's shape, { en, es }. Adds the word when it is known. */
export function describeShape(shape, word = "") {
  const base = SHAPE_TEXT[shape] || SHAPE_TEXT.level;
  if (!word) return { ...base };
  if (shape === "fall") return { en: `falls on "${word}"`, es: `baja en «${word}»` };
  if (shape === "rise") return { en: `rises on "${word}"`, es: `sube en «${word}»` };
  if (shape === "rise-fall")
    return { en: `goes up on "${word}", then falls`, es: `sube en «${word}» y luego baja` };
  return { ...base };
}

/** The signal is clear enough to say something about its shape. */
export function isReliable(analysis) {
  if (!analysis || analysis.voicedCount < 25) return false;
  const [a, b] = analysis.span;
  if (b - a < 0.4) return false;
  const inSpan = analysis.frames.filter((f) => f.t >= a && f.t <= b);
  const voicedShare = inSpan.filter((f) => f.st !== null).length / Math.max(1, inSpan.length);
  return voicedShare >= 0.35;
}

/**
 * One observation comparing the learner's shape with the guide's, { en, es }, or null when nothing should be said.
 * Never a score or a judgement of accent: it names what the voice did, or one thing to try.
 */
export function observe(sentence, learnerPts, reliable) {
  if (!reliable || !learnerPts) return null;
  const want = PATTERN_SHAPE[sentence.pattern] || "fall";
  const got = classifyContour(learnerPts);
  const word = nucleusWord(sentence);
  if (want === "rise") {
    if (got === "rise")
      return {
        en: "Your voice went up at the end, like the guide.",
        es: "Tu voz subió al final, como la guía.",
      };
    return {
      en: `Try letting your voice go up on "${word}".`,
      es: `Intenta que tu voz suba en «${word}».`,
    };
  }
  if (want === "rise-fall") {
    if (got === "rise-fall")
      return {
        en: "Your voice went up and then down, like the guide.",
        es: "Tu voz subió y luego bajó, como la guía.",
      };
    if (got === "fall")
      return {
        en: `Your voice went down at the end, like the guide. Try lifting it a little more on "${word}" first.`,
        es: `Tu voz bajó al final, como la guía. Prueba subirla un poco más en «${word}» primero.`,
      };
    return {
      en: `Try lifting your voice on "${word}", then letting it fall.`,
      es: `Intenta subir la voz en «${word}» y luego dejarla bajar.`,
    };
  }
  if (got === "fall" || got === "rise-fall")
    return {
      en: "Your voice went down at the end, like the guide.",
      es: "Tu voz bajó al final, como la guía.",
    };
  return {
    en: `Try letting your voice go down on "${word}".`,
    es: `Intenta que tu voz baje en «${word}».`,
  };
}

/**
 * Loudness peaks inside the voiced span as stress dots: [{ x, size }] with size in (0, 1].
 * `count` is how many stressed syllables the sentence has; peaks are at least 120 ms apart.
 */
export function stressDots(analysis, count = 2) {
  const { frames, span } = analysis || {};
  if (!frames?.length) return [];
  const [a, b] = span;
  if (b <= a) return [];
  const inSpan = frames.filter((f) => f.t >= a && f.t <= b);
  const levels = smooth(
    inSpan.map((f) => (f.st !== null ? f.rms : 0)),
    5,
  );
  const max = Math.max(...levels, 1e-9);
  const peaks = [];
  for (let i = 1; i < levels.length - 1; i++)
    if (levels[i] >= levels[i - 1] && levels[i] > levels[i + 1] && levels[i] > 0.35 * max)
      peaks.push(i);
  peaks.sort((p, q) => levels[q] - levels[p]);
  const chosen = [];
  for (const p of peaks) {
    if (chosen.length >= Math.max(1, count)) break;
    if (chosen.every((c) => Math.abs(inSpan[c].t - inSpan[p].t) >= 0.12)) chosen.push(p);
  }
  return chosen
    .sort((p, q) => p - q)
    .map((p) => ({ x: (inSpan[p].t - a) / (b - a), size: levels[p] / max }));
}

/** A contrasting shape for the listen-and-tap mode. */
export const contrastPattern = (pattern) =>
  ({
    rise: "fall",
    "yn-rise": "fall",
    fall: "rise",
    "wh-fall": "yn-rise",
    list: "rise",
    "rise-fall": "rise",
  })[pattern] || "rise";

/** Validate one content sentence; returns a list of problems (empty when fine). */
export function sentenceProblems(s) {
  const p = [];
  if (!s?.id) p.push("missing id");
  if (!s?.text) p.push(`${s?.id}: missing text`);
  if (!PATTERNS.includes(s?.pattern)) p.push(`${s?.id}: bad pattern ${s?.pattern}`);
  if (!s?.syllables || !syllablesMatchText(s.syllables, s.text))
    p.push(`${s?.id}: syllables do not spell the text`);
  if (s?.syllables && !parseSyllables(s.syllables).some((x) => x.stress === 2))
    p.push(`${s?.id}: no main stress (!)`);
  if (!s?.tip?.en || !s?.tip?.es) p.push(`${s?.id}: tip needs en and es`);
  if (!s?.es) p.push(`${s?.id}: missing Spanish meaning`);
  return p;
}
