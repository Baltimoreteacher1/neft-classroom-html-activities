// The instructions card a teacher posts or hands out for a shared set (English and Spanish, one page). It returns a
// complete HTML document for print, and says plainly what the completion code is and is not. The Spanish is a
// machine-drafted translation that a Spanish-speaking colleague has not reviewed; the card says so in small print.
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ESC[c]);

export const CARD_TEXT = Object.freeze({
  en: {
    title: "Finish the set and get your code",
    steps: [
      "Open the link on your device. No account and no name are needed.",
      "Do each activity in order. Your answers stay on your device.",
      "At the end, you see a short code. If your teacher gave you a number or letters, type them in the box first. Never type your name.",
      "Write the code down or copy it, and give it to your teacher.",
    ],
    count: (n) => `${n} ${n === 1 ? "activity" : "activities"} in this set`,
    note: "The code is a receipt that checks for typing mistakes. It is not a secret and it cannot prove who did the work. It holds no name, no answers, only which activities you finished and a rough result for each.",
    link: "Link",
  },
  es: {
    title: "Termine el conjunto y obtenga su código",
    steps: [
      "Abra el enlace en su dispositivo. No necesita cuenta ni nombre.",
      "Haga cada actividad en orden. Sus respuestas se quedan en su dispositivo.",
      "Al final verá un código corto. Si su docente le dio un número o letras, escríbalos primero en el cuadro. Nunca escriba su nombre.",
      "Anote el código o cópielo y entréguelo a su docente.",
    ],
    count: (n) => `${n} ${n === 1 ? "actividad" : "actividades"} en este conjunto`,
    note: "El código es un recibo que detecta errores al escribir. No es un secreto y no puede probar quién hizo el trabajo. No tiene nombre ni respuestas, solo qué actividades terminó y un resultado aproximado de cada una.",
    link: "Enlace",
    draft:
      "Traducción preliminar hecha por máquina; todavía sin revisión de un hablante de español.",
  },
});

const CSS = `body{font:16px/1.45 Verdana,Arial,sans-serif;margin:0;padding:.5in;color:#111}
section{border:2px solid #111;border-radius:8px;padding:.18in .25in;margin:0 0 .22in;break-inside:avoid}
h1{font-size:20px;margin:0 0 .08in}h2{font-size:14px;margin:0 0 .12in;font-weight:400}
ol{margin:0 0 .1in;padding-left:1.3em}li{margin:0 0 .06in}p{margin:.06in 0}
.link{font:600 15px/1.35 Consolas,Menlo,monospace;word-break:break-all;border:1px dashed #111;padding:.08in;margin:.1in 0}
.note{font-size:13px}.fine{font-size:11px}`;

function half(lang, { link, label, count }) {
  const t = CARD_TEXT[lang];
  return `<section lang="${lang}"><h1>${esc(t.title)}</h1>
<h2>${label ? `${esc(label)} · ` : ""}${esc(t.count(count))}</h2>
<ol>${t.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
<p class="link"><span>${esc(t.link)}:</span> ${esc(link)}</p>
<p class="note">${esc(t.note)}</p>${t.draft ? `<p class="fine">${esc(t.draft)}</p>` : ""}</section>`;
}

/** @param {{ link: string, label?: string, count: number }} set */
export function instructionsCard(set) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(CARD_TEXT.en.title)}</title><style>${CSS}</style></head><body>${half("en", set)}${half("es", set)}</body></html>`;
}
