// A picture for every writing prompt. Tasks that ship their own picture keep it (media.js). Every other task gets
// an original lab scene (early/scenes.js, drawn in code, with English and Spanish alt text) chosen by what the
// prompt is about. When no scene fits, a simple "idea card" is drawn: a big symbol on a calm panel.
// Pure strings, no DOM: Node tests import this.
import { sceneAlt, sceneSVG } from "../early/scenes.js";
import { purposeOf } from "../learning.js";

// First match wins, so the specific topics come before the broad ones.
const wordStart = (re) => new RegExp(`\\b(?:${re.source})`);
const SCENE_SRC = [
  [/steam|ice\b|melt|freez/, "ice-melt"],
  [/water cycle|rain|puddle|storm|weather/, "park-rain"],
  [/snow/, "snow-day"],
  [/seed|bean|sprout|plant|photosynth|grows?\b/, "seed-plant"],
  [/garden|tree|harbor/, "garden"],
  [/library|book|reading/, "library"],
  [/market|price|buy|sale|lemonade|shop|business|demand/, "market"],
  [/crosswalk|cross the street|street/, "crosswalk"],
  [/bus\b|walk to school|walking/, "bus-stop"],
  [/playground|recess|park\b/, "playground"],
  [/healthy|lunch|cafeteria|food waste/, "lunchroom"],
  [/breakfast|snack|sandwich|meal|cook|recipe/, "kitchen-help"],
  [/family|dinner/, "family-dinner"],
  [/pond|duck|frog|habitat|octopus|coral|animal|pet\b/, "pond-life"],
  [/farm/, "farm-friends"],
  [/night|moon|sky/, "night-moon"],
  [/helper|community|mail|letter|email|note\b|invite|thank/, "mail-carrier"],
  [/new (student|friend|classmate|place)|welcome|buddy/, "new-friend"],
  [/shape|rectangle/, "shapes-table"],
  [/measure|ruler|surface area|length/, "measure-pencil"],
  [/sleep|bedroom|morning routine|get ready/, "bedroom-sleep"],
  [/wash|clean/, "handwash"],
  [
    /classroom|class\b|school|student|teacher|homework|uniform|principal|quiet|study|phone/,
    "classroom",
  ],
];

// Idea cards: a symbol and a plain label for the picture's alt text.
const CARD_SRC = [
  [
    /ratio|percent|fraction|equation|inequal|graph|chart|math|solve|unit|number|expression|order of op|%/,
    ["➗", "numbers and math", "números y matemáticas"],
  ],
  [
    /lab|experiment|hypothes|cell|carbon|density|science|cer\b|evidence|ramp|rock|bees/,
    ["🔬", "science", "ciencias"],
  ],
  [
    /silk|ellis|athens|sparta|tea party|stamp|diary|history|council|maple/,
    ["🗺️", "a place and time in history", "un lugar y una época de la historia"],
  ],
  [/letter|email|note|thank|formal/, ["✉️", "a message to someone", "un mensaje para alguien"]],
];
const PURPOSE_CARD = {
  narrate: ["📖", "a story", "un cuento"],
  argue: ["💬", "an opinion", "una opinión"],
  explain: ["💡", "an explanation", "una explicación"],
  inform: ["📝", "facts and details", "datos y detalles"],
};

const SCENE_RULES = SCENE_SRC.map(([re, id]) => [wordStart(re), id]);
const CARD_RULES = CARD_SRC.map(([re, ...rest]) => [wordStart(re), ...rest]);
const haystack = (a) => `${a.title || ""} ${a.skill || ""}`.toLowerCase();
// Math and lab tasks get an idea card: a picture of a market or a classroom would say nothing about the math.
const NO_SCENE = wordStart(/ratio|percent|equation|inequal|graph|unit price|surface area|order of op|fraction|solve|lab\b|cer\b|hypothes|counterclaim|council/);

export function sceneIdFor(a) {
  if (a.scene && sceneAlt(a.scene)) return a.scene;
  const text = haystack(a);
  if (NO_SCENE.test(text)) return "";
  return SCENE_RULES.find(([re]) => re.test(text))?.[1] || "";
}

export function cardFor(a) {
  const text = haystack(a);
  const purpose = purposeOf(a);
  const hit = CARD_RULES.find(([re]) => re.test(text));
  if (hit && (purpose !== "narrate" || hit[1] === "🗺️")) return hit[1];
  return PURPOSE_CARD[purpose] || PURPOSE_CARD.inform;
}

const ideaCard = (a, lang) => {
  const [symbol, en, es] = cardFor(a);
  const alt = lang === "es" ? `Imagen de idea: ${es}` : `Idea picture: ${en}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 220" width="480" height="220" role="img" aria-label="${alt}"><rect width="480" height="220" rx="18" fill="#fbf6ec"/><circle cx="90" cy="60" r="70" fill="#bfe0ee" opacity=".55"/><circle cx="410" cy="170" r="90" fill="#f3cd6f" opacity=".45"/><rect x="150" y="40" width="180" height="140" rx="28" fill="#fff" stroke="#123a5c" stroke-width="3"/><text x="240" y="132" text-anchor="middle" font-size="84" aria-hidden="true">${symbol}</text></svg>`;
};

/** { svg, alt, id } for a task that has no picture of its own, or null when it already has one. */
export function writingPicture(a, lang = "en") {
  if (a.picture?.src) return null;
  const id = sceneIdFor(a);
  if (id) return { id, svg: sceneSVG(id, lang), alt: sceneAlt(id)[lang === "es" ? 1 : 0] };
  const [, en, es] = cardFor(a);
  return {
    id: "idea-card",
    svg: ideaCard(a, lang),
    alt: lang === "es" ? `Imagen de idea: ${es}` : `Idea picture: ${en}`,
  };
}
