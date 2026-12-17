// Writes access-practice-lab/content/games/tidepool-twins.json from the game's own rules
// (access-practice-lab/src/games/tidepool-twins-logic.js), so the word tiles, the features, the rules text and the
// transfer task can never drift from what the game judges. Spanish is an unreviewed draft.
//   node tools/generate-tidepool-twins.mjs          write the file
//   node tools/generate-tidepool-twins.mjs --check  fail if the file is out of date
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  BANDS,
  bankTiles,
  makeItem,
  PAIRS_PER_ROUND,
  ROUNDS,
  SHELLS,
  TILES,
} from "../access-practice-lab/src/games/tidepool-twins-logic.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(root, "access-practice-lab/content/games/tidepool-twins.json");
const ORDER = ["K", "1", "2-3", "3-5", "6-8"];

const rules = (band) => {
  const r = [
    {
      en: "Look at the sea animals the gull keeps mixing up.",
      es: "Mira a los animales marinos que la gaviota confunde.",
    },
    {
      en: "Build a true sentence that tells them apart, then tell the gull.",
      es: "Arma una oración verdadera que los distinga y díselo a la gaviota.",
    },
    {
      en: `A sentence that is not true lets a wave in and you lose a shell. Lose all ${SHELLS} shells and the tide comes in, so you try the round again.`,
      es: `Una oración que no es verdad deja entrar una ola y pierdes una concha. Si pierdes las ${SHELLS} conchas, sube la marea y repites la ronda.`,
    },
    {
      en: "A true sentence about something they share costs nothing: the gull asks for a difference.",
      es: "Una oración verdadera sobre algo que comparten no cuesta nada: la gaviota pide una diferencia.",
    },
  ];
  if (["3-5", "6-8"].includes(band))
    r.push({
      en: "In the last round there are three animals: say which ONE is the most.",
      es: "En la última ronda hay tres animales: di cuál de ellos es el que MÁS.",
    });
  return r;
};

const content = (band) => {
  const cfg = BANDS[band];
  // every tile any item of this band can show, so the validator can check them against the rules
  const tiles = new Set();
  for (let r = 0; r < ROUNDS; r++)
    for (let p = 0; p < PAIRS_PER_ROUND; p++)
      for (const id of bankTiles(makeItem(band, r, p, 7), band)) tiles.add(id);
  return {
    rounds: ROUNDS,
    pairsPerRound: PAIRS_PER_ROUND,
    shells: SHELLS,
    feats: cfg.feats,
    creaturesPerRound: cfg.n,
    frames: cfg.forms,
    tiles: [...tiles].sort(),
    words: Object.fromEntries(
      [...tiles].sort().map((id) => [id, { en: TILES[id].en, es: TILES[id].es }]),
    ),
  };
};

const transfer = (band) => {
  const early = ["K", "1"].includes(band);
  return {
    mode: "write",
    prompt: early
      ? {
          en: "Pick two things in your room. Say which one is bigger.",
          es: "Elige dos cosas de tu salón. Di cuál es más grande.",
        }
      : band === "2-3"
        ? {
            en: "Pick two animals you know. Write one way they are the same and one way they are different.",
            es: "Elige dos animales que conozcas. Escribe en qué se parecen y en qué son diferentes.",
          }
        : {
            en: "Compare two animals or objects. Use a comparative, a superlative, and whereas or however.",
            es: "Compara dos animales u objetos. Usa un comparativo, un superlativo y whereas o however.",
          },
    frame:
      band === "K"
        ? "The ___ is bigger than the ___."
        : early
          ? "The ___ is ___er than the ___."
          : band === "2-3"
            ? "Both are ___, but the ___ is ___er than the ___."
            : "The ___ is ___, whereas the ___ is ___.",
    checks: early
      ? ["I named two things.", "My sentence is true."]
      : ["I used a comparing word and than.", "My sentence is true and shows a difference."],
    minWords: band === "K" ? 5 : early ? 6 : 8,
  };
};

const doc = {
  id: "tidepool-twins",
  mechanic: "compare-to-sort",
  draftSpanish: true,
  rules: Object.fromEntries(ORDER.map((b) => [b, rules(b)])),
  bands: Object.fromEntries(ORDER.map((b) => [b, content(b)])),
  transfer: Object.fromEntries(ORDER.map((b) => [b, transfer(b)])),
};

const after = `${JSON.stringify(doc, null, 2)}\n`;
const before = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
if (process.argv.includes("--check")) {
  if (before !== after) {
    console.error("Out of date: tidepool-twins. Run node tools/generate-tidepool-twins.mjs");
    process.exit(1);
  }
  console.log("Tidepool Twins content is up to date.");
} else {
  fs.writeFileSync(file, after);
  console.log(`Tidepool Twins content written for ${ORDER.join(", ")}.`);
}
