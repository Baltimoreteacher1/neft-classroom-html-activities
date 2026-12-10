// WIDA Practice Tests modes: Real Test, Coach Mode, and Quick Check (10 min).
// Pure helpers for mode persistence, 3-folder Quick Check adaptive routing, and non-answer-giving
// bilingual Coach Mode strategy tips.
import { PREFIX } from "../store.js";
import { estimateLevel, isAnswered, isCorrect } from "./engine.js";

export const MODES = ["test", "coach", "quick"];
export const MODE_KEY = `${PREFIX}:wida:mode`;

/** Concise, plain-language bilingual labels and 1-line descriptions for each practice mode. */
export const MODE_INFO = {
  test: {
    label: ["Real Test", "Prueba real"],
    desc: [
      "Exact ACCESS rules (1 play, locked Next).",
      "Reglas exactas de ACCESS (1 reproducción, Siguiente bloqueado).",
    ],
  },
  coach: {
    label: ["Coach Mode", "Modo guía"],
    desc: [
      "Instant feedback, transcript after listening, strategy tips, re-recordable Speaking.",
      "Retroalimentación inmediata, transcripción al escuchar, consejos y Expresión oral repetible.",
    ],
  },
  quick: {
    label: ["Quick Check (10 min)", "Revisión rápida (10 min)"],
    desc: [
      "Short 3-folder adaptive check (9 questions).",
      "Revisión adaptativa corta de 3 carpetas (9 preguntas).",
    ],
  },
};

/**
 * Thresholds for Quick Check's 3-folder adaptive routing.
 * Because Quick Check routes after only 3 items (Stage 1) and 6 items (Stage 1 + Stage 3),
 * the weak prior at 3.0 in estimateLevel() compresses extreme scores toward the middle
 * (3/3 on Stage 1 [1,2,3] estimates 3.9; 2/3 estimates 2.2; 0-1/3 estimates 1.0-1.2).
 */
export const QUICK_HIGH = 3.8;
export const QUICK_LOW = 2.0;
export const QUICK_STAGES = [1, 3, 5];

function resolveStorage(storage) {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage || null;
  } catch {
    return null;
  }
}

/** Load the saved practice mode, defaulting to "test". Safe in Node without localStorage. */
export function loadMode(storage) {
  try {
    const s = resolveStorage(storage);
    const val = s?.getItem?.(MODE_KEY);
    return MODES.includes(val) ? val : "test";
  } catch {
    return "test";
  }
}

/** Persist the selected practice mode under `${PREFIX}:wida:mode`. Safe in Node without localStorage. */
export function saveMode(mode, storage) {
  const clean = MODES.includes(mode) ? mode : "test";
  try {
    const s = resolveStorage(storage);
    if (!s?.setItem) return false;
    s.setItem(MODE_KEY, clean);
    return true;
  } catch {
    return false;
  }
}

const pickStage = (form, domain, stage) =>
  (form?.[domain]?.folders || []).filter((f) => f.stage === stage);

const allAnswered = (folders, answers) =>
  folders.every((f) => f.items.every((it) => isAnswered(it, answers[it.id])));

const outcomes = (folders, answers) =>
  folders.flatMap((f) =>
    f.items.map((it) => ({ level: it.targetLevel, right: isCorrect(it, answers[it.id]) })),
  );

const quickNextLevel = (estimate) =>
  estimate >= QUICK_HIGH ? "C" : estimate <= QUICK_LOW ? "A" : "B";

/**
 * Pure adaptive routing for Quick Check mode (3 folders / 9 items instead of 8–10 folders):
 * Stage 1 (`entry`) -> Stage 3 (`A`/`B`/`C`) -> Stage 5 (`A`/`B`/`C`), routed by `estimateLevel`.
 * Returns `{ folders, complete, stopped: false }` matching the exact shape of `routeFor()`.
 */
export function quickRouteFor(form, domain, answers = {}) {
  const route = [];
  for (let i = 0; i < QUICK_STAGES.length; i += 1) {
    const stage = QUICK_STAGES[i];
    const here = pickStage(form, domain, stage);
    if (!here.length) break;
    if (i === 0) {
      route.push(here.find((f) => f.level === "entry") || here[0]);
    } else {
      const est = estimateLevel(outcomes(route, answers));
      const level = quickNextLevel(est);
      route.push(here.find((f) => f.level === level) || here[0]);
    }
    if (!allAnswered([route.at(-1)], answers)) {
      return { folders: route, complete: false, stopped: false };
    }
  }
  return { folders: route, complete: route.length > 0, stopped: false };
}

const TIPS = {
  narrate: {
    listening: [
      "Listen for who is in the story and what happens first, next, and last.",
      "Escucha quién está en la historia y qué pasa primero, después y al final.",
    ],
    reading: [
      "Notice who is speaking and trace the order of events from start to finish.",
      "Fíjate en quién habla y sigue el orden de los hechos de principio a fin.",
    ],
    speaking: [
      "Tell what happens in order using words like first, then, and finally.",
      "Cuenta lo que pasa en orden usando palabras como primero, luego y al final.",
    ],
    writing: [
      "Put events in order and add one detail about what the characters see or feel.",
      "Ordena los hechos y agrega un detalle sobre lo que ven o sienten los personajes.",
    ],
    default: [
      "Follow the order of events: notice who acts and what happens first, next, and last.",
      "Sigue el orden de los hechos: fíjate en quién actúa y qué pasa primero, después y al final.",
    ],
  },
  inform: {
    listening: [
      "Listen for the main topic first, then catch one or two facts that describe it.",
      "Escucha primero el tema principal y luego capta uno o dos datos que lo describen.",
    ],
    reading: [
      "Find the main topic in the first lines, then check the details that support it.",
      "Busca el tema principal en las primeras líneas y luego revisa los datos que lo apoyan.",
    ],
    speaking: [
      "Name the topic clearly first, then share two clear facts or examples.",
      "Nombra primero el tema con claridad y luego comparte dos datos o ejemplos.",
    ],
    writing: [
      "Start with a clear topic sentence, then group related facts together.",
      "Empieza con una oración clara sobre el tema y luego agrupa datos relacionados.",
    ],
    default: [
      "Look for the main topic and the key facts or examples that describe it.",
      "Busca el tema principal y los datos o ejemplos clave que lo describen.",
    ],
  },
  explain: {
    listening: [
      "Listen for cause-and-effect words like because, so, or when to hear how something works.",
      "Escucha palabras de causa y efecto como porque, así que o cuando para entender cómo funciona algo.",
    ],
    reading: [
      "Look for how or why something happens, especially near words like because, since, or as a result.",
      "Busca cómo o por qué ocurre algo, sobre todo cerca de palabras como porque, ya que o por eso.",
    ],
    speaking: [
      "Connect each step to why it happens using words like because or so.",
      "Conecta cada paso con por qué ocurre usando palabras como porque o así que.",
    ],
    writing: [
      "Show the steps in order and use because or so to connect each cause to its effect.",
      "Muestra los pasos en orden y usa porque o así que para conectar cada causa con su efecto.",
    ],
    default: [
      "Focus on how or why something happens and watch for cause-and-effect clues like because or so.",
      "Concéntrate en cómo o por qué ocurre algo y busca pistas de causa y efecto como porque o así que.",
    ],
  },
  argue: {
    listening: [
      "Listen for the speaker's main claim, then notice the reason they give to support it.",
      "Escucha la idea principal de quien habla y fíjate en la razón que da para apoyarla.",
    ],
    reading: [
      "Find the author's position first, then look for the strongest reason or evidence for it.",
      "Encuentra primero la postura del autor y luego busca la razón o evidencia más fuerte.",
    ],
    speaking: [
      "State your opinion clearly, then give a reason with because or for example.",
      "Di tu opinión con claridad y luego da una razón con porque o por ejemplo.",
    ],
    writing: [
      "State your claim clearly and back it up with at least one specific reason or example.",
      "Escribe tu postura con claridad y respáldala con al menos una razón o ejemplo concreto.",
    ],
    default: [
      "Identify the main claim and look for the reasons or evidence that support it.",
      "Identifica la postura principal y busca las razones o evidencias que la apoyan.",
    ],
  },
  fallback: {
    listening: [
      "Read the question before you press Play so you know what detail to listen for.",
      "Lee la pregunta antes de presionar Reproducir para saber qué detalle escuchar.",
    ],
    reading: [
      "Check the question first, then scan the passage for the exact sentence that helps.",
      "Revisa primero la pregunta y luego busca en el texto la oración que te ayuda.",
    ],
    speaking: [
      "Take a breath, answer the question directly, and add one clear detail.",
      "Respira, responde la pregunta directamente y agrega un detalle claro.",
    ],
    writing: [
      "Plan two or three ideas first, write complete sentences, and reread before you finish.",
      "Planea dos o tres ideas primero, escribe oraciones completas y relee antes de terminar.",
    ],
    default: [
      "Read the prompt carefully and look for key words before choosing or giving your answer.",
      "Lee la instrucción con atención y busca palabras clave antes de responder.",
    ],
  },
};

/**
 * Short, non-answer-giving bilingual `[en, es]` strategy tip for a WIDA Key Language Use
 * (`narrate`, `inform`, `explain`, `argue`) and optional domain (`listening`, `reading`, `speaking`, `writing`).
 */
export function coachTipFor(keyUse, domain) {
  const k = String(keyUse || "").trim().toLowerCase();
  const d = String(domain || "").trim().toLowerCase();
  const bucket = TIPS[k] || TIPS.fallback;
  return bucket[d] || bucket.default;
}
