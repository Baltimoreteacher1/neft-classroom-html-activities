// Future Language Lab — Typed Mission Schema, System Registry & Automatic Validator
// Every mission is validated before it can appear in the product. Incomplete or invalid missions are rejected.

export const SYSTEMS = Object.freeze([
  {
    id: "worlds",
    icon: "worlds",
    tone: "teal",
    en: "Living Language Worlds",
    es: "Mundos Vivos del Lenguaje",
    taglineEn: "Describe, investigate, and watch the world respond to your words.",
    taglineEs: "Describe, investiga y observa cómo el mundo responde a tus palabras.",
    mechanismEn: "Language-to-World Action",
    mechanismEs: "Lenguaje que transforma el mundo",
  },
  {
    id: "simulations",
    icon: "science",
    tone: "navy",
    en: "Language-Powered Simulations",
    es: "Simulaciones con Lenguaje",
    taglineEn: "Test variables, explain cause and effect, and see your claim tested live.",
    taglineEs: "Prueba variables, explica causas y efectos y comprueba tu idea en vivo.",
    mechanismEn: "Hypothesis-to-Model Action",
    mechanismEs: "Hipótesis conectada al modelo",
  },
  {
    id: "encounters",
    icon: "speaking",
    tone: "amber",
    en: "Intelligent Character Encounters",
    es: "Encuentros con Personajes",
    taglineEn: "Negotiate meaning, repair misunderstandings, and change a character's plan.",
    taglineEs: "Negocia significados, aclara malentendidos y cambia el plan de un personaje.",
    mechanismEn: "Meaning-to-Decision Dialogue",
    mechanismEs: "Diálogo que cambia decisiones",
  },
  {
    id: "voice",
    icon: "listening",
    tone: "coral",
    en: "Voice-to-Meaning Laboratory",
    es: "Laboratorio de Voz a Significado",
    taglineEn: "Listen to models, record privately, see which ideas landed, and revise.",
    taglineEs: "Escucha modelos, graba en privado, ve qué ideas se entendieron y mejora.",
    mechanismEn: "Spoken Meaning Feedback",
    mechanismEs: "Retroalimentación de significado oral",
  },
  {
    id: "director",
    icon: "writing",
    tone: "teal",
    en: "Language Director Studio",
    es: "Estudio de Dirección de Historias",
    taglineEn: "Direct scenes, expand sentences, and watch your storyboard come alive.",
    taglineEs: "Dirige escenas, amplía oraciones y mira cómo cobra vida tu guion gráfico.",
    mechanismEn: "Language-to-Stage Directing",
    mechanismEs: "Lenguaje que dirige la escena",
  },
  {
    id: "council",
    icon: "families",
    tone: "navy",
    en: "Future Problem-Solving Council",
    es: "Consejo de Soluciones del Futuro",
    taglineEn: "Weigh competing evidence, persuade stakeholders, and revise when new facts arrive.",
    taglineEs: "Evalúa evidencias, convence a la comunidad y ajusta tu plan ante nuevos datos.",
    mechanismEn: "Argument-to-Consensus Engine",
    mechanismEs: "Argumento que transforma el consenso",
  },
]);

export const SYSTEM_IDS = SYSTEMS.map((s) => s.id);
export const GRADE_BANDS = Object.freeze(["K", "1", "2-3", "3-5", "6-8"]);
export const KEY_LANGUAGE_USES = Object.freeze(["Narrate", "Inform", "Explain", "Argue"]);

export const BAND_PROFILE = Object.freeze({
  K: {
    id: "K",
    labelEn: "Kindergarten",
    labelEs: "Kínder",
    widaCluster: "Kindergarten",
    audioFirst: true,
    minWords: 3,
    targetWords: 6,
    guidedByAdult: true,
    descriptionEn: "Picture-rich, listen-first worlds designed to explore together with a grown-up.",
    descriptionEs: "Mundos visuales y con audio diseñados para explorar junto con un adulto.",
  },
  1: {
    id: "1",
    labelEn: "Grade 1",
    labelEs: "1.º grado",
    widaCluster: "Grade 1",
    audioFirst: true,
    minWords: 5,
    targetWords: 10,
    guidedByAdult: false,
    descriptionEn: "Audio-supported discovery, concrete visual choices, and short spoken or typed sentences.",
    descriptionEs: "Descubrimiento con audio, opciones visuales concretas y oraciones cortas.",
  },
  "2-3": {
    id: "2-3",
    labelEn: "Grades 2–3",
    labelEs: "Grados 2–3",
    widaCluster: "Grades 2–3",
    audioFirst: true,
    minWords: 8,
    targetWords: 15,
    guidedByAdult: false,
    descriptionEn: "Hands-on investigations, cause-and-effect talk, and guided story & community building.",
    descriptionEs: "Investigaciones prácticas, causa y efecto, y creación guiada de historias y comunidad.",
  },
  "3-5": {
    id: "3-5",
    labelEn: "Grades 3–5",
    labelEs: "Grados 3–5",
    widaCluster: "Grade 3 / Grades 4–5",
    audioFirst: false,
    minWords: 12,
    targetWords: 22,
    guidedByAdult: false,
    descriptionEn: "Illustrated worlds, concrete experiments, evidence-backed explanations, and visual storytelling.",
    descriptionEs: "Mundos ilustrados, experimentos concretos, explicaciones con evidencia y narrativa visual.",
  },
  "6-8": {
    id: "6-8",
    labelEn: "Grades 6–8",
    labelEs: "Grados 6–8",
    widaCluster: "Grades 6–8",
    audioFirst: false,
    minWords: 18,
    targetWords: 34,
    guidedByAdult: false,
    descriptionEn: "Complex systems, data trade-offs, counterarguments, perspective-taking, and academic revision.",
    descriptionEs: "Sistemas complejos, análisis de datos, contraargumentos, perspectiva y revisión académica.",
  },
});

const REQUIRED_BILINGUAL = (obj) =>
  Boolean(obj && typeof obj.en === "string" && obj.en.trim() && typeof obj.es === "string" && obj.es.trim());

/**
 * Validates a single mission definition against the Future Language Lab schema.
 * Returns { valid: boolean, errors: string[] }.
 */
export function validateMission(mission) {
  const errors = [];
  if (!mission || typeof mission !== "object") return { valid: false, errors: ["Mission must be an object"] };
  if (typeof mission.id !== "string" || !/^[a-z0-9-]+$/.test(mission.id)) errors.push("Invalid mission.id");
  if (typeof mission.version !== "string" || !mission.version.trim()) errors.push("Missing mission.version");
  if (!SYSTEM_IDS.includes(mission.system)) errors.push(`Unknown system: ${mission.system}`);
  if (!GRADE_BANDS.includes(mission.gradeBand)) errors.push(`Unknown gradeBand: ${mission.gradeBand}`);
  if (!KEY_LANGUAGE_USES.includes(mission.keyLanguageUse)) errors.push(`Unknown keyLanguageUse: ${mission.keyLanguageUse}`);
  if (typeof mission.widaStandard !== "string" || !mission.widaStandard.trim()) errors.push("Missing widaStandard");
  if (typeof mission.widaCluster !== "string" || !mission.widaCluster.trim()) errors.push("Missing widaCluster");
  if (!REQUIRED_BILINGUAL(mission.title)) errors.push("Missing bilingual title");
  if (!REQUIRED_BILINGUAL(mission.intro)) errors.push("Missing bilingual intro");
  if (!REQUIRED_BILINGUAL(mission.purpose)) errors.push("Missing bilingual purpose");
  if (!REQUIRED_BILINGUAL(mission.contentObjective)) errors.push("Missing bilingual contentObjective");
  if (!REQUIRED_BILINGUAL(mission.languageObjective)) errors.push("Missing bilingual languageObjective");
  if (typeof mission.languageExpectation !== "string" || !mission.languageExpectation.trim())
    errors.push("Missing languageExpectation");

  if (!Array.isArray(mission.vocabulary) || mission.vocabulary.length < 3) {
    errors.push("vocabulary must have at least 3 items");
  } else {
    mission.vocabulary.forEach((v, i) => {
      if (!v.word || !REQUIRED_BILINGUAL(v.def) || !REQUIRED_BILINGUAL(v.example)) {
        errors.push(`vocabulary[${i}] missing word, bilingual def, or bilingual example`);
      }
    });
  }

  if (!mission.scaffolds || !REQUIRED_BILINGUAL(mission.scaffolds.tier1) || !REQUIRED_BILINGUAL(mission.scaffolds.tier2) || !REQUIRED_BILINGUAL(mission.scaffolds.tier3)) {
    errors.push("scaffolds must define bilingual tier1, tier2, and tier3");
  }

  if (!mission.rubric || !Array.isArray(mission.rubric.contentConcepts) || mission.rubric.contentConcepts.length < 2) {
    errors.push("rubric.contentConcepts must have at least 2 semantic concepts");
  }
  if (!mission.rubric || !Array.isArray(mission.rubric.languageFeatures) || mission.rubric.languageFeatures.length < 1) {
    errors.push("rubric.languageFeatures must have at least 1 language feature");
  }

  if (!mission.transferTask || !REQUIRED_BILINGUAL(mission.transferTask.prompt) || !Array.isArray(mission.transferTask.expectedKeywords) || mission.transferTask.expectedKeywords.length < 2) {
    errors.push("transferTask must have bilingual prompt and at least 2 expectedKeywords");
  }

  if (!mission.provenance || typeof mission.provenance.author !== "string") {
    errors.push("Missing provenance");
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validates an entire catalog of missions, enforcing unique IDs and schema conformance.
 */
export function validateCatalog(missions) {
  const seen = new Set();
  const valid = [];
  const invalid = [];
  for (const m of missions || []) {
    const res = validateMission(m);
    if (seen.has(m?.id)) {
      res.valid = false;
      res.errors.push(`Duplicate mission id: ${m.id}`);
    }
    if (m?.id) seen.add(m.id);
    if (res.valid) valid.push(m);
    else invalid.push({ id: m?.id || "(missing)", errors: res.errors });
  }
  return { valid, invalid, ok: invalid.length === 0 };
}
