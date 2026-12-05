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

/**
 * The card's content for a grade and language use. Returns { ok: true, ... } or { ok: false, error } where error is a
 * short code ("grade", "use", "origin"). `maxBytes` is the QR payload limit (MAX_BYTES from shared/qr/qr-code.mjs);
 * when the address is longer, `qrFits` is false and the card prints the typed address only.
 */
export function startCardModel({ grade, use, topic = "", origin, maxBytes = 106 }) {
  if (!GRADES.includes(String(grade))) return { ok: false, error: "grade" };
  if (!USES.some((u) => u.id === use)) return { ok: false, error: "use" };
  const base = cleanOrigin(origin);
  if (!base) return { ok: false, error: "origin" };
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
  const es = (t) => (spanish ? ` <span lang="es" class="lc-es">${esc(t)}</span>` : "");
  const steps = model.steps.map((s) => `<li>${esc(s[0])}${es(s[1])}</li>`).join("");
  const qrBlock =
    model.qrFits && qr
      ? `<div class="lc-start-qr">${qr}</div>`
      : `<p class="lc-start-noqr">${esc("Type the address above. A QR code does not fit this long address.")}</p>`;
  return `<article class="lc-start-card">
    <p class="lc-start-kicker">${esc("Start here")}${es("Empieza aquí")}</p>
    <h4 class="lc-start-title">${esc(model.title[0])}</h4>
    <p class="lc-start-opens">${esc(model.opens[0])}${es(model.opens[1])}</p>
    <ol class="lc-start-steps">${steps}</ol>
    <div class="lc-start-go">
      <div class="lc-start-link"><p class="lc-start-label">${esc("Web address")}</p><p class="lc-start-url">${esc(model.url)}</p></div>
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
