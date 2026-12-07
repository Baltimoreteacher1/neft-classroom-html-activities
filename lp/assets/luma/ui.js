// DOM helpers and interface strings shared by every Luma module. Text always goes in through textContent; the only
// markup Luma inserts is its own SVG (avatar, pictures), built from fixed templates with escaped labels.
import { pick } from "./contract.js";
import { ES_APPROVED } from "./es-approved.generated.js";
import { esTextKey } from "./es-key.js";

/** el("button.cls", { attrs, on: { click } }, ...children) */
export function el(spec, props = {}, ...kids) {
  const [tag, ...cls] = spec.split(".");
  const n = document.createElement(tag || "div");
  if (cls.length) n.className = cls.join(" ");
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === "on") for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
    else if (k === "text") n.textContent = v;
    else if (k === "svg")
      n.innerHTML = v; // only our own fixed SVG templates
    else n.setAttribute(k, v === true ? "" : String(v));
  }
  for (const k of kids.flat()) if (k != null && k !== false) n.append(k);
  return n;
}

/** replaceChildren that skips null/false/undefined (conditional parts of a view). */
export function put(node, ...kids) {
  node.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
  return node;
}

/** Print only Luma's stage (a phrase card, a message, an activity). */
export function printStage() {
  document.body.classList.add("luma-print");
  addEventListener("afterprint", () => document.body.classList.remove("luma-print"), { once: true });
  window.print();
}

/** Interface strings. Spanish is a draft awaiting native review (shown in the panel footer). */
export const S = {
  open: { en: "Ask Luma", es: "Pregúntele a Luma" },
  openLong: {
    en: "Talk with Luma, your family guide",
    es: "Hable con Luma, su guía para familias",
  },
  close: { en: "Close Luma", es: "Cerrar Luma" },
  minimize: { en: "Minimize", es: "Minimizar" },
  expand: { en: "Full screen", es: "Pantalla completa" },
  title: { en: "Luma · Family guide", es: "Luma · Guía para familias" },
  type: { en: "Type a question…", es: "Escriba una pregunta…" },
  typeLabel: { en: "Your question", es: "Su pregunta" },
  send: { en: "Send", es: "Enviar" },
  talk: { en: "Talk", es: "Hablar" },
  stop: { en: "Stop", es: "Parar" },
  listening: {
    en: "Listening… the microphone is on",
    es: "Escuchando… el micrófono está encendido",
  },
  micOff: { en: "Microphone off", es: "Micrófono apagado" },
  micDenied: {
    en: "The microphone is blocked. That's OK: you can type instead. To use your voice later, allow the microphone in your browser's settings.",
    es: "El micrófono está bloqueado. No pasa nada: puede escribir. Para usar la voz después, permita el micrófono en la configuración del navegador.",
  },
  micNone: {
    en: "I didn't hear anything. Try again, or type.",
    es: "No escuché nada. Intente otra vez o escriba.",
  },
  micNet: {
    en: "Voice typing isn't working right now. Please type your question.",
    es: "El dictado por voz no funciona ahora. Por favor escriba su pregunta.",
  },
  micFirst: {
    en: "To understand speech, some browsers send your voice to their own speech service. Luma never records or saves it. Use the microphone?",
    es: "Para entender la voz, algunos navegadores envían su voz a su propio servicio. Luma nunca la graba ni la guarda. ¿Usar el micrófono?",
  },
  yes: { en: "Yes", es: "Sí" },
  noType: { en: "No, I'll type", es: "No, voy a escribir" },
  readAloud: { en: "Read answers aloud", es: "Leer las respuestas en voz alta" },
  slower: { en: "Slower", es: "Más despacio" },
  faster: { en: "Faster", es: "Más rápido" },
  repeat: { en: "Repeat", es: "Repetir" },
  simpler: { en: "Say it simpler", es: "Más sencillo" },
  showMe: { en: "Show me", es: "Muéstreme" },
  inMyLang: { en: "In my language", es: "En mi idioma" },
  langLabel: { en: "Language", es: "Idioma" },
  modeLabel: { en: "Show", es: "Mostrar" },
  modeHome: { en: "My language", es: "Mi idioma" },
  modeBoth: { en: "Both languages", es: "Los dos idiomas" },
  modeEnglish: { en: "English only", es: "Solo inglés" },
  motionLabel: { en: "Movement", es: "Movimiento" },
  motionAuto: { en: "Normal", es: "Normal" },
  motionReduced: { en: "Less", es: "Menos" },
  motionStill: { en: "None", es: "Nada" },
  settings: { en: "Settings", es: "Ajustes" },
  explore: { en: "Explore Luma", es: "Explorar Luma" },
  printChat: { en: "Print this conversation", es: "Imprimir esta conversación" },
  privacy: { en: "Privacy", es: "Privacidad" },
  clear: { en: "Forget everything on this device", es: "Borrar todo en este dispositivo" },
  cleared: {
    en: "Done. Luma forgot your settings. This is a fresh start.",
    es: "Listo. Luma olvidó sus ajustes. Es un nuevo comienzo.",
  },
  sources: { en: "Where this comes from", es: "De dónde viene esto" },
  resume: { en: "Back to my activity", es: "Volver a mi actividad" },
  siteAnswer: { en: "From this site, not AI", es: "Del sitio, no es IA" },
  draftTag: { en: "Spanish draft", es: "español en borrador" },
  aiNotice: {
    en: "New questions may go to an outside AI. No names.",
    es: "Una IA externa puede recibir preguntas nuevas. Sin nombres.",
  },
  aiAnswer: {
    en: "AI answer: check important things with the school",
    es: "Respuesta de IA: confirme lo importante con la escuela",
  },
  offline: {
    en: "You're offline. Luma still has its own answers, lessons and activities. Typed questions it doesn't know need a connection.",
    es: "No hay conexión. Luma todavía tiene sus propias respuestas, lecciones y actividades. Las preguntas que no conoce necesitan conexión.",
  },
  aiDown: {
    en: "The AI helper isn't available right now, so here is what I know for sure.",
    es: "El asistente de IA no está disponible ahora; esto es lo que sé con seguridad.",
  },
  removed: {
    en: "I removed private details (like names or numbers) before sending. I never need them.",
    es: "Quité datos privados (como nombres o números) antes de enviar. Nunca los necesito.",
  },
  back: { en: "Back", es: "Atrás" },
  next: { en: "Next", es: "Siguiente" },
  check: { en: "Check", es: "Revisar" },
  tryAgain: { en: "Try again", es: "Intentar otra vez" },
  leaveConfirm: {
    en: "Leave this page? Your place in this activity will not be kept.",
    es: "¿Salir de esta página? No se guardará dónde iba en esta actividad.",
  },
  go: { en: "Go there", es: "Ir allí" },
  stay: { en: "Stay here", es: "Quedarme aquí" },
  draft: {
    en: "Spanish in Luma is a draft, not yet reviewed by a native speaker.",
    es: "Español en borrador, sin revisión de un hablante nativo.",
  },
  start: { en: "Start", es: "Empezar" },
  done: { en: "Done", es: "Listo" },
  copy: { en: "Copy", es: "Copiar" },
  copied: { en: "Copied", es: "Copiado" },
  print: { en: "Print", es: "Imprimir" },
  more: { en: "What else can I do?", es: "¿Qué más puedo hacer?" },
  welcome: {
    en: "Hi, I'm Luma. I can help in English or Spanish. Speak, type, or pick one:",
    es: "Hola, soy Luma. Puedo ayudar en español o en inglés. Hable, escriba o elija una opción:",
  },
};

/** One string, or "English / Español" when the mode is both. */
export function t(key, lang) {
  const s = S[key];
  return pick(s, lang);
}

/** True only when a named reviewer approved exactly this English and Spanish (data/luma-spanish-review.json). */
export const spanishApproved = (text) => ES_APPROVED.includes(esTextKey(text?.en, text?.es));

/** The label under one of Luma's own answers. It never calls unreviewed Spanish reviewed. */
export function answerTag(text, lang) {
  const tag = t("siteAnswer", lang);
  return lang === "es" && !spanishApproved(text) ? `${tag} · ${t("draftTag", lang)}` : tag;
}

/**
 * A bilingual block for content (answers, lesson lines). Mode "home": the family's language only. "both": English
 * with the other language under it (when they differ). "english": English only (immersion).
 */
export function biNode(text, lang, mode, tag = "p") {
  const en = text?.en || "";
  const other = lang !== "en" ? text?.[lang] || "" : "";
  if (mode === "english" || !other) return el(`${tag}.luma-bi`, { lang: "en", text: en });
  if (mode === "home") return el(`${tag}.luma-bi`, { lang, text: other });
  return el(
    "div.luma-bi.luma-bi-both",
    {},
    el(`${tag}.luma-bi-home`, { lang, text: other }),
    el(`${tag}.luma-bi-en`, { lang: "en", text: en }),
  );
}

/** The plain text Luma reads aloud for a bilingual block, in the language that leads. */
export const spoken = (text, lang, mode) =>
  mode === "english" || lang === "en" ? text?.en || "" : text?.[lang] || text?.en || "";
