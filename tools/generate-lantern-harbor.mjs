// Writes access-practice-lab/content/games/lantern-harbor.json from the game's own rules
// (access-practice-lab/src/games/lantern-harbor-logic.js), so the word tiles, the rules text and the transfer task
// can never drift from what the game judges. Spanish is an unreviewed draft.
//   node tools/generate-lantern-harbor.mjs          write the file
//   node tools/generate-lantern-harbor.mjs --check  fail if the file is out of date
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  BANDS,
  CALLS_PER_NIGHT,
  NIGHTS,
  SPARKS,
  WORDS,
} from "../access-practice-lab/src/games/lantern-harbor-logic.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(root, "access-practice-lab/content/games/lantern-harbor.json");
const ORDER = ["K", "1", "2-3", "3-5", "6-8"];
const LIST = { size: "sizes", color: "colors", kind: "kinds", mark: "marks", place: "places" };

const rules = (band) => {
  const r = [
    {
      en: "Look at the thing the lighthouse beam is on.",
      es: "Mira la cosa sobre la que está el rayo del faro.",
    },
    {
      en: "Tap words to tell Pip which one to lift, then send your call.",
      es: "Toca palabras para decirle a Pip cuál levantar y envía tu llamada.",
    },
    {
      en: `If Pip lifts the wrong thing, a spark goes out. Lose all ${SPARKS} sparks and the fog makes you try the night again.`,
      es: `Si Pip levanta la cosa equivocada, se apaga una chispa. Si pierdes las ${SPARKS} chispas, la niebla te hace repetir la noche.`,
    },
  ];
  if (band !== "K")
    r.push({
      en: "Use just enough words for a Clear Call star.",
      es: "Usa las palabras justas para ganar una estrella de llamada clara.",
    });
  return r;
};

const content = (band) => {
  const cfg = BANDS[band];
  return {
    nights: NIGHTS,
    callsPerNight: CALLS_PER_NIGHT,
    sparks: SPARKS,
    cats: cfg.cats,
    tiles: Object.fromEntries(
      cfg.cats.map((cat) => [
        cat,
        cfg[LIST[cat]]
          .filter(Boolean)
          .map((v) => ({ id: v, en: WORDS[cat][v][0], es: WORDS[cat][v][1] })),
      ]),
    ),
    needs: cfg.needs,
  };
};

const transfer = (band) => {
  const early = ["K", "1", "2-3"].includes(band);
  return {
    mode: "speak",
    prompt: early
      ? {
          en: "Pick one thing you can see in your room. Tell a friend which one, so they find it.",
          es: "Elige una cosa que veas en tu salón. Dile a un amigo cuál es para que la encuentre.",
        }
      : {
          en: "Describe one object in the room so exactly that only one thing fits. Use size, color and place.",
          es: "Describe un objeto del salón con tanta precisión que solo una cosa encaje. Usa tamaño, color y lugar.",
        },
    frame:
      band === "K" ? "the ___ one" : early ? "the ___ ___ ___" : "the ___ ___ ___ next to the ___",
    checks: early
      ? ["I said the color or the size.", "My friend found the right one."]
      : ["I used a size, color and place word.", "Only one thing fit my words."],
    minWords: band === "K" ? 1 : 3,
  };
};

const doc = {
  id: "lantern-harbor",
  mechanic: "describe-to-deliver",
  draftSpanish: true,
  rules: Object.fromEntries(ORDER.map((b) => [b, rules(b)])),
  bands: Object.fromEntries(ORDER.map((b) => [b, content(b)])),
  transfer: Object.fromEntries(ORDER.map((b) => [b, transfer(b)])),
};

const after = `${JSON.stringify(doc, null, 2)}\n`;
const before = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
if (process.argv.includes("--check")) {
  if (before !== after) {
    console.error("Out of date: lantern-harbor. Run node tools/generate-lantern-harbor.mjs");
    process.exit(1);
  }
  console.log("Lantern Harbor content is up to date.");
} else {
  fs.writeFileSync(file, after);
  console.log(`Lantern Harbor content written for ${ORDER.join(", ")}.`);
}
