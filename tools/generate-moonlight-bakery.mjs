// Writes access-practice-lab/content/games/moonlight-bakery.json from the game's own rules
// (access-practice-lab/src/games/moonlight-bakery-logic.js), so the time words, the recipes, the rules text and the
// transfer task can never drift from what the game judges. Spanish is an unreviewed draft.
//   node tools/generate-moonlight-bakery.mjs          write the file
//   node tools/generate-moonlight-bakery.mjs --check  fail if the file is out of date
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  BANDS,
  LAMPS,
  NIGHTS,
  ORDERS_PER_NIGHT,
  RECIPES,
  TIME,
} from "../access-practice-lab/src/games/moonlight-bakery-logic.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(root, "access-practice-lab/content/games/moonlight-bakery.json");
const ORDER = ["K", "1", "2-3", "3-5", "6-8"];

const rules = (band) => {
  const r = [
    {
      en: "Tap a step on the counter, then a time word for it.",
      es: "Toca un paso del mostrador y luego una palabra de tiempo para él.",
    },
    {
      en: "Mabel does the steps in the order your time words say.",
      es: "Mabel hace los pasos en el orden que dicen tus palabras de tiempo.",
    },
    {
      en: `A step done before something it needs dims an oven lamp. Lose all ${LAMPS} lamps and morning comes: try the night again.`,
      es: `Un paso hecho antes de lo que necesita apaga una luz del horno. Si pierdes las ${LAMPS} luces llega la mañana: repite la noche.`,
    },
  ];
  if (BANDS[band].retell === "pick")
    r.push({
      en: "At the end of the night, pick the sentence that tells what Mabel did, in the past.",
      es: "Al final de la noche, elige la oración que cuenta lo que hizo Mabel, en pasado.",
    });
  if (BANDS[band].retell === "build")
    r.push(
      {
        en: "Use Meanwhile or While to have Mabel do two steps at once for a Smooth Morning star.",
        es: "Usa Mientras tanto o Mientras para que Mabel haga dos pasos a la vez y gane una estrella de mañana tranquila.",
      },
      {
        en: "At the end of the night, write two true sentences with After, Before or While.",
        es: "Al final de la noche, escribe dos oraciones verdaderas con Después de, Antes de o Mientras.",
      },
    );
  return r;
};

const content = (band) => ({
  nights: NIGHTS,
  ordersPerNight: ORDERS_PER_NIGHT,
  lamps: LAMPS,
  words: BANDS[band].words,
  timeWords: Object.fromEntries(
    BANDS[band].words
      .filter((w) => TIME[w].t)
      .map((w) => [w, { en: TIME[w].t[0], es: TIME[w].t[1] }]),
  ),
  retell: BANDS[band].retell,
  recipes: RECIPES[band].map((r) => ({
    id: r.id,
    en: r.name[0],
    es: r.name[1],
    ...(r.par ? { parallel: r.par, while: { en: r.whileT[0], es: r.whileT[1] } } : {}),
    steps: r.steps.map((s) => ({ id: s.id, en: s.t[0], es: s.t[1], past: s.past, needs: s.needs })),
  })),
});

const transfer = (band) => {
  const early = ["K", "1", "2-3"].includes(band);
  return {
    mode: "speak",
    prompt: early
      ? {
          en: "Tell a friend how you get ready for school. Use first, next and last.",
          es: "Cuéntale a un amigo cómo te preparas para la escuela. Usa primero, después y por último.",
        }
      : {
          en: "Explain how to make a snack you like, step by step. Use first, next, then, meanwhile and finally.",
          es: "Explica paso a paso cómo preparar un bocadillo que te guste. Usa primero, después, luego, mientras tanto y finalmente.",
        },
    frame:
      band === "K"
        ? "First, I ___. Next, I ___. Last, I ___."
        : early
          ? "First, ___. Next, ___. Then, ___. Last, ___."
          : "First, ___. While ___, ___. After ___ing, ___. Finally, ___.",
    checks: early
      ? ["I used first, next and last.", "My steps were in the right order."]
      : [
          "I used at least four time words or connectors.",
          "Every step came after the steps it needs.",
        ],
    minWords: band === "K" ? 6 : early ? 10 : 20,
  };
};

const doc = {
  id: "moonlight-bakery",
  mechanic: "narrate-to-bake",
  draftSpanish: true,
  rules: Object.fromEntries(ORDER.map((b) => [b, rules(b)])),
  bands: Object.fromEntries(ORDER.map((b) => [b, content(b)])),
  transfer: Object.fromEntries(ORDER.map((b) => [b, transfer(b)])),
};

const after = `${JSON.stringify(doc, null, 2)}\n`;
const before = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
if (process.argv.includes("--check")) {
  if (before !== after) {
    console.error("Out of date: moonlight-bakery. Run node tools/generate-moonlight-bakery.mjs");
    process.exit(1);
  }
  console.log("Moonlight Bakery content is up to date.");
} else {
  fs.writeFileSync(file, after);
  console.log(`Moonlight Bakery content written for ${ORDER.join(", ")}.`);
}
