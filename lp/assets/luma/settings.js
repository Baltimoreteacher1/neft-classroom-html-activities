// Luma's labels for routes and page targets, device-local preferences, and the settings view. Split from panel.js.
import { LANGUAGES, PREFS_KEY, sanitizePrefs } from "./contract.js";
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
  "/access-guide/what-is-access/": { en: "What WIDA ACCESS is", es: "Qué es WIDA ACCESS" },
  "/access-guide/scores/": { en: "Reading a score report", es: "Cómo leer un reporte de puntajes" },
  "/access-guide/families/": { en: "For families", es: "Para familias" },
  "/access-guide/families/resources/": { en: "Family Resources", es: "Recursos para familias" },
  "/access-guide/families/conference-guide/": { en: "Conference Kit", es: "Kit para conferencias" },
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
export function settingsView(host, { lang, prefs, speak, onLang, onMode, onMotion, onVoice, onRate, onForget }) {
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
    el("div.luma-row", {}, el("a.luma-btn", { href: "/about/privacy/" }, t("privacy", lang)), btn(t("clear", lang), onForget, ".is-danger")),
  );
}
