// Future Language Lab — Centerpiece Language-to-Action Engine & Dual-Axis Formative Feedback
//
// Core principle: Language is the functional mechanism that changes the world, tests the model,
// shifts a character's decision, directs the scene, or persuades the council.
//
// Evaluation principle: Content Reasoning and Language Evidence are scored SEPARATELY so that:
//   - Correct scientific/logical reasoning in developing English is recognized for its content strength.
//   - Grammatically neat but conceptually wrong claims are caught and tested against the model.
//   - Feedback prioritizes 1–2 actionable improvements without revealing the full answer upfront.

import { BAND_PROFILE } from "./schema.js";

export function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9áéíóúñü\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wordsOf(text) {
  const n = normalize(text);
  return n ? n.split(" ").filter(Boolean) : [];
}

export function matchesAny(normText, patterns = []) {
  for (const pat of patterns) {
    const p = normalize(pat);
    if (!p) continue;
    if (p.includes(" ")) {
      if (normText.includes(p)) return true;
    } else {
      const re = new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i");
      if (re.test(normText)) return true;
    }
  }
  return false;
}

/**
 * Position of the earliest match of any pattern in normalized text (-1 when none match).
 * Lets world simulations read the ORDER a student put landmarks or steps in.
 */
export function firstMatchIndex(normText, patterns = []) {
  let best = -1;
  for (const pat of patterns) {
    const p = normalize(pat);
    if (!p) continue;
    let idx = -1;
    if (p.includes(" ")) idx = normText.indexOf(p);
    else {
      const m = new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i").exec(normText);
      idx = m ? m.index : -1;
    }
    if (idx >= 0 && (best < 0 || idx < best)) best = idx;
  }
  return best;
}

/**
 * Extracts live Language-to-Action triggers from a student's response.
 * Drives immediate visual transformations in SVG worlds, simulations, characters, storyboards, and councils.
 */
export function parseLanguageActions(text, mission) {
  const norm = normalize(text);
  const words = wordsOf(text);
  const triggeredActions = [];
  const missingActions = [];

  for (const concept of mission.rubric.contentConcepts) {
    const hit = matchesAny(norm, concept.keywords);
    if (hit) {
      triggeredActions.push({
        id: concept.id,
        label: concept.label,
        worldEffect: concept.worldEffect || null,
        characterReaction: concept.characterReaction || null,
      });
    } else {
      missingActions.push({
        id: concept.id,
        label: concept.label,
        hint: concept.hint,
        concernPrompt: concept.concernPrompt || null,
      });
    }
  }

  // Detect explicit misconceptions (e.g., scientifically backwards causal claims)
  const misconceptions = [];
  for (const mc of mission.rubric.misconceptions || []) {
    if (matchesAny(norm, mc.triggers)) {
      misconceptions.push({
        id: mc.id,
        label: mc.label,
        modelCounterEvidence: mc.modelCounterEvidence,
        repairPrompt: mc.repairPrompt,
      });
    }
  }

  // Detect language features (causal connectors, evidence markers, sequence words, counterarguments, TWR moves)
  const matchedFeatures = [];
  const missingFeatures = [];
  for (const feat of mission.rubric.languageFeatures) {
    if (matchesAny(norm, feat.markers)) {
      matchedFeatures.push({ id: feat.id, label: feat.label });
    } else {
      missingFeatures.push({ id: feat.id, label: feat.label, modelCue: feat.modelCue });
    }
  }

  // Detect target vocabulary used in context
  const usedVocab = (mission.vocabulary || [])
    .filter((v) => matchesAny(norm, [v.word, ...(v.aliases || [])]))
    .map((v) => v.word);

  return {
    wordCount: words.length,
    triggeredActions,
    missingActions,
    misconceptions,
    matchedFeatures,
    missingFeatures,
    usedVocab,
  };
}

/**
 * Dual-axis formative evaluation: separates Content Reasoning from Language Evidence,
 * returns calibrated, prioritized (1–2 step) feedback and the resulting live world/character state.
 */
export function evaluateResponse(text, mission, { attempt = 1, previousEval = null, modality = "written", simulation = null } = {}) {
  const profile = BAND_PROFILE[mission.gradeBand] || BAND_PROFILE["3-5"];
  const actions = parseLanguageActions(text, mission);
  // A world simulation (world-sim.js) that ran the student's words and hit a wall reports it as model
  // counter-evidence, exactly like an authored misconception.
  if (simulation?.issue && actions.wordCount > 0) actions.misconceptions.push(simulation.issue);
  const totalConcepts = mission.rubric.contentConcepts.length;
  const totalFeatures = mission.rubric.languageFeatures.length;

  // Empty or near-empty response
  if (actions.wordCount === 0) {
    return {
      status: "empty",
      contentScore: 0,
      languageScore: 0,
      worldState: "initial",
      characterMood: "curious",
      actions,
      modality,
      strengths: [],
      nextMoves: [
        {
          kind: "incomplete",
          en: "Write your first idea. Use the words or the sentence below to help you.",
          es: "Escribe tu primera idea. Usa las palabras o la oración de abajo como ayuda.",
        },
      ],
      improvedFromPrevious: false,
      readyForTransfer: false,
      simulation,
    };
  }

  // 1. Content Reasoning axis (0..1)
  let contentRatio = totalConcepts ? actions.triggeredActions.length / totalConcepts : 0;
  if (actions.misconceptions.length > 0) {
    contentRatio = Math.min(contentRatio, 0.35);
  }
  const contentScore = Math.round(contentRatio * 100);

  // 2. Language Evidence axis (0..1)
  const featureRatio = totalFeatures ? actions.matchedFeatures.length / totalFeatures : 1;
  const lengthRatio = Math.min(1, actions.wordCount / Math.max(3, profile.minWords));
  const vocabBonus = Math.min(0.2, actions.usedVocab.length * 0.1);
  const languageScore = Math.round(Math.min(1, featureRatio * 0.55 + lengthRatio * 0.35 + vocabBonus) * 100);

  // Determine live world & character reaction state
  let worldState = "partial";
  let characterMood = "thinking";
  if (actions.misconceptions.length > 0) {
    worldState = "misconception";
    characterMood = "clarifying";
  } else if (actions.triggeredActions.length === totalConcepts && actions.wordCount >= profile.minWords) {
    worldState = "resolved";
    characterMood = languageScore >= 65 ? "celebrating" : "encouraging";
  } else if (actions.triggeredActions.length > 0) {
    worldState = "partial";
    characterMood = "clarifying";
  } else {
    worldState = "initial";
    characterMood = "curious";
  }
  // Every concept named, but the simulated world has not finished (e.g. one more piece of evidence needed).
  const simPending = Boolean(simulation && simulation.outcome !== "success" && !simulation.issue);
  if (worldState === "resolved" && simPending) {
    worldState = "partial";
    characterMood = "clarifying";
  }

  // Calibrated strengths (never exaggerated praise)
  const strengths = [];
  if (actions.triggeredActions.length > 0) {
    const namesEn = actions.triggeredActions.map((a) => a.label.en).join(", ");
    const namesEs = actions.triggeredActions.map((a) => a.label.es).join(", ");
    strengths.push({
      en: `These ideas worked: ${namesEn}.`,
      es: `Estas ideas funcionaron: ${namesEs}.`,
    });
  }
  if (actions.matchedFeatures.length > 0) {
    const fEn = actions.matchedFeatures.map((f) => f.label.en).join(", ");
    const fEs = actions.matchedFeatures.map((f) => f.label.es).join(", ");
    strengths.push({
      en: `You used: ${fEn}.`,
      es: `Usaste: ${fEs}.`,
    });
  }
  if (actions.usedVocab.length > 0) {
    strengths.push({
      en: `You used these mission words: ${actions.usedVocab.join(", ")}.`,
      es: `Usaste estas palabras de la misión: ${actions.usedVocab.join(", ")}.`,
    });
  }

  // Prioritize at most 2 actionable improvements
  const nextMoves = [];
  if (actions.misconceptions.length > 0) {
    const mc = actions.misconceptions[0];
    nextMoves.push({
      kind: "content-misconception",
      en: `${mc.modelCounterEvidence.en} ${mc.repairPrompt.en}`,
      es: `${mc.modelCounterEvidence.es} ${mc.repairPrompt.es}`,
    });
  } else if (actions.missingActions.length > 0) {
    const miss = actions.missingActions[0];
    nextMoves.push({
      kind: "missing-evidence",
      en: miss.concernPrompt ? miss.concernPrompt.en : miss.hint.en,
      es: miss.concernPrompt ? miss.concernPrompt.es : miss.hint.es,
    });
  }

  if (nextMoves.length === 0 && simPending && simulation.pending) {
    nextMoves.push({ kind: "simulation", en: simulation.pending.en, es: simulation.pending.es });
  }

  if (nextMoves.length < 2 && actions.missingFeatures.length > 0) {
    const mf = actions.missingFeatures[0];
    nextMoves.push({
      kind: "language-feature",
      en: mf.modelCue.en,
      es: mf.modelCue.es,
    });
  } else if (nextMoves.length < 2 && actions.wordCount < profile.minWords) {
    nextMoves.push({
      kind: "completeness",
      en: `Add one more detail. Write at least ${profile.minWords} words.`,
      es: `Agrega un detalle más. Escribe al menos ${profile.minWords} palabras.`,
    });
  }

  // Recognize genuine improvement on revision
  const improvedFromPrevious = Boolean(
    previousEval &&
      (contentScore > previousEval.contentScore ||
        languageScore > previousEval.languageScore ||
        (previousEval.actions.misconceptions.length > 0 && actions.misconceptions.length === 0)),
  );

  if (improvedFromPrevious) {
    strengths.unshift({
      en: "Your new version is stronger. Look at what changed.",
      es: "Tu nueva versión es más fuerte. Mira lo que cambió.",
    });
  }

  const readyForTransfer =
    actions.misconceptions.length === 0 &&
    actions.triggeredActions.length >= Math.max(1, totalConcepts - (attempt >= 2 ? 0 : 0)) &&
    contentScore >= 65 &&
    !simPending &&
    (languageScore >= 55 || attempt >= 2);

  const status =
    actions.misconceptions.length > 0
      ? "needs-content-repair"
      : readyForTransfer
        ? "strong"
        : "developing";

  return {
    status,
    contentScore,
    languageScore,
    worldState,
    characterMood,
    actions,
    modality,
    strengths: strengths.slice(0, 3),
    nextMoves: nextMoves.slice(0, 2),
    improvedFromPrevious,
    readyForTransfer,
    simulation,
  };
}

/**
 * Evaluates the unfamiliar Transfer Task independently (with faded scaffolds).
 */
export function evaluateTransfer(text, mission) {
  const norm = normalize(text);
  const words = wordsOf(text);
  const profile = BAND_PROFILE[mission.gradeBand] || BAND_PROFILE["3-5"];
  const hits = (mission.transferTask.expectedKeywords || []).filter((kw) => matchesAny(norm, [kw]));
  const featHits = (mission.rubric.languageFeatures || []).filter((f) => matchesAny(norm, f.markers));

  if (words.length === 0) {
    return {
      passed: false,
      hits: [],
      feedback: {
        en: "Write an answer to the new challenge. Then finish.",
        es: "Escribe una respuesta al nuevo reto. Luego termina.",
      },
    };
  }

  const passed = hits.length >= 1 && words.length >= Math.max(3, Math.floor(profile.minWords * 0.7));
  return {
    passed,
    hits,
    usedLanguageMove: featHits.length > 0,
    feedback: passed
      ? {
          en: `You used the same skill in a new place${featHits.length ? " and joined your ideas well" : ""}. It is saved in your Passport.`,
          es: `Usaste la misma destreza en un lugar nuevo${featHits.length ? " y uniste bien tus ideas" : ""}. Está guardado en tu Pasaporte.`,
        }
      : {
          en: `Read the new challenge again. Then write about it. Try using ${mission.transferTask.expectedKeywords.slice(0, 2).join(" or ")}.`,
          es: `Lee otra vez el nuevo reto. Luego escribe sobre él. Intenta usar ${mission.transferTask.expectedKeywords.slice(0, 2).join(" o ")}.`,
        },
  };
}

/**
 * Deterministic Scientific & Mathematical Simulation Models (verified, accurate formulas).
 */
export function runSimulationModel(modelId, vars = {}) {
  switch (modelId) {
    case "plant-growth": {
      // K-5 biological model: optimal water ~55-75%, optimal sunlight ~65-85%.
      // Too little OR flooded water reduces growth; too little sun reduces photosynthesis.
      const water = Number(vars.water ?? 50);
      const sun = Number(vars.sun ?? 50);
      const waterEff = Math.max(0, 1 - Math.abs(water - 65) / 65);
      const sunEff = Math.max(0, 1 - Math.abs(sun - 75) / 75);
      const heightCm = Math.round(4 + 26 * waterEff * sunEff);
      const health = heightCm >= 22 ? "thriving" : heightCm >= 13 ? "growing" : "wilting";
      return {
        heightCm,
        health,
        leaves: Math.max(2, Math.round(heightCm / 3.5)),
        readoutEn: `Plant height: ${heightCm} cm (${health === "thriving" ? "Very healthy" : health === "growing" ? "Growing slowly" : water > 85 ? "Too much water" : "Needs more water or light"})`,
        readoutEs: `Altura de la planta: ${heightCm} cm (${health === "thriving" ? "Muy saludable" : health === "growing" ? "Creciendo lento" : water > 85 ? "Demasiada agua en las raíces" : "Necesita más agua o luz"})`,
      };
    }
    case "playground-shade": {
      // 3-5 thermal model: surface temp starts at 112°F on bare asphalt in summer sun.
      // Trees/canopy shade reduces surface temp up to -26°F; light-colored reflective paving up to -14°F.
      const shadePct = Number(vars.shade ?? 20);
      const surfaceReflect = Number(vars.reflect ?? 20);
      const tempF = Math.round(114 - shadePct * 0.28 - surfaceReflect * 0.14);
      const safe = tempF <= 88;
      return {
        tempF,
        safe,
        coolingF: 114 - tempF,
        readoutEn: `Surface temperature: ${tempF}°F (${safe ? "Safe for recess" : "Too hot. Add shade or light-colored ground"})`,
        readoutEs: `Temperatura de la superficie: ${tempF}°F (${safe ? "Segura para el recreo" : "Demasiado caliente. Agrega sombra o suelo claro"})`,
      };
    }
    case "ecosystem-balance": {
      // 6-8 trophic cascade model: wetland marsh grasses (producers), minnows (primary), herons (predators), runoff pollution.
      const wetlandPct = Number(vars.wetland ?? 40);
      const runoff = Number(vars.runoff ?? 60);
      const oxygen = Math.max(15, Math.min(98, Math.round(55 + wetlandPct * 0.55 - runoff * 0.52)));
      const fishPop = Math.max(5, Math.round((oxygen / 100) * (120 + wetlandPct * 1.4)));
      const stable = oxygen >= 65 && fishPop >= 110;
      return {
        oxygen,
        fishPop,
        stable,
        readoutEn: `Oxygen in the water: ${oxygen}% · Number of fish: ${fishPop} (${stable ? "The bay is healthy" : "Not enough oxygen for a healthy bay"})`,
        readoutEs: `Oxígeno en el agua: ${oxygen}% · Número de peces: ${fishPop} (${stable ? "La bahía está sana" : "Falta oxígeno para una bahía sana"})`,
      };
    }
    case "urban-energy": {
      // 6-8 energy & emissions trade-off model: solar share (%), battery storage (%), budget ($M, max 100).
      const solar = Number(vars.solar ?? 35);
      const storage = Number(vars.storage ?? 25);
      const costM = Math.round(solar * 0.7 + storage * 0.55);
      const reliability = Math.min(100, Math.round(52 + storage * 0.62 + Math.min(solar, 60) * 0.18 - Math.max(0, solar - 65) * 0.4));
      const emissionsDrop = Math.round(solar * 0.85);
      const balanced = costM <= 95 && reliability >= 85 && emissionsDrop >= 45;
      return {
        costM,
        reliability,
        emissionsDrop,
        balanced,
        readoutEn: `Emissions cut: -${emissionsDrop}% · Power reliability: ${reliability}% · Cost: $${costM}M (${balanced ? "This mix works" : costM > 95 ? "Costs more than $95M" : "Needs more batteries for power at night"})`,
        readoutEs: `Reducción de emisiones: -${emissionsDrop}% · Confiabilidad: ${reliability}% · Costo: $${costM}M (${balanced ? "Esta mezcla funciona" : costM > 95 ? "Cuesta más de $95M" : "Necesita más baterías para la noche"})`,
      };
    }
    default: {
      const a = Number(vars.a ?? 50);
      const b = Number(vars.b ?? 50);
      const score = Math.round((a + b) / 2);
      return {
        score,
        readoutEn: `Result: ${score}%`,
        readoutEs: `Resultado: ${score}%`,
      };
    }
  }
}
