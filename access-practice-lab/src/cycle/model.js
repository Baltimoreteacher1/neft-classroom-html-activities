// The Language Page Learning Cycle: shared vocabulary of the instructional model. Pure data, no DOM.
// Design record: docs/language-page/learning-cycle/README.md. Lesson records live in content/cycle/<id>.json and
// are validated by tools/cycle/validate.mjs against content/cycle/lesson.schema.json.
import { STEPS } from "../scaffold/fading.js";

export const SCHEMA_ID = "lp.cycle.lesson/1";

export const STAGES = Object.freeze([
  "access",
  "investigate",
  "express",
  "refine",
  "transfer",
  "independent",
]);

export const STAGE_COPY = Object.freeze({
  access: {
    en: "Access",
    es: "Entrar",
    why: {
      en: "Connect to what you know. Open the words and pictures you need.",
      es: "Conecta con lo que sabes. Abre las palabras y dibujos que necesitas.",
    },
  },
  investigate: {
    en: "Investigate",
    es: "Investigar",
    why: {
      en: "Try the model. Predict, test and check what you notice.",
      es: "Prueba el modelo. Predice, comprueba y revisa lo que notas.",
    },
  },
  express: {
    en: "Express",
    es: "Expresar",
    why: {
      en: "Say it, then write it, in your own words.",
      es: "Dilo y luego escríbelo con tus propias palabras.",
    },
  },
  refine: {
    en: "Refine",
    es: "Mejorar",
    why: {
      en: "Use one piece of feedback to make your answer stronger.",
      es: "Usa un comentario para mejorar tu respuesta.",
    },
  },
  transfer: {
    en: "Transfer",
    es: "Aplicar",
    why: {
      en: "Use the same idea on a new problem.",
      es: "Usa la misma idea en un problema nuevo.",
    },
  },
  independent: {
    en: "On my own",
    es: "Por mi cuenta",
    why: {
      en: "Show it with the language supports put away. Access supports stay on.",
      es: "Demuéstralo sin apoyos de lenguaje. Los apoyos de acceso siguen.",
    },
  },
});

/** Shorter route for a short activity: the cycle is flexible, never a forced sequence. */
export const SHORT_PATH = Object.freeze(["investigate", "express", "refine", "independent"]);

export const KLUS = Object.freeze(["Narrate", "Inform", "Explain", "Argue"]);

export const DISCIPLINES = Object.freeze({
  math: { eld: "ELD-MA", en: "Mathematics", es: "Matemáticas" },
  science: { eld: "ELD-SC", en: "Science", es: "Ciencias" },
  ela: { eld: "ELD-LA", en: "English Language Arts", es: "Artes del lenguaje" },
  "social-studies": { eld: "ELD-SS", en: "Social Studies", es: "Estudios sociales" },
});

/** Key Language Uses that carry Language Expectations in grades 6-8, by ELD standard (WIDA 2020 Framework). */
export const KLU_BY_STANDARD_68 = Object.freeze({
  "ELD-SI": KLUS,
  "ELD-LA": ["Narrate", "Inform", "Argue"],
  "ELD-MA": ["Explain", "Argue"],
  "ELD-SC": ["Explain", "Argue"],
  "ELD-SS": ["Explain", "Argue"],
});

/** Language support levels. They change how much language help is on screen, never the content demand. */
export const LEVELS = Object.freeze(["substantial", "light", "independent"]);
export const LEVEL_STEP = Object.freeze({
  substantial: STEPS[0],
  light: STEPS[2],
  independent: STEPS[3],
});
export const LEVEL_COPY = Object.freeze({
  substantial: {
    en: "More help",
    es: "Más ayuda",
    detail: {
      en: "Sentence frame, word bank and an example",
      es: "Marco de oración, banco de palabras y un ejemplo",
    },
  },
  light: {
    en: "A little help",
    es: "Un poco de ayuda",
    detail: {
      en: "A starter and a few key words",
      es: "Un inicio de oración y algunas palabras clave",
    },
  },
  independent: {
    en: "On my own",
    es: "Por mi cuenta",
    detail: { en: "No frames or word bank", es: "Sin marcos ni banco de palabras" },
  },
});

/** Access supports are accommodations. The fading engine never reads or changes them. */
export const ACCESS_SUPPORTS = Object.freeze([
  "read-aloud",
  "spanish",
  "large-text",
  "reduced-motion",
  "visual-model",
]);

export const FEEDBACK_DIMENSIONS = Object.freeze([
  { id: "content", group: "content", en: "The idea is accurate", es: "La idea es correcta" },
  { id: "reasoning", group: "content", en: "Reasoning", es: "Razonamiento" },
  { id: "function", group: "language", en: "Language job", es: "Función del lenguaje" },
  { id: "organization", group: "language", en: "Organization", es: "Organización" },
  { id: "vocabulary", group: "language", en: "Precise words", es: "Palabras precisas" },
  {
    id: "sentences",
    group: "language",
    en: "Sentences that connect ideas",
    es: "Oraciones que conectan ideas",
  },
  {
    id: "grammar",
    group: "language",
    en: "English patterns to check",
    es: "Patrones del inglés para revisar",
  },
  { id: "communication", group: "language", en: "A reader can follow it", es: "Se entiende" },
]);

/** The eight evidence dimensions. They are reported side by side and never combined into one score. */
export const EVIDENCE_DIMENSIONS = Object.freeze([
  { id: "content", en: "Content understanding", es: "Comprensión del contenido" },
  { id: "reasoning", en: "Disciplinary reasoning", es: "Razonamiento de la materia" },
  { id: "production", en: "Academic language production in English", es: "Producción de lenguaje académico en inglés" },
  { id: "comprehension", en: "Language comprehension", es: "Comprensión del lenguaje" },
  { id: "scaffolds", en: "Reliance on language supports", es: "Dependencia de apoyos" },
  { id: "response", en: "Use of feedback", es: "Uso de los comentarios" },
  { id: "independent", en: "Independent performance", es: "Desempeño independiente" },
  { id: "transfer", en: "Transfer to a new task", es: "Aplicación a una tarea nueva" },
]);

export const LESSON_IDS = Object.freeze([
  "m6-equivalent-expressions",
  "sc6-particle-motion",
  "la6-character-resilience",
  "ss6-hammurabi-fairness",
]);

export const produceTasks = (lesson) =>
  ["express", "transfer", "independent"]
    .map((stage) => ({ stage, task: lesson.stages[stage]?.task }))
    .filter((x) => x.task);

export const checkItems = (lesson) =>
  STAGES.flatMap((stage) => (lesson.stages[stage]?.checks || []).map((item) => ({ stage, item })));

/** Which task context a stage produces evidence for. */
export const contextOfStage = (stage) =>
  stage === "transfer" ? "transfer" : stage === "independent" ? "independent" : "familiar";

/** Lesson names for places that link to a lesson without loading it (the content gate keeps them in step). */
export const LESSON_NAMES = Object.freeze({
  "m6-equivalent-expressions": {
    "en": "Same value, different look: equivalent expressions",
    "es": "El mismo valor, otra forma: expresiones equivalentes"
  },
  "sc6-particle-motion": {
    "en": "Why do smells travel faster when it is warm?",
    "es": "¿Por qué los olores viajan más rápido cuando hace calor?"
  },
  "la6-character-resilience": {
    "en": "How does a character change? Reading for resilience",
    "es": "¿Cómo cambia un personaje? Leer sobre la resiliencia"
  },
  "ss6-hammurabi-fairness": {
    "en": "Were Hammurabi's laws equal for everyone?",
    "es": "¿Eran las leyes de Hammurabi iguales para todos?"
  }
});

/** Skill pages elsewhere in the lab that have a developed Learning Cycle lesson. */
export const SKILL_LESSONS = Object.freeze({ "g6.expressions": "m6-equivalent-expressions" });
