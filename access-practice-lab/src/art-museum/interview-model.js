// Interview the artist: the learner asks, the artist answers. Pure logic, no DOM.
// The skill practised is FORMING QUESTIONS (a question word first, a question mark last) and listening to the answer.
// The artist is pretend, and every answer is built only from what the tour already says about the painting: its
// description, its style, its museum card and its five details. Nothing is invented about real artists.
// Spanish is a draft for native-speaker review.
import { HOTSPOTS } from "./hotspots.js";
import { TERMS } from "./glossary.js";

export const QUESTION_KINDS = Object.freeze([
  "describe",
  "colors",
  "style",
  "detail",
  "feeling",
  "about",
]);
/** Asking about this many different things finishes an interview. */
export const INTERVIEW_GOAL = 3;

const QWORDS = [
  "what",
  "why",
  "how",
  "where",
  "when",
  "who",
  "which",
  "whose",
  "do",
  "does",
  "did",
  "is",
  "are",
  "was",
  "were",
  "can",
  "could",
  "would",
  "will",
  "have",
  "has",
  "should",
];

/** Question starters a learner can tap, by band. Early bands tap whole questions instead (see questionCards). */
export function starters(band) {
  if (band === "2-3") return ["What", "Why", "How", "Where", "Do you"];
  if (band === "3-5") return ["What", "Why", "How", "Which", "Where", "Did you"];
  return ["What", "Why", "How", "Which", "To what extent", "Did you"];
}

/** Bands that tap ready-made questions (and say them aloud) rather than build their own. */
export const tapsQuestions = (band) => band === "K" || band === "1";

/** Ready-made questions for an artwork: one per kind, with a detail word from the painting. */
export function questionCards(art) {
  const detail = (HOTSPOTS[art.id] || [])[0]?.[2] || art.vocab?.[0]?.en || "picture";
  return [
    { kind: "describe", en: "What did you paint?", es: "¿Qué pintaste?" },
    { kind: "colors", en: "What colors did you use?", es: "¿Qué colores usaste?" },
    {
      kind: "detail",
      en: `Why did you paint the ${detail}?`,
      es: `¿Por qué pintaste: ${detail}?`,
      word: detail,
    },
    { kind: "style", en: "How did you make it?", es: "¿Cómo lo hiciste?" },
  ];
}

/** Ideas a learner can borrow (they land in the box, the learner still sends them), sized by band. */
export function exampleQuestions(band, art) {
  const detail = (HOTSPOTS[art.id] || [])[1]?.[2] || "picture";
  if (band === "6-8")
    return [
      `What does ${detail} mean in your painting?`,
      "How does your style change the mood?",
      "Which colors did you use to create contrast?",
    ];
  if (band === "3-5")
    return [
      `What does ${detail} mean in your painting?`,
      "Why did you paint it in this style?",
      "What colors did you use and why?",
    ];
  return [`Where is the ${detail}?`, "What colors did you use?", "How did you make it?"];
}

const lower = (s) =>
  ` ${String(s || "")
    .toLowerCase()
    .replace(/[^a-z' ]+/g, " ")
    .replace(/\s+/g, " ")} `;

/** Which detail of this painting a question names, if any (plurals count). */
function detailIn(text, art) {
  const l = lower(text);
  for (const [, , word] of HOTSPOTS[art.id] || []) {
    const w = word.toLowerCase();
    if (l.includes(` ${w} `) || l.includes(` ${w}s `) || l.includes(` ${w}es `)) return word;
  }
  return null;
}

/**
 * Read a question. Returns { form, kind, word } where form is
 *   "ok"        a question word first and a question mark last;
 *   "no-mark"   a question word first but no question mark (answered, with a tip);
 *   "statement" no question word first (coached, not answered: the learner rebuilds it as a question);
 *   "empty".
 */
export function analyzeQuestion(text, art) {
  const raw = String(text || "").trim();
  if (!raw) return { form: "empty", kind: null, word: null };
  const l = lower(raw);
  const first = l.trim().split(" ")[0] || "";
  const startsRight = QWORDS.includes(first) || l.trim().startsWith("to what extent");
  const form = !startsRight ? "statement" : /\?\s*$/.test(raw) ? "ok" : "no-mark";
  const word = detailIn(raw, art);
  let kind = "describe";
  if (/ colou?rs? /.test(l)) kind = "colors";
  else if (word) kind = "detail";
  else if (/ (feel|feels|feeling|feelings|mood|happy|sad|emotion|emotions) /.test(l))
    kind = "feeling";
  else if (
    / (style|technique|kind of art|type of art|brush|brushes|tools|paint like|make it|made it|make this|made this|create|created) /.test(
      l,
    ) ||
    / why /.test(l) ||
    / how /.test(l)
  )
    kind = "style";
  else if (/^ (who|where|when) /.test(l)) kind = "about";
  return { form, kind, word };
}

/** A model question for a statement, so the coaching shows how the same idea becomes a question. */
export function modelQuestion(kind, word) {
  const m = {
    describe: ["What did you paint?", "¿Qué pintaste?"],
    colors: ["What colors did you use?", "¿Qué colores usaste?"],
    style: ["Why did you paint it this way?", "¿Por qué la pintaste así?"],
    feeling: ["How do you want people to feel?", "¿Cómo quieres que se sienta la gente?"],
    about: ["Who made this painting?", "¿Quién hizo esta pintura?"],
    detail: [`What does ${word} mean in your painting?`, `¿Qué significa ${word} en tu pintura?`],
  }[kind] || ["What did you paint?", "¿Qué pintaste?"];
  return { en: m[0], es: m[1] };
}

const COLORS = {
  red: "rojo",
  orange: "naranja",
  yellow: "amarillo",
  green: "verde",
  blue: "azul",
  purple: "morado",
  pink: "rosa",
  brown: "café",
  black: "negro",
  white: "blanco",
  gray: "gris",
  grey: "gris",
  gold: "dorado",
  golden: "dorado",
  tan: "beige",
  cream: "crema",
  silver: "plateado",
};
/** The colour words the painting's own description uses, in order, without repeats. */
export function colorsOf(art) {
  const words =
    String(art.alt?.en || "")
      .toLowerCase()
      .match(/[a-z]+/g) || [];
  return [...new Set(words.filter((w) => COLORS[w]))].slice(0, 5);
}
const list = (items, and) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${and} ${items.at(-1)}`;
const lcFirst = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);
/** The museum card without its line about being made for this museum (that line is not the artist talking). */
const cardLines = (text) =>
  String(text || "")
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s && !/for our museum|para nuestro museo/i.test(s));

/**
 * The artist's answer, built from the painting's own data. Returns { en, es, kind, word, mood } where mood is the
 * partner character's mood for the Rive portrait (contract rive/partner/contract.json).
 */
export function artistAnswer(band, art, q) {
  const early = band === "K" || band === "1";
  if (q.form === "empty")
    return {
      en: "Hello! I made this painting. What would you like to ask me?",
      es: "¡Hola! Yo hice esta pintura. ¿Qué me quieres preguntar?",
      kind: null,
      mood: "curious",
    };
  if (q.form === "statement") {
    const m = modelQuestion(q.kind, q.word);
    return {
      en: `I would love to answer! Turn it into a question first. Start with a question word, like this: "${m.en}"`,
      es: `¡Me encantaría responder! Primero conviértelo en pregunta. Empieza con una palabra de pregunta, así: "${m.es}"`,
      kind: null,
      model: m,
      mood: "clarifying",
    };
  }
  const style = art.movement;
  const card = { en: cardLines(art.card?.en), es: cardLines(art.card?.es) };
  let en;
  let es;
  if (q.kind === "describe") {
    en = `Here is what I painted. ${art.alt.en}`;
    es = `Esto es lo que pinté. ${art.alt.es}`;
  } else if (q.kind === "colors") {
    const c = colorsOf(art);
    en = c.length
      ? `My main colors are ${list(c, "and")}. Which color do you see first?`
      : "Look closely. Which color do you see first?";
    es = c.length
      ? `Mis colores principales son ${list(
          c.map((w) => COLORS[w]),
          "y",
        )}. ¿Qué color ves primero?`
      : "Mira de cerca. ¿Qué color ves primero?";
  } else if (q.kind === "style") {
    const n = early ? 1 : 2;
    en = `I painted it in the style of ${style.en}. ${card.en.slice(0, n).join(" ")}`;
    es = `La pinté con el estilo ${style.es}. ${card.es.slice(0, n).join(" ")}`;
  } else if (q.kind === "detail") {
    const v = art.vocab?.find((x) => x.en === q.word) || { en: q.word, es: q.word };
    const t = Object.values(TERMS).find((x) => x.en.toLowerCase() === String(q.word).toLowerCase());
    en = `Good eye! Find "${v.en}" in my painting. ${t ? `"${v.en}" means: ${lcFirst(t.def)} ` : ""}I put it there so you would look closely.`;
    es = `¡Buen ojo! Encuentra "${v.es}" en mi pintura. ${t ? `"${v.es}" significa: ${lcFirst(t.defEs)} ` : ""}Lo puse ahí para que miraras de cerca.`;
  } else if (q.kind === "feeling") {
    en = "I hope my painting makes you feel something. How does it make you feel?";
    es = "Espero que mi pintura te haga sentir algo. ¿Cómo te hace sentir?";
  } else {
    en = `I am the artist of this painting. I made it for your museum in the style of ${style.en}.`;
    es = `Soy quien pintó esta obra. La hice para tu museo con el estilo ${style.es}.`;
  }
  return { en, es, kind: q.kind, word: q.word, mood: q.form === "ok" ? "encouraging" : "thinking" };
}

/** Add a kind to what an interview has covered. Returns { kinds, fresh, done }. */
export function addKind(prev, kind) {
  const kinds = [
    ...new Set([...(Array.isArray(prev) ? prev : []), ...(kind ? [kind] : [])]),
  ].filter((k) => QUESTION_KINDS.includes(k));
  return {
    kinds,
    fresh: Boolean(kind) && !(prev || []).includes(kind),
    done: kinds.length >= INTERVIEW_GOAL,
  };
}
