// Bilingual string registry for all Award Lab enhancements (English + neutral Latin American Spanish ONLY).
// Every English string MUST have a Spanish twin; CI test tools/award-i18n-parity.test.mjs fails on any missing key
// or placeholder mismatch. All new Spanish strings are tagged `needs_review: true` for educator verification.

const REVIEW_STORAGE_KEY = "accessPracticeLab:v1:award:spanishReviews";

const s = (en, es, area = "general", needs_review = true) => ({ en, es, area, needs_review });

export const AWARD_STRINGS = {
  // ── Honesty & Privacy notices ──
  "award.notice.notWida": s(
    "Practice readiness only — not an official WIDA ACCESS test, score, or placement.",
    "Solo preparación práctica — no es una prueba, puntuación ni ubicación oficial de WIDA ACCESS.",
    "foundation",
  ),
  "award.notice.localPrivacy": s(
    "Your audio and camera stay on this device. Nothing is sent off-device without teacher opt-in.",
    "Tu audio y tu cámara se quedan en este dispositivo. Nada sale del dispositivo sin autorización del maestro.",
    "foundation",
  ),
  "award.notice.bridgeTone": s(
    "English does this differently. Here is the bridge.",
    "El inglés lo hace de otra manera. Aquí está el puente.",
    "puente",
  ),

  // ── Foundation & Appearance ──
  "award.theme.light": s("Light mode", "Modo claro", "foundation"),
  "award.theme.dark": s("Dark mode", "Modo oscuro", "foundation"),
  "award.skin.friendly": s("K–5 Friendly", "K–5 Amigable", "foundation"),
  "award.skin.focused": s("6–8 Focused", "6–8 Enfocado", "foundation"),
  "award.prereader": s(
    "Pre-reader audio mode",
    "Modo de audio para primeros lectores",
    "foundation",
  ),
  "award.readToMe": s("Read it to me", "Léemelo", "foundation"),

  // ── Spanish Review Screen ──
  "review.title": s(
    "Bilingual Educator Spanish Review",
    "Revisión de español para educadores bilingües",
    "review",
  ),
  "review.lead": s(
    "Every new Spanish string starts tagged needs_review. Review, leave notes, and export your checklist.",
    "Cada texto nuevo en español comienza marcado para revisión. Revisa, agrega notas y exporta tu lista.",
    "review",
  ),
  "review.filterAll": s("All strings ({n})", "Todos los textos ({n})", "review"),
  "review.filterPending": s("Needs review ({n})", "Por revisar ({n})", "review"),
  "review.filterApproved": s("Approved locally ({n})", "Aprobados localmente ({n})", "review"),
  "review.markApproved": s("Mark reviewed", "Marcar revisado", "review"),
  "review.exportJson": s("Export review JSON", "Exportar revisión JSON", "review"),

  // ── Scaffold Dial & Independence Index ──
  "scaffold.title": s(
    "Scaffold Dial & Independence Index",
    "Control de apoyo e Índice de Independencia",
    "scaffold",
  ),
  "scaffold.indexLabel": s("Independence Index", "Índice de Independencia", "scaffold"),
  "scaffold.celebrate": s(
    "You did this with less help than last week!",
    "¡Lo hiciste con menos ayuda que la semana pasada!",
    "scaffold",
  ),
  "scaffold.lvl.5": s(
    "Level 5: Full Spanish + frame + glossary + slow audio",
    "Nivel 5: Español completo + marco + glosario + audio lento",
    "scaffold",
  ),
  "scaffold.lvl.4": s(
    "Level 4: Spanish glossary + sentence frame",
    "Nivel 4: Glosario en español + marco de oración",
    "scaffold",
  ),
  "scaffold.lvl.3": s(
    "Level 3: Pictures + English glossary",
    "Nivel 3: Imágenes + glosario en inglés",
    "scaffold",
  ),
  "scaffold.lvl.2": s("Level 2: One hint", "Nivel 2: Una pista", "scaffold"),
  "scaffold.lvl.1": s(
    "Level 1: On your own (test-like)",
    "Nivel 1: Por tu cuenta (como en la prueba)",
    "scaffold",
  ),
  "scaffold.teacherFade": s(
    "Skills ready to fade support",
    "Destrezas listas para reducir el apoyo",
    "scaffold",
  ),

  // ── PUENTE Bridge Engine ──
  "puente.title": s("PUENTE: Spanish → English Bridge", "PUENTE: Español → Inglés", "puente"),
  "puente.subtitle": s(
    "Your Spanish is a superpower. See how English builds the same idea.",
    "Tu español es un superpoder. Mira cómo el inglés construye la misma idea.",
    "puente",
  ),
  "puente.scanBtn": s("Find bridges", "Buscar puentes", "puente"),
  "puente.falseFriends": s("False-Friend Detector", "Detector de falsos amigos", "puente"),
  "puente.cognates": s("Cognate Superpower", "Superpoder de cognados", "puente"),
  "puente.freeWords": s("Your Free Words List", "Tu lista de palabras gratis", "puente"),

  // ── Say It Right Studio ──
  "sayit.title": s("Say It Right Studio", "Estudio de Pronunciación", "sayit"),
  "sayit.duelPrompt": s(
    "Can you make the robot hear {target}, not {contrast}?",
    "¿Puedes hacer que el robot escuche {target} y no {contrast}?",
    "sayit",
  ),
  "sayit.tryOnceMore": s(
    "Try once more! Listen closely and feel where your tongue goes.",
    "¡Inténtalo una vez más! Escucha con atención y siente dónde va tu lengua.",
    "sayit",
  ),
  "sayit.rhythm": s("Rhythm & Stress Tapper", "Ritmo y acento de palabras", "sayit"),
  "sayit.slowMo": s("Slow playback (0.7×)", "Reproducción lenta (0.7×)", "sayit"),

  // ── Talk Worlds ──
  "talk.title": s("Talk Worlds", "Mundos para Conversar", "talk"),
  "talk.helpBtn": s("Ayuda (Sentence Frames)", "Ayuda (Marcos de oración)", "talk"),
  "talk.tellMore": s(
    "Tell me more! Can you add one detail?",
    "¡Cuéntame más! ¿Puedes agregar un detalle?",
    "talk",
  ),
  "talk.offlineReady": s("Works offline", "Funciona sin internet", "talk"),

  // ── Language Labs ──
  "labs.title": s("Language Labs", "Laboratorios de Lenguaje", "labs"),
  "labs.subtitle": s(
    "Change the simulation, observe what happens, and explain it in English.",
    "Cambia la simulación, observa qué pasa y explícalo en inglés.",
    "labs",
  ),

  // ── Language Galaxy ──
  "galaxy.title": s("Language Galaxy", "Galaxia del Lenguaje", "galaxy"),
  "galaxy.rescue": s(
    "Start 2-minute rescue mission",
    "Iniciar misión de rescate de 2 minutos",
    "galaxy",
  ),
  "galaxy.listView": s("Accessible Star List", "Lista accesible de estrellas", "galaxy"),
  "galaxy.teacherHeatmap": s("Class Galaxy Heatmap", "Mapa de calor de la clase", "galaxy"),

  // ── Lesson Language Scanner & Label Kit ──
  "scanner.title": s(
    "Lesson Language Scanner & Label Kit",
    "Escáner de Lenguaje de Lecciones y Etiquetas",
    "scanner",
  ),
  "scanner.scan": s("Scan lesson locally", "Analizar lección localmente", "scanner"),
  "scanner.labels": s("Classroom Label Kit (QR)", "Kit de Etiquetas para el Aula (QR)", "scanner"),
  "scanner.printCards": s("Print Vocab Cards / PDF", "Imprimir tarjetas / PDF", "scanner"),

  // ── Partner Talk Live ──
  "partner.title": s("Partner Talk Live", "Charla en Pareja en Vivo", "partner"),
  "partner.noAudioNote": s(
    "Only turn state syncs. Student voices stay on the device and are never transmitted.",
    "Solo se sincronizan los turnos. Las voces se quedan en el dispositivo y nunca se envían.",
    "partner",
  ),

  // ── Supporting Features (9–13) ──
  "storyBridge.title": s("Story Bridge", "Puente de Historias", "supporting"),
  "rehearsal.title": s(
    "Test Day Rehearsal & Calm Toolkit",
    "Ensayo del Día de la Prueba y Kit de Calma",
    "supporting",
  ),
  "sentenceLab.title": s("Sentence Lab", "Laboratorio de Oraciones", "supporting"),
  "wordHunt.title": s(
    "Word Hunt (On-Device Camera)",
    "Búsqueda de Palabras (Cámara local)",
    "supporting",
  ),
  "growthStory.title": s(
    "Growth Story: Then & Now",
    "Historia de Crecimiento: Antes y Ahora",
    "supporting",
  ),
  "evidence.title": s("Evidence Mode & Efficacy", "Modo de Evidencia y Eficacia", "evidence"),
};

export function formatAwardString(key, lang = "en", vars = {}) {
  const entry = AWARD_STRINGS[key];
  if (!entry) throw new Error(`Missing AWARD_STRINGS key: ${key}`);
  const fill = (text) =>
    String(text).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  if (lang === "es") return fill(entry.es);
  if (lang === "bi") return `${fill(entry.en)} / ${fill(entry.es)}`;
  return fill(entry.en);
}

export function getSpanishReviewState(store = globalThis.localStorage) {
  try {
    const raw = store?.getItem?.(REVIEW_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function markSpanishReviewed(
  key,
  { approved = true, note = "", reviewer = "" } = {},
  store = globalThis.localStorage,
) {
  const state = getSpanishReviewState(store);
  state[key] = {
    approved: Boolean(approved),
    note: String(note || "").slice(0, 300),
    reviewer: String(reviewer || "").slice(0, 60),
    reviewedAt: new Date().toISOString().slice(0, 10),
  };
  try {
    store?.setItem?.(REVIEW_STORAGE_KEY, JSON.stringify(state));
  } catch {}
  return state[key];
}
