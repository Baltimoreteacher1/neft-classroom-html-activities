// Student start card (access-teacher/classroom/): one printable card per student that says what the link opens, how to
// start in three plain steps, the typed web address and a QR code for the same address. Pure functions, no DOM and no
// network. The QR itself is drawn by the caller (shared/qr/qr-code.mjs, on this device) and passed in, so this module
// can be tested without it. Every input is validated: a bad grade, language use, address or topic never produces a card
// that points somewhere the teacher did not choose.
// ES-REVIEW: the Spanish lines are a machine-assisted draft with no native review.
import { GRADES, SKILL_FOR_USE, USES, gradeInfo, studentLink } from "./frames.js";

export const CARDS_PER_SHEET = 4;
/** With Spanish lines each card needs the full page width, so a Letter page holds two instead of four. */
export const CARDS_PER_BILINGUAL_SHEET = 2;
export const cardsPerSheet = (spanish) => (spanish ? CARDS_PER_BILINGUAL_SHEET : CARDS_PER_SHEET);
export const MAX_TITLE = 60;

const SKILL_ES = Object.freeze({ Reading: "Lectura", Speaking: "Habla", Writing: "Escritura" });
const gradeName = (g) => (g === "K" ? ["Kindergarten", "Kínder"] : [`Grade ${g}`, `Grado ${g}`]);

/** An http(s) origin with no credentials, path, query or hash; returns the normalized origin or "". */
export function cleanOrigin(value) {
  try {
    const u = new URL(String(value || ""));
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return "";
    if (u.pathname !== "/" || u.search || u.hash) return "";
    return u.origin;
  } catch {
    return "";
  }
}

const cleanTopic = (t) =>
  String(t ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TITLE);

/** The student link of a teacher-made lesson (access-practice-lab/src/my-lesson/lesson.js), and nothing else. */
const LESSON_LINK = /^\/access-practice-lab\/my-lesson#(?:l=[zp][\w-]+|n=\d+)$/;

/** The card for the teacher's own lesson. Its address is the whole lesson, too long to type, so it is never printed. */
function lessonCard({ grade, topic, question, url, fits }) {
  const label = cleanTopic(topic) || "Today's lesson";
  const q = String(question || "").trim();
  const qrFits = fits(url);
  return {
    ok: true,
    lesson: true,
    grade: gradeInfo(grade).grade,
    skill: "",
    url,
    qrFits,
    title: [label, label],
    opens: q ? [q, ""] : ["Learn the words. Then explain it.", "Aprende las palabras. Luego explícalo."],
    steps: [
      qrFits
        ? ["Point your camera at the square.", "Apunta la cámara al cuadrado."]
        : ["Open the link your teacher shared.", "Abre el enlace que te dio tu maestro."],
      ["Do the five steps. Start with the words.", "Haz los cinco pasos. Empieza con las palabras."],
      ["Print or copy your page at the end.", "Al final, imprime o copia tu página."],
    ],
    note: [
      "Your work saves on this device. No account needed.",
      "Tu trabajo se guarda en este dispositivo. No necesitas cuenta.",
    ],
  };
}

/**
 * The card's content for a grade and language use. Returns { ok: true, ... } or { ok: false, error } where error is a
 * short code ("grade", "use", "origin", "lesson"). With `lesson` (a my-lesson link) the card opens that lesson, and
 * `fits(url)` says whether a large QR code can hold it (fitsLarge from the same module). `maxBytes` is the QR payload limit (MAX_BYTES from shared/qr/qr-code.mjs);
 * when the address is longer, `qrFits` is false and the card prints the typed address only.
 */
export function startCardModel({ grade, use, topic = "", question = "", lesson = "", origin, maxBytes = 106, fits = () => true }) {
  if (!GRADES.includes(String(grade))) return { ok: false, error: "grade" };
  if (!USES.some((u) => u.id === use)) return { ok: false, error: "use" };
  const base = cleanOrigin(origin);
  if (!base) return { ok: false, error: "origin" };
  if (lesson && !LESSON_LINK.test(lesson)) return { ok: false, error: "lesson" };
  if (lesson) return lessonCard({ grade, topic, question, url: `${base}${lesson}`, fits });
  const info = gradeInfo(grade);
  const skill = SKILL_FOR_USE[use];
  const url = `${base}${studentLink(grade, use)}`;
  const [gEn, gEs] = gradeName(info.grade);
  const label = cleanTopic(topic);
  const opens = info.early
    ? [
        `Picture-first English practice for ${gEn.toLowerCase()}.`,
        `Práctica de inglés con imágenes para ${gEs.toLowerCase()}.`,
      ]
    : [
        `English practice for ${gEn.toLowerCase()}, starting at ${skill}.`,
        `Práctica de inglés para ${gEs.toLowerCase()}, empezando en ${SKILL_ES[skill]}.`,
      ];
  return {
    ok: true,
    grade: info.grade,
    skill: info.early ? "" : skill,
    url,
    qrFits: new TextEncoder().encode(url).length <= maxBytes,
    title: label ? [label, label] : ["English practice", "Práctica de inglés"],
    opens,
    steps: [
      [
        "Point your camera at the square, or type the web address.",
        "Apunta la cámara al cuadrado, o escribe la dirección web.",
      ],
      ["Choose how much help you want.", "Elige cuánta ayuda quieres."],
      [
        "Pick an activity and begin. Your work saves on this device.",
        "Elige una actividad y empieza. Tu trabajo se guarda en este dispositivo.",
      ],
    ],
    note: [
      "Practice, not a test. No account needed.",
      "Práctica, no una prueba. No necesitas cuenta.",
    ],
  };
}

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

/** One card. `qr` is an SVG string from qrSvg() or "" (no QR). Spanish lines only when `spanish` is true. */
export function startCardHTML(model, { qr = "", spanish = false } = {}) {
  const es = (t) => (spanish && t ? ` <span lang="es" class="lc-es">${esc(t)}</span>` : "");
  const steps = model.steps.map((s) => `<li>${esc(s[0])}${es(s[1])}</li>`).join("");
  const qrBlock =
    model.qrFits && qr
      ? `<div class="lc-start-qr">${qr}</div>`
      : model.lesson
        ? ""
        : `<p class="lc-start-noqr">${esc("Type the address above. A QR code does not fit this long address.")}</p>`;
  const address = model.lesson
    ? ""
    : `<div class="lc-start-link"><p class="lc-start-label">${esc("Web address")}</p><p class="lc-start-url">${esc(model.url)}</p></div>`;
  return `<article class="lc-start-card${model.lesson ? " is-lesson" : ""}">
    <p class="lc-start-kicker">${esc("Start here")}${es("Empieza aquí")}</p>
    <h4 class="lc-start-title">${esc(model.title[0])}</h4>
    <p class="lc-start-opens">${esc(model.opens[0])}${es(model.opens[1])}</p>
    <ol class="lc-start-steps">${steps}</ol>
    <div class="lc-start-go">
      ${address}
      ${qrBlock}
    </div>
    <p class="lc-start-note">${esc(model.note[0])}${es(model.note[1])}</p>
  </article>`;
}

/** The whole sheet: the same card repeated, so one printed page cuts into four student cards (two with Spanish). */
export function startSheetHTML(model, opts = {}) {
  const card = startCardHTML(model, opts);
  return Array.from({ length: cardsPerSheet(opts.spanish) }, () => card).join("");
}
