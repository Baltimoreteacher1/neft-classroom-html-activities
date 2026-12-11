// Luma's labels for routes and page targets, device-local preferences, and the settings view. Split from panel.js.
import { lessonById } from "./canvas.js";
import { demoById } from "./demos.js";
import { LANGUAGES, PREFS_KEY, pick, sanitizePrefs } from "./contract.js";
import { intent, SOURCES } from "./knowledge.js";
import { scenarioById } from "./studio.js";
import { el, put, t } from "./ui.js";

/** Labels for routes Luma offers (every key is in ROUTE_ALLOW; tests check). */
export const ROUTE_LABELS = {
  "/practice/": { en: "Practice", es: "Práctica" },
  "/practice/early-primary/": {
    en: "Early language practice (K–3)",
    es: "Práctica de lenguaje temprano (K–3)",
  },
  "/practice/grades-2-3/reading/": {
    en: "Reading practice, grades 2–3",
    es: "Lectura, 2.º–3.º grado",
  },
  "/practice/grades-4-5/reading/": {
    en: "Reading practice, grades 4–5",
    es: "Lectura, 4.º–5.º grado",
  },
  "/practice/grades-6-8/reading/": {
    en: "Reading practice, grades 6–8",
    es: "Lectura, 6.º–8.º grado",
  },
  "/practice/grades-2-3/listening/": {
    en: "Listening practice, grades 2–3",
    es: "Escuchar, 2.º–3.º grado",
  },
  "/practice/grades-2-3/speaking/": {
    en: "Speaking practice, grades 2–3",
    es: "Hablar, 2.º–3.º grado",
  },
  "/practice/grades-2-3/writing/": {
    en: "Writing practice, grades 2–3",
    es: "Escritura, 2.º–3.º grado",
  },
  "/practice/grades-4-5/listening/": {
    en: "Listening practice, grades 4–5",
    es: "Escuchar, 4.º–5.º grado",
  },
  "/practice/grades-4-5/speaking/": {
    en: "Speaking practice, grades 4–5",
    es: "Hablar, 4.º–5.º grado",
  },
  "/practice/grades-4-5/writing/": {
    en: "Writing practice, grades 4–5",
    es: "Escritura, 4.º–5.º grado",
  },
  "/practice/grades-6-8/listening/": {
    en: "Listening practice, grades 6–8",
    es: "Escuchar, 6.º–8.º grado",
  },
  "/practice/grades-6-8/speaking/": {
    en: "Speaking practice, grades 6–8",
    es: "Hablar, 6.º–8.º grado",
  },
  "/practice/grades-6-8/writing/": {
    en: "Writing practice, grades 6–8",
    es: "Escritura, 6.º–8.º grado",
  },
  "/access-guide/what-is-access/": { en: "What WIDA ACCESS is", es: "Qué es WIDA ACCESS" },
  "/access-guide/scores/": { en: "Reading a score report", es: "Cómo leer un reporte de puntajes" },
  "/access-guide/families/": { en: "For families", es: "Para familias" },
  "/access-guide/families/resources/": { en: "Family Resources", es: "Recursos para familias" },
  "/access-guide/families/conference-guide/": { en: "Conference Kit", es: "Kit para la conferencia" },
  "/access-practice-lab/family-start": { en: "Family activities", es: "Actividades para familias" },
  "/access-practice-lab/family-tour/": {
    en: "Family tour of the site",
    es: "Recorrido del sitio para familias",
  },
  "/math/fluency-lab/family/": { en: "Family Math", es: "Matemáticas en familia" },
  "/about/privacy/": { en: "Privacy", es: "Privacidad" },
};
export const TARGET_LABELS = {
  "header-language": { en: "Change the site language here", es: "Aquí cambia el idioma del sitio" },
  "header-search": { en: "Search the site here", es: "Aquí busca en el sitio" },
  "families-resources": {
    en: "Family Resources start here",
    es: "Aquí empiezan los Recursos para familias",
  },
  "families-what": { en: "What the test is", es: "Qué es la prueba" },
  "families-help": { en: "How to help at home", es: "Cómo ayudar en casa" },
  "families-teacher-questions": {
    en: "Questions for the teacher",
    es: "Preguntas para el maestro",
  },
  "fr-grade": { en: "Pick your child's grade here", es: "Aquí elige el grado" },
  "fr-tabs": { en: "Choose a topic here", es: "Aquí elige un tema" },
  "fr-messages": { en: "Ready-to-send teacher messages", es: "Mensajes listos para el maestro" },
  "fr-rights": { en: "Your rights as a family", es: "Sus derechos como familia" },
  "fr-practice": { en: "Practice together", es: "Practicar juntos" },
};

/** The label on a chip for a validated action. `l` is the content language, `lang` the interface language. */
export function actionLabel(a, l, lang) {
  if (a.type === "go") return pick(ROUTE_LABELS[a.route], l) || a.route;
  if (a.type === "show") return `${t("showMe", lang)}: ${pick(TARGET_LABELS[a.target], l)}`;
  if (a.type === "canvas")
    return `${l === "es" ? "Lección visual" : "Visual lesson"}: ${pick(lessonById(a.lesson)?.title, l)}`;
  if (a.type === "studio")
    return `${l === "es" ? "Practicar" : "Practice"}: ${pick(scenarioById(a.scenario)?.place, l)}`;
  if (a.type === "together") return l === "es" ? "Una actividad para hoy" : "An activity for today";
  if (a.type === "school") return l === "es" ? "Escribir a la escuela" : "Write to the school";
  if (a.type === "letter") return l === "es" ? "Leer una carta de la escuela" : "Read a school letter";
  if (a.type === "meeting") return l === "es" ? "Mi tarjeta para la reunión" : "My meeting card";
  if (a.type === "phrasebook") return l === "es" ? "Frases para la escuela" : "School phrasebook";
  if (a.type === "read") return l === "es" ? "Leer juntos un cuento" : "Read a story together";
  if (a.type === "report") return l === "es" ? "Entender un reporte de puntajes" : "Understand a score report";
  if (a.type === "week") return l === "es" ? "Planear nuestra semana" : "Plan our week";
  if (a.type === "homework") return l === "es" ? "Entender la tarea" : "Understand the homework";
  if (a.type === "talk") return l === "es" ? "Hora de hablar" : "Talk Time";
  if (a.type === "demo")
    return `${l === "es" ? "Paso a paso" : "Step by step"}: ${pick(demoById(a.demo)?.title, l)}`;
  if (a.type === "agent") return l === "es" ? "Estudio Personal de Inglés" : "Personal English Studio";
  if (a.type === "ask") return pick(intent(a.intent)?.label, l);
  return "";
}

/** "Where this comes from": the reviewed pages behind an answer (public ones open in a new tab). */
export function sourceList(keys = [], lang = "en") {
  const items = keys.map((k) => SOURCES[k]).filter(Boolean);
  if (!items.length) return null;
  return el(
    "details.luma-sources",
    {},
    el("summary", { text: t("sources", lang) }),
    el(
      "ul",
      {},
      ...items.map((s) =>
        el(
          "li",
          {},
          el("a", { href: s.url, ...(s.kind === "public" ? { target: "_blank", rel: "noopener" } : {}) }, s.title),
        ),
      ),
    ),
  );
}

/* ---------- prefs (device-local, no free text) ---------- */
export function loadPrefs() {
  try {
    return sanitizePrefs(JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"));
  } catch {
    return sanitizePrefs({});
  }
}
export function savePrefs(p) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(sanitizePrefs(p)));
  } catch {}
}
export const siteLang = () =>
  document.documentElement.getAttribute("data-ui-lang") === "es" ? "es" : "en";

function select(id, label, value, options, onChange) {
  const s = el(
    "select",
    { id, on: { change: (e) => onChange(e.target.value) } },
    ...options.map(([v, text]) => el("option", { value: v, selected: v === value ? true : null }, text)),
  );
  return el("div.luma-field", {}, el("label", { for: id, text: label }), s);
}

/** The settings drawer. Every change goes through a callback so the panel stays the one owner of state. */
export function settingsView(host, { lang, prefs, speak, onLang, onMode, onMotion, onVoice, onRate, onForget, onPrint }) {
  const btn = (text, on, cls = "") => el(`button.luma-btn${cls}`, { type: "button", on: { click: on } }, text);
  put(
    host,
    select("luma-langLabel", t("langLabel", lang), lang, Object.entries(LANGUAGES).map(([k, v]) => [k, v.native]), onLang),
    select(
      "luma-modeLabel",
      t("modeLabel", lang),
      prefs.mode,
      [
        ["home", t("modeHome", lang)],
        ["both", t("modeBoth", lang)],
        ["english", t("modeEnglish", lang)],
      ],
      onMode,
    ),
    select(
      "luma-motionLabel",
      t("motionLabel", lang),
      prefs.motion,
      [
        ["auto", t("motionAuto", lang)],
        ["reduced", t("motionReduced", lang)],
        ["still", t("motionStill", lang)],
      ],
      onMotion,
    ),
    speak
      ? el(
          "div.luma-field.is-check",
          {},
          el("input", {
            type: "checkbox",
            id: "luma-voice",
            checked: prefs.voice ? true : null,
            on: { change: (e) => onVoice(e.target.checked) },
          }),
          el("label", { for: "luma-voice", text: t("readAloud", lang) }),
        )
      : null,
    speak ? el("div.luma-row", {}, btn(t("slower", lang), () => onRate(-0.1)), btn(t("faster", lang), () => onRate(0.1))) : null,
    el("div.luma-row", {}, btn(t("printChat", lang), onPrint)),
    el("div.luma-row", {}, el("a.luma-btn", { href: "/about/privacy/" }, t("privacy", lang)), btn(t("clear", lang), onForget, ".is-danger")),
  );
}
