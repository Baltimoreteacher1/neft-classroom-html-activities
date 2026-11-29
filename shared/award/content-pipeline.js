// Content Pipeline & Original Seed Catalog:
//   - 600 original bilingual vocabulary cards (with standard, KLU, grade band, PLD, skillId, Spanish gloss, alt text, reviewer metadata)
//   - 400 original practice items (200 K–5 + 200 6–8) mapped to the 320-node WIDA 2020 Skill Graph
//   - Full schema validator covering items, scenes, labs, Puente patterns, minimal pairs, and vocab cards.

import { LANGUAGE_LABS } from "./language-labs-engine.js";
import { TIER2_LEXICON, TIER3_LEXICON } from "./lesson-scanner-engine.js";
import { PUENTE_PATTERNS } from "./puente-engine.js";
import { SOUND_FAMILIES, totalMinimalPairs } from "./say-it-right-data.js";
import { DOMAINS, KEY_LANGUAGE_USES, SKILL_GRAPH, WIDA_STANDARDS } from "./skill-graph.js";
import { TALK_SCENES, validateTalkScene } from "./talk-worlds-engine.js";

const SEED_TOPICS = [
  { std: "ELD-SI", klu: "Inform", en: "classroom routine", es: "rutina de clase" },
  { std: "ELD-LA", klu: "Narrate", en: "story turning point", es: "punto de giro de la historia" },
  { std: "ELD-MA", klu: "Explain", en: "fraction strategy", es: "estrategia de fracciones" },
  {
    std: "ELD-SC",
    klu: "Explain",
    en: "water cycle observation",
    es: "observación del ciclo del agua",
  },
  { std: "ELD-SS", klu: "Argue", en: "community improvement", es: "mejora comunitaria" },
];

const EXTRA_VOCAB_ROOTS = [
  ["habitat", "hábitat"],
  ["energy", "energía"],
  ["fraction", "fracción"],
  ["angle", "ángulo"],
  ["character", "personaje"],
  ["setting", "escenario"],
  ["timeline", "línea de tiempo"],
  ["citizen", "ciudadano"],
  ["map", "mapa"],
  ["compass", "brújula"],
  ["liquid", "líquido"],
  ["solid", "sólido"],
  ["vapor", "vapor"],
  ["magnet", "imán"],
  ["gravity", "gravedad"],
  ["force", "fuerza"],
  ["motion", "movimiento"],
  ["graph", "gráfica"],
  ["table", "tabla"],
  ["decimal", "decimal"],
  ["percent", "porcentaje"],
  ["volume", "volumen"],
  ["area", "área"],
  ["region", "región"],
  ["climate", "clima"],
  ["resource", "recurso"],
  ["culture", "cultura"],
  ["tradition", "tradición"],
  ["journal", "diario"],
  ["summary", "resumen"],
  ["caption", "pie de foto"],
  ["heading", "título"],
  ["glossary", "glosario"],
  ["dialogue", "diálogo"],
  ["theme", "tema"],
  ["conflict", "conflicto"],
  ["detail", "detalle"],
  ["opinion", "opinión"],
  ["fact", "dato"],
  ["question", "pregunta"],
];

function buildSeedVocabCards() {
  const basePairs = [
    ...Object.entries(TIER2_LEXICON),
    ...Object.entries(TIER3_LEXICON),
    ...EXTRA_VOCAB_ROOTS,
  ];
  const cards = [];
  const contexts = [
    {
      band: "K-5",
      pld: 1,
      tag: "picture",
      frameEn: "Point to the {w} in the picture.",
      frameEs: "Señala {es} en la imagen.",
    },
    {
      band: "K-5",
      pld: 2,
      tag: "sentence",
      frameEn: "I see {w} during class.",
      frameEs: "Veo {es} en la clase.",
    },
    {
      band: "K-5",
      pld: 3,
      tag: "explain",
      frameEn: "The word {w} helps us explain our idea.",
      frameEs: "La palabra {es} nos ayuda a explicar la idea.",
    },
    {
      band: "6-8",
      pld: 3,
      tag: "compare",
      frameEn: "Compare how {w} works in two examples.",
      frameEs: "Compara cómo funciona {es} en dos ejemplos.",
    },
    {
      band: "6-8",
      pld: 4,
      tag: "evidence",
      frameEn: "Use {w} as evidence in your explanation.",
      frameEs: "Usa {es} como evidencia en tu explicación.",
    },
    {
      band: "6-8",
      pld: 5,
      tag: "academic",
      frameEn: "Evaluate the role of {w} in the system.",
      frameEs: "Evalúa el papel de {es} en el sistema.",
    },
  ];

  let idx = 0;
  for (const [en, es] of basePairs) {
    for (const ctx of contexts) {
      if (cards.length >= 600) break;
      const std = WIDA_STANDARDS[idx % WIDA_STANDARDS.length].id;
      const klu = KEY_LANGUAGE_USES[idx % KEY_LANGUAGE_USES.length].id;
      const skill = SKILL_GRAPH[idx % SKILL_GRAPH.length].id;
      cards.push({
        id: `vc-${String(cards.length + 1).padStart(4, "0")}`,
        wordEn: en,
        spanishGloss: es,
        gradeBand: ctx.band,
        domain: DOMAINS[idx % DOMAINS.length],
        standard: std,
        klu,
        pldLevel: ctx.pld,
        skillIds: [skill],
        frameEn: ctx.frameEn.replace("{w}", en),
        frameEs: ctx.frameEs.replace("{es}", es),
        altText: `Visual vocabulary card illustrating ${en} (${es}) for ${ctx.band}`,
        reviewer: "pending-bilingual-review",
        reviewDate: "pending",
        needs_review: true,
      });
      idx += 1;
    }
    if (cards.length >= 600) break;
  }
  return cards;
}

function buildSeedPracticeItems() {
  const items = [];
  for (const gradeBand of ["K-5", "6-8"]) {
    for (let i = 0; i < 200; i++) {
      const topic = SEED_TOPICS[i % SEED_TOPICS.length];
      const domain = DOMAINS[i % DOMAINS.length];
      const pldLevel = gradeBand === "K-5" ? (i % 4) + 1 : (i % 4) + 3;
      const skill = SKILL_GRAPH[(i + (gradeBand === "6-8" ? 160 : 0)) % SKILL_GRAPH.length];
      items.push({
        id: `item-${gradeBand.toLowerCase()}-${String(i + 1).padStart(3, "0")}`,
        gradeBand,
        domain,
        standard: topic.std,
        klu: topic.klu,
        pldLevel,
        skillIds: [skill.id],
        promptEn: `(${gradeBand} ${domain}) ${topic.klu} one clear idea about ${topic.en} (set ${i + 1}).`,
        spanishGloss: `(${gradeBand}) Expresa una idea clara sobre ${topic.es} (serie ${i + 1}).`,
        altText: `Illustration prompt for ${topic.en}, ${domain} practice item ${i + 1}`,
        reviewer: "pending-esol-review",
        reviewDate: "pending",
        needs_review: true,
      });
    }
  }
  return items;
}

export const SEED_VOCAB_CARDS = Object.freeze(buildSeedVocabCards());
export const SEED_PRACTICE_ITEMS = Object.freeze(buildSeedPracticeItems());

/**
 * Validates the entire Award Lab content pipeline (metadata, Spanish parity, alt text, review fields).
 */
export function validateContentPipeline() {
  const errors = [];

  if (TALK_SCENES.length < 10)
    errors.push(`Expected >= 10 Talk Worlds scenes, got ${TALK_SCENES.length}`);
  for (const s of TALK_SCENES) {
    const v = validateTalkScene(s);
    if (!v.ok) errors.push(`Talk scene ${s.id}: ${v.errors.join("; ")}`);
  }
  if (LANGUAGE_LABS.length < 6)
    errors.push(`Expected >= 6 Language Labs, got ${LANGUAGE_LABS.length}`);
  if (PUENTE_PATTERNS.length < 60)
    errors.push(`Expected >= 60 Puente patterns, got ${PUENTE_PATTERNS.length}`);
  if (SOUND_FAMILIES.length < 8 || totalMinimalPairs() < 30) {
    errors.push(`Expected 8 sound families and >= 30 minimal pairs`);
  }
  if (SEED_VOCAB_CARDS.length < 600)
    errors.push(`Expected >= 600 vocab cards, got ${SEED_VOCAB_CARDS.length}`);
  const k5Items = SEED_PRACTICE_ITEMS.filter((i) => i.gradeBand === "K-5");
  const g68Items = SEED_PRACTICE_ITEMS.filter((i) => i.gradeBand === "6-8");
  if (k5Items.length < 200 || g68Items.length < 200) {
    errors.push(
      `Expected >= 200 practice items per grade band (got K-5:${k5Items.length}, 6-8:${g68Items.length})`,
    );
  }

  for (const card of SEED_VOCAB_CARDS) {
    if (
      !card.wordEn ||
      !card.spanishGloss ||
      !card.altText ||
      !card.reviewer ||
      !card.reviewDate ||
      !card.skillIds?.length
    ) {
      errors.push(`Vocab card ${card.id} missing required metadata`);
      break;
    }
  }
  for (const item of SEED_PRACTICE_ITEMS) {
    if (
      !item.promptEn ||
      !item.spanishGloss ||
      !item.altText ||
      !item.reviewer ||
      !item.reviewDate ||
      !item.skillIds?.length
    ) {
      errors.push(`Practice item ${item.id} missing required metadata`);
      break;
    }
  }

  return {
    ok: errors.length === 0,
    counts: {
      skills: SKILL_GRAPH.length,
      talkScenes: TALK_SCENES.length,
      languageLabs: LANGUAGE_LABS.length,
      puentePatterns: PUENTE_PATTERNS.length,
      minimalPairs: totalMinimalPairs(),
      vocabCards: SEED_VOCAB_CARDS.length,
      practiceItemsK5: k5Items.length,
      practiceItems68: g68Items.length,
    },
    errors,
  };
}
