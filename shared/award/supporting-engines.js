// Supporting Features 9–13:
//   9. Story Bridge (family heritage language + English retell + Teach Your Family challenge)
//  10. Test Day Rehearsal + Calm Toolkit (6 illustrated steps + breathing + confidence check-in + stuck card)
//  11. Sentence Lab (color-coded syntax builder + Expander + Casual↔Academic Register Slider)
//  12. Word Hunt (on-device vision confirmation flow + QR fallback, zero image upload)
//  13. Growth Story: "Then & Now" (expiring tokenized bilingual comparison + printable summary)

import { computeIndependenceIndex } from "./scaffold-dial.js";

// ── 9. Story Bridge ──────────────────────────────────────────────────────────
export const FAMILY_TEACH_CHALLENGES = Object.freeze([
  {
    id: "ft-1",
    wordEn: "observe",
    wordEs: "observar",
    familyPromptEs: "Pregunte a su hijo: ¿Qué puedes observar en nuestra cocina hoy?",
    frameEn: "Today I observed ___.",
  },
  {
    id: "ft-2",
    wordEn: "compare",
    wordEs: "comparar",
    familyPromptEs: "Comparen dos frutas o dos objetos en casa y digan en qué se parecen.",
    frameEn: "Both ___ and ___ are ___.",
  },
  {
    id: "ft-3",
    wordEn: "evidence",
    wordEs: "evidencia",
    familyPromptEs: "Pida a su hijo una pista o evidencia cuando cuente una historia.",
    frameEn: "My evidence is ___.",
  },
  {
    id: "ft-4",
    wordEn: "predict",
    wordEs: "predecir",
    familyPromptEs: "Antes de ver el clima o un cuento, predigan juntos qué pasará.",
    frameEn: "I predict that ___ because ___.",
  },
]);

// ── 10. Test Day Rehearsal + Calm Toolkit ────────────────────────────────────
export const REHEARSAL_STEPS = Object.freeze([
  {
    step: 1,
    titleEn: "Walking into the Quiet Room",
    titleEs: "Entrar al salón tranquilo",
    textEn: "You will sit at a computer or Chromebook in a calm room with your teacher nearby.",
    textEs: "Te sentarás en una computadora en un salón tranquilo con tu maestro cerca.",
  },
  {
    step: 2,
    titleEn: "Putting on the Headset",
    titleEs: "Ponerse los audífonos",
    textEn:
      "Check that the microphone sits near your cheek — not touching your lips — so your voice sounds clear.",
    textEs:
      "Asegúrate de que el micrófono quede cerca de tu mejilla para que tu voz se escuche clara.",
  },
  {
    step: 3,
    titleEn: "Listening Carefully",
    titleEs: "Escuchar con atención",
    textEn: "Listen to the whole prompt before clicking. Use the pictures on screen as clues.",
    textEs: "Escucha toda la instrucción antes de hacer clic. Usa las imágenes como pistas.",
  },
  {
    step: 4,
    titleEn: "Speaking Into the Mic",
    titleEs: "Hablar por el micrófono",
    textEn:
      "Speak in a steady classroom voice. Pause and think — taking a breath before speaking is totally okay!",
    textEs: "Habla con voz clara de salón. Tomarte un respiro antes de hablar está muy bien.",
  },
  {
    step: 5,
    titleEn: "What If I Don't Know a Word?",
    titleEs: "¿Y si no sé una palabra?",
    textEn:
      "Describe it with words you DO know! ('The round thing that spins' works great.) Keep going.",
    textEs: "¡Descríbela con palabras que SÍ sabes! Y sigue adelante.",
  },
  {
    step: 6,
    titleEn: "Finishing Proud",
    titleEs: "Terminar con orgullo",
    textEn:
      "Every attempt shows what you know right now. Take a calm breath and celebrate your effort!",
    textEs: "Cada intento muestra lo que sabes hoy. Respira hondo y celebra tu esfuerzo.",
  },
]);

export const CONFIDENCE_MOODS = Object.freeze([
  { id: "calm", en: "Calm", es: "Tranquilo/a" },
  { id: "curious", en: "Curious", es: "Curioso/a" },
  { id: "nervous", en: "A little nervous", es: "Un poco nervioso/a" },
  { id: "ready", en: "Ready to try", es: "Listo/a para intentar" },
]);

export const STUCK_CARD = Object.freeze([
  {
    en: "Take 3 slow breaths (in 4, hold 4, out 4).",
    es: "Respira despacio 3 veces (inhala 4, sostén 4, exhala 4).",
  },
  {
    en: "Look for a Spanish cognate hiding inside the English word.",
    es: "Busca un cognado en español dentro de la palabra en inglés.",
  },
  {
    en: "Say what you know in a shorter sentence first, then add 'because'.",
    es: "Di primero una oración corta y luego agrega 'because'.",
  },
  {
    en: "Use a repair phrase: 'Let me explain it another way…'",
    es: "Usa una frase puente: 'Let me explain it another way…'",
  },
]);

// ── 11. Sentence Lab ─────────────────────────────────────────────────────────
export const SYNTAX_SLOTS = Object.freeze({
  who: ["The scientist", "My partner", "The caterpillar", "Our class"],
  does: ["observed", "measured", "compared", "explained"],
  what: ["the warm water", "two fractions", "the leaf shadow", "the main character"],
  where: [
    "in the science lab",
    "at the library desk",
    "in the school garden",
    "on the number line",
  ],
  when: ["during morning lab", "after the rain stopped", "before lunch", "yesterday afternoon"],
  why: [
    "because the temperature rose",
    "so everyone could see the pattern",
    "to test the hypothesis",
    "because evidence matters",
  ],
});

export const REGISTER_PAIRS = Object.freeze([
  {
    id: "reg-1",
    casual: "It went down.",
    academic: "The temperature decreased.",
    esCasual: "Bajó.",
    esAcademic: "La temperatura disminuyó.",
  },
  {
    id: "reg-2",
    casual: "The plant got bigger.",
    academic: "The plant exhibited steady growth.",
    esCasual: "La planta creció más.",
    esAcademic: "La planta mostró un crecimiento constante.",
  },
  {
    id: "reg-3",
    casual: "A lot of people moved.",
    academic: "A large population migrated.",
    esCasual: "Mucha gente se mudó.",
    esAcademic: "Una gran población migró.",
  },
  {
    id: "reg-4",
    casual: "The two things are the same.",
    academic: "Both quantities are equivalent.",
    esCasual: "Las dos cosas son iguales.",
    esAcademic: "Ambas cantidades son equivalentes.",
  },
  {
    id: "reg-5",
    casual: "I think this one is better.",
    academic: "The evidence supports this solution.",
    esCasual: "Creo que este es mejor.",
    esAcademic: "La evidencia respalda esta solución.",
  },
  {
    id: "reg-6",
    casual: "First we mixed it up.",
    academic: "Initially, we combined the materials.",
    esCasual: "Primero lo mezclamos.",
    esAcademic: "Inicialmente, combinamos los materiales.",
  },
  {
    id: "reg-7",
    casual: "It stopped because of rubbing.",
    academic: "Motion slowed due to friction.",
    esCasual: "Se detuvo por el roce.",
    esAcademic: "El movimiento disminuyó debido a la fricción.",
  },
  {
    id: "reg-8",
    casual: "The story shows he changed.",
    academic: "The narrative illustrates the character's transformation.",
    esCasual: "La historia muestra que cambió.",
    esAcademic: "La narración ilustra la transformación del personaje.",
  },
]);

export function buildExpandedSentence(parts, layers = 6) {
  const order = ["who", "does", "what", "where", "when", "why"].slice(
    0,
    Math.max(3, Math.min(6, layers)),
  );
  const pieces = order.map((k) => parts[k]).filter(Boolean);
  if (!pieces.length) return "";
  const joined = pieces.join(" ");
  return `${joined.charAt(0).toUpperCase()}${joined.slice(1)}.`;
}

// ── 12. Word Hunt (on-device vision dictionary, zero uploads) ────────────────
export const WORD_HUNT_OBJECTS = Object.freeze([
  {
    id: "pencil",
    en: "pencil",
    es: "lápiz",
    frameEn: "I use my pencil to write notes in science.",
  },
  { id: "book", en: "book", es: "libro", frameEn: "This book explains how ecosystems work." },
  {
    id: "ruler",
    en: "ruler",
    es: "regla",
    frameEn: "Measure the length with a ruler in centimeters.",
  },
  { id: "backpack", en: "backpack", es: "mochila", frameEn: "My folder is inside my backpack." },
  {
    id: "bottle",
    en: "water bottle",
    es: "botella de agua",
    frameEn: "Please keep your water bottle closed near devices.",
  },
  {
    id: "clock",
    en: "clock",
    es: "reloj",
    frameEn: "Check the clock to see how much time remains.",
  },
  { id: "chair", en: "chair", es: "silla", frameEn: "Push in your chair before lining up." },
  {
    id: "globe",
    en: "globe",
    es: "globo terráqueo",
    frameEn: "We found the equator on the globe.",
  },
]);

export function confirmWordHuntCandidate(objectId, confirmed) {
  const item = WORD_HUNT_OBJECTS.find((o) => o.id === objectId) || null;
  if (!item) return { confirmed: false, item: null, uploaded: false };
  return { confirmed: Boolean(confirmed), item, uploaded: false };
}

// ── 13. Growth Story: "Then & Now" ───────────────────────────────────────────
export function buildGrowthStory({
  firstSample = "",
  latestSample = "",
  favoriteWriting = "",
  events = [],
  ttlDays = 30,
  now = Date.now(),
} = {}) {
  const wordCount = (s) =>
    (
      String(s || "")
        .trim()
        .match(/[a-z0-9']+/gi) || []
    ).length;
  const uniqueWords = (s) =>
    new Set(
      String(s || "")
        .toLowerCase()
        .match(/[a-z]+/g) || [],
    ).size;

  const firstWords = wordCount(firstSample);
  const latestWords = wordCount(latestSample);
  const firstVocab = uniqueWords(firstSample);
  const latestVocab = uniqueWords(latestSample);
  const ind = computeIndependenceIndex(events, now);

  const token = `gs_${Math.random().toString(36).slice(2, 10)}`;
  const expiresAt = new Date(now + ttlDays * 86_400_000).toISOString().slice(0, 10);

  return {
    token,
    expiresAt,
    first: { text: firstSample, wordCount: firstWords, uniqueVocab: firstVocab },
    latest: { text: latestSample, wordCount: latestWords, uniqueVocab: latestVocab },
    growth: {
      wordDelta: latestWords - firstWords,
      vocabDelta: latestVocab - firstVocab,
      independenceIndex: ind.index,
      independenceDelta: ind.deltaFromLastWeek,
    },
    favoriteWriting,
    noticeEn:
      "Practice growth story — celebrates classroom progress, not an official WIDA ACCESS score.",
    noticeEs:
      "Historia de crecimiento práctico — celebra tu progreso escolar, no es una puntuación oficial de WIDA ACCESS.",
  };
}
