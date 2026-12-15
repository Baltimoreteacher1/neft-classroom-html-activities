// The picture-led grammar activities: choose the picture a sentence describes, make sentences from moving parts, and
// color the words by their job. Same contract as activities.js: parse, draw, and a step function on a small state.
import { html, icon, raw } from "../util.js";
import { en, hearHTML } from "./bits.js";
import {
  closeDash,
  makeIsRight,
  makePicture,
  makeSentence,
  parseMake,
  parsePaint,
  parseScene,
  plain,
  ROLES,
  shuffled,
} from "./model.js";

const ROLE_HELP = {
  n: ["A noun names a person, a place, a thing or an idea.", "Un sustantivo nombra una persona, un lugar, una cosa o una idea."],
  v: ["A verb tells the action, or links the subject to more information.", "Un verbo dice la acción o une el sujeto con más información."],
  a: ["An adjective describes a noun.", "Un adjetivo describe un sustantivo."],
  d: ["An adverb tells how, when or where.", "Un adverbio dice cómo, cuándo o dónde."],
  r: ["A pronoun takes the place of a noun.", "Un pronombre reemplaza un sustantivo."],
  p: ["This phrase starts with a word such as in, on or by.", "Esta frase empieza con una palabra como “in”, “on” o “by”."],
  j: ["A joining word connects words or ideas.", "Una palabra que une conecta palabras o ideas."],
  s: ["The subject is who or what the sentence is about.", "El sujeto es de quién o de qué trata la oración."],
  c: ["A clause has its own subject and verb.", "Una cláusula tiene su propio sujeto y verbo."],
  m: ["A detail adds extra information.", "Un detalle añade información."],
};

// ── pictures ───────────────────────────────────────────────────────────────
const pictureHTML = (pic) =>
  html`<span class="gp-scn is-${pic.bg}" style="--n:${pic.n};--rows:${pic.rows.length}" aria-hidden="true">
    ${pic.rows.map((row) => html`<span class="gp-scn-row">${row.map((x) => (x.tag ? html`<span class="gp-scn-tag">${x.t}</span>` : html`<span>${x.t}</span>`))}</span>`)}
  </span>`;

function sceneHTML(I, p, st, o) {
  const keep = o.level === "l1_2" ? 2 : p.pics.length;
  const off = st.off || [];
  return html`<p class="gp-line" lang="en">${hearHTML(I, p.sentence)} ${closeDash(p.sentence)}</p>
    <div class="gp-scenes" style="--k:${keep}" role="group" aria-label="${I.S("Pictures", "Dibujos")}">
      ${shuffled(p.pics.slice(0, keep).map((_, i) => i), st.seed).map((i, n) => {
        const right = st.over && i === 0;
        const miss = off.includes(i);
        return html`<button type="button" class="gp-scene ${right ? "is-right" : miss ? "is-miss" : ""}" data-ga-scene="${i}" aria-label="${"ABC"[n]}: ${I.S(...p.pics[i].alt)}" ${st.over || miss ? raw("disabled") : ""}>
          ${pictureHTML(p.pics[i])}
          <span class="gp-letter" aria-hidden="true">${right ? icon("check") : miss ? icon("close") : "ABC"[n]}</span>
        </button>`;
      })}
    </div>`;
}

// ── sentence maker ─────────────────────────────────────────────────────────
const selOf = (p, st) => p.slots.map((_, k) => st.sel?.[k] ?? null);
const dotsHTML = (I, p, made) =>
  html`<p class="gp-made-n"><span aria-hidden="true">${p.ok.slice(0, p.goal).map((_, i) => html`<i class="${i < made.length ? "is-on" : ""}"></i>`)}</span> ${I.T(`${made.length} of ${p.goal} sentences made`, `${made.length} de ${p.goal} oraciones hechas`)}</p>`;
const madeHTML = (I, p, made) =>
  made.length
    ? html`<ul class="gp-made" aria-label="${I.S("Sentences you made", "Oraciones que hiciste")}">
        ${made.map((key) => {
          const sel = [...key].map(Number);
          return html`<li>${hearHTML(I, makeSentence(p, sel))} ${en(makeSentence(p, sel))} <span aria-hidden="true">${makePicture(p, sel).join("")}</span></li>`;
        })}
      </ul>`
    : "";
function makeHTML(I, p, st) {
  const sel = selOf(p, st);
  const made = st.made || [];
  if (st.over) return html`${dotsHTML(I, p, made)}${madeHTML(I, p, made)}`;
  const pics = makePicture(p, sel);
  return html`<div class="gp-maker">
      <p class="gp-maker-pic" aria-hidden="true">${pics.length ? pics.map((x) => html`<span>${x}</span>`) : html`<span class="is-empty">💭</span>`}</p>
      <p class="gp-maker-line" lang="en">
        ${sel.map((i, k) => (i == null ? html`<span class="gp-slot"><span class="visually-hidden">${I.S("blank", "espacio en blanco")}</span></span>` : p.slots[k][i] === "_" ? "" : html`<span>${plain(p.slots[k][i])}</span>`))}
      </p>
    </div>
    ${p.slots.map(
      (slot, k) => html`<div class="gp-chips" role="group" aria-label="${I.S(`Part ${k + 1}`, `Parte ${k + 1}`)}">
        <span class="gp-letter" aria-hidden="true">${k + 1}</span>
        ${slot.map((w, i) => html`<button type="button" class="gp-chip ${sel[k] === i ? "is-on" : ""}" data-ga-sel="${k}:${i}" aria-pressed="${sel[k] === i}" ${w === "_" ? "" : raw('lang="en"')}>${w === "_" ? I.T("nothing here", "nada aquí") : w}</button>`)}
      </div>`,
    )}
    <p class="gp-go"><button type="button" class="btn btn-primary" data-ga-check ${sel.includes(null) ? raw("disabled") : ""}>${I.T("Check my sentence", "Revisar mi oración")}</button></p>
    ${dotsHTML(I, p, made)}${madeHTML(I, p, made)}`;
}

// ── color the words ────────────────────────────────────────────────────────
/** Keep each role near its usual color, but never give two roles in one sentence the same one. */
const LIKES = { n: 0, s: 0, r: 3, v: 1, a: 2, m: 2, d: 3, c: 3, p: 4, j: 4 };
export function paintColors(roles) {
  const used = new Set();
  const out = {};
  for (const r of roles) {
    let c = LIKES[r] ?? 0;
    while (used.has(c)) c = (c + 1) % 5;
    used.add(c);
    out[r] = c;
  }
  return out;
}
function paintHTML(I, p, st) {
  const colors = paintColors(p.roles);
  const done = st.done || [];
  return html`${
    st.over
      ? ""
      : html`<div class="gp-brushes" role="group" aria-label="${I.S("Colors", "Colores")}">
          ${shuffled(p.roles, st.seed).map((r) => html`<button type="button" class="gp-brush is-c${colors[r]} ${st.brush === r ? "is-on" : ""}" data-ga-brush="${r}" data-drag="brush" aria-pressed="${st.brush === r}"><i aria-hidden="true"></i>${I.T(...ROLES[r])}</button>`)}
        </div>`
  }
    <p class="gp-line gp-paintline" lang="en">
      ${p.parts.map((x, i) => {
        if (!x.role) return html`<span class="${/^[.,!?;:—)”]/.test(x.t) ? "is-tight" : ""}">${x.t}</span>`;
        const on = done.includes(i);
        return html`<button type="button" class="gp-paint ${on ? `is-done is-c${colors[x.role]}` : ""}" data-ga-paint="${i}" ${on || st.over ? raw("disabled") : ""}><b>${x.t}</b><small>${on ? I.T(...ROLES[x.role]) : raw("&nbsp;")}</small></button>`;
      })}
    </p>`;
}

export const VISUAL = {
  scene: {
    title: ["Which picture?", "¿Qué dibujo?"],
    how: () => ["Read or hear the sentence. Tap the picture that matches.", "Lee o escucha la oración. Toca el dibujo que corresponde."],
    parse: parseScene,
    draw: sceneHTML,
    say: (p) => p.sentence,
    hints: (I, p, rule) => [rule, I.T("Look at each picture. Say what you see.", "Mira cada dibujo. Di lo que ves."), I.T(...p.why)],
  },
  make: {
    title: ["Sentence maker", "Máquina de oraciones"],
    how: (p) => [
      `Choose one part from each row. Make ${p.goal} different sentences that are correct.`,
      `Elige una parte de cada fila. Haz ${p.goal} oraciones diferentes que sean correctas.`,
    ],
    parse: parseMake,
    draw: makeHTML,
    say: () => "",
    hints: (I, p, rule) => [
      rule,
      I.T("Change one part at a time. Read it aloud.", "Cambia una parte a la vez. Léela en voz alta."),
      html`${I.T("This one works:", "Esta funciona:")} ${en(makeSentence(p, p.ok[0]))}`,
    ],
  },
  paint: {
    title: ["Color the words", "Colorea las palabras"],
    how: () => ["Pick a color. Then tap the words with that job.", "Elige un color. Luego toca las palabras que hacen ese trabajo."],
    parse: parsePaint,
    draw: paintHTML,
    say: (p) => p.text,
    hints: (I, p) => [
      I.T("Start with the verb. Ask: what happens?", "Empieza con el verbo. Pregunta: ¿qué pasa?"),
      html`<span class="gp-tolist">${p.roles.map((r) => html`<span>${I.T(...ROLE_HELP[r])}</span>`)}</span>`,
    ],
  },
};

/** One move. The caller turns a verdict into feedback; `why` and `next` replace the lesson's usual lines. */
export function visualAct(type, d, p, st) {
  if ("gaShow" in d) {
    if (type === "make") st.made = p.ok.slice(0, p.goal).map((o) => o.join(""));
    if (type === "paint") st.done = p.parts.flatMap((x, i) => (x.role ? [i] : []));
    return { verdict: "shown", over: true };
  }
  if (st.over) return null;
  if ("gaScene" in d) {
    const i = Number(d.gaScene);
    if (i === 0) return { verdict: "right", over: true };
    st.off = [...(st.off || []), i];
    return { verdict: "notyet", next: (I) => I.T("Read the sentence again. Tap another picture.", "Lee la oración otra vez. Toca otro dibujo.") };
  }
  if ("gaSel" in d) {
    const [k, i] = d.gaSel.split(":").map(Number);
    st.sel = selOf(p, st);
    st.sel[k] = i;
    return {};
  }
  if (type === "make" && "gaCheck" in d) {
    const sel = selOf(p, st);
    const key = sel.join("");
    const made = st.made || [];
    if (sel.includes(null)) return {};
    if (!makeIsRight(p, sel)) return { verdict: "notyet", part: key, next: (I) => I.T("Change one part and check again.", "Cambia una parte y revisa otra vez.") };
    if (made.includes(key)) return { say: ["You already made that one. Change a part.", "Ya hiciste esa. Cambia una parte."] };
    st.made = [...made, key];
    if (st.made.length === p.goal) return { verdict: "right", part: key, over: true };
    return { verdict: "right", part: key, say: ["That works! Now make a different one.", "¡Funciona! Ahora haz otra diferente."] };
  }
  if ("gaBrush" in d) {
    st.brush = d.gaBrush;
    return {};
  }
  if ("gaPaint" in d) {
    const i = Number(d.gaPaint);
    if (!st.brush) return { say: ["Pick a color first.", "Primero elige un color."] };
    const part = String(i);
    const brush = st.brush;
    if (p.parts[i].role !== brush)
      return { verdict: "notyet", part, why: (I) => I.T(...ROLE_HELP[brush]), next: (I) => I.T("Try other words, or pick another color.", "Prueba otras palabras o elige otro color.") };
    st.done = [...(st.done || []), i];
    if (st.done.length === p.need) return { verdict: "right", part, over: true };
    return { verdict: "right", part };
  }
  return null;
}
