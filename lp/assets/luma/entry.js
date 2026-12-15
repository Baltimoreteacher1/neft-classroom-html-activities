// Only recognized public routes get a handoff. Activity players opt out in the SPA.
export const LUMA_PATH = "/access-guide/families/luma/";
export const PRACTICE_REVIEW_KEY = "luma:practice-review:v1";

const entries = {
  start: ["Practice asking where to start with Luma", "Practica cómo preguntar por dónde empezar con Luma"],
  listen: ["Listen for a key detail with Luma", "Escucha un detalle clave con Luma"],
  read: ["Practice finding evidence with Luma", "Practica cómo encontrar evidencia con Luma"],
  speak: ["Rehearse a question with Luma", "Ensaya una pregunta con Luma"],
  write: ["Build an explanation with Luma", "Arma una explicación con Luma"],
  words: ["Use a word in a new sentence with Luma", "Usa una palabra en otra oración con Luma"],
  content: ["Explain a pattern with Luma", "Explica un patrón con Luma"],
  family: ["Rehearse a school question with Luma", "Ensaye una pregunta para la escuela con Luma"],
  teacher: ["Preview a language scaffold with Luma", "Prueba un apoyo lingüístico con Luma"],
  future: ["Practice a decision and its reasons with Luma", "Practica cómo justificar una decisión con Luma"],
};

export const lumaTopics = Object.freeze(Object.keys(entries));

const labGroups = {
  start: /^(?:home|students|site-guide|search|explore|pathways|library|language-labs|language-studios|learn|access-prep|museum|games|daily-discovery)$/,
  listen: /^(?:listen|listening|listen-for-clue|captions|voice-listen)$/,
  read: /^(?:reading|reading-room|reading-path|reader|science-of-reading|stories|evidence|subject-reading)$/,
  speak: /^(?:speaking|speak|voice|talk-table|roundtable|conversation|partner)$/,
  write: /^(?:writing|write|twr|sentences|grammar|writing-desk|write-workbench|book-studio|book)$/,
  words: /^(?:vocabulary|vocab-sets|vocab-curriculum|wordlab|visual-vocab|flashcards|early|vocabulary-academy)$/,
  content: /^(?:subjects|content-studio|math-literacy|worlds|science-lab|guided-units|units)$/,
  family: /^(?:family|family-start|practice-together|family-copilot)$/,
  teacher: /^(?:start|teacher-experience|tools|lesson-builder|activity-studio|supports|scaffold)$/,
  future: /^(?:future-language|scenarios|missions|newsroom|simulations|adventures|move)$/,
};

const practiceTopics = new Map([
  ["listening", "listen"], ["reading", "read"], ["speaking", "speak"], ["writing", "write"],
  ["vocabulary", "words"],
]);

export function topicForPath(path) {
  if (path === "/") return "start";
  const parts = path.split("/").filter(Boolean);
  const [area, section] = parts;
  if (area === "access-practice-lab") {
    if (parts.length > 2 && !["start", "subjects", "early", "science-of-reading", "worlds"].includes(section)) return null;
    const view = section?.toLowerCase() || "home";
    for (const [topic, routes] of Object.entries(labGroups)) if (routes.test(view)) return topic;
    return null;
  }
  // An assigned lesson or pack is one task: nothing on it points away from the work.
  if (area === "practice" && ["lesson", "packs"].includes(section)) return null;
  if (area === "practice" && parts.length <= 3) {
    if (/model-test|assessment/.test(parts.at(-1))) return null;
    return practiceTopics.get(parts.at(-1).toLowerCase()) || "start";
  }
  if (area === "content") {
    if (section === "ela") return "read";
    if (section === "science") return "write";
    return "content";
  }
  if (area === "access-guide" && path.replace(/\/$/, "") !== LUMA_PATH.slice(0, -1))
    return ["scores", "families"].includes(section) ? "family" : "start";
  if (area === "tools" || area === "access-teacher" || area === "bcpss-teachers") return "teacher";
  if (area === "family" && section === "bcpss") return "family";
  if (area === "language-adventures") return "future";
  if (area === "language-studio" || area === "learning-studios" || area === "studios") return "content";
  return null;
}

export function lumaEntry(path, { lang = "en", grades } = {}) {
  const topic = topicForPath(path);
  if (!topic) return null;
  const params = new URLSearchParams({ practice: topic, from: path });
  if (lang === "es") params.set("lang", "es");
  if (/^(?:K|1|2-3|3-5|4-5|6-8|9-12)$/.test(grades || "")) params.set("grades", grades);
  return { href: `${LUMA_PATH}?${params}`, en: entries[topic][0], es: entries[topic][1] };
}

export function practiceReturn(params, topic) {
  const from = params.get("from") || "";
  if (!/^\/(?:[A-Za-z0-9-]+\/)*[A-Za-z0-9-]*$/.test(from) || topicForPath(from) !== topic) return null;
  const url = new URL(from, "https://thelanguagepage.com");
  const grades = params.get("grades");
  if (/^(?:K|1|2-3|3-5|4-5|6-8|9-12)$/.test(grades || "")) url.searchParams.set("grades", grades);
  if (params.get("lang") === "es") url.searchParams.set("lang", "es");
  return url.pathname + url.search;
}
