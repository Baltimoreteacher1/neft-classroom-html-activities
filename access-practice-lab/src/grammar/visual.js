// The picture-led grammar activities: choose the picture a sentence describes, and change the parts of a sentence while
// the picture changes with it. Same contract as activities.js: parse, draw, and a step function on a small state.
import { html, icon, raw } from "../util.js";
import { sceneSVG } from "./art.js";
import { en, hearHTML } from "./bits.js";
import {
  closeDash,
  makeIsRight,
  makePicture,
  makeSentence,
  parseMake,
  parseScene,
  plain,
  shuffled,
} from "./model.js";

function sceneHTML(I, p, st, o) {
  const keep = o.level === "l1_2" ? 2 : p.pics.length;
  const off = st.off || [];
  return html`<p class="gp-line" lang="en">${hearHTML(I, p.sentence)} ${closeDash(p.sentence)}</p>
    <div class="gp-scenes" style="--k:${keep}" role="group" aria-label="${I.S("Pictures", "Dibujos")}">
      ${shuffled(p.pics.slice(0, keep).map((_, i) => i), st.seed).map((i, n) => {
        const right = st.over && i === 0;
        const miss = off.includes(i);
        return html`<button type="button" class="gp-scene ${right ? "is-right" : miss ? "is-miss" : ""}" data-ga-scene="${i}" aria-label="${"ABC"[n]}: ${I.S(...p.pics[i].alt)}" ${st.over || miss ? raw("disabled") : ""}>
          ${raw(sceneSVG(p.pics[i].code))}
          <span class="gp-letter" aria-hidden="true">${right ? icon("check") : miss ? icon("close") : "ABC"[n]}</span>
        </button>`;
      })}
    </div>`;
}

// ── sentence maker ─────────────────────────────────────────────────────────
const selOf = (p, st) => st.sel || [...p.ok[0]];
const madeHTML = (I, p, made) => html`<ul class="gp-made">
    <li class="is-model"><b>${I.T("Example", "Ejemplo")}</b> ${hearHTML(I, makeSentence(p, p.ok[0]))} ${en(makeSentence(p, p.ok[0]))}</li>
    ${Array.from({ length: p.goal }, (_, n) => {
      const s = made[n] && makeSentence(p, [...made[n]].map(Number));
      return s
        ? html`<li>${icon("check")} ${hearHTML(I, s)} ${en(s)}</li>`
        : html`<li class="is-open">${I.T(`Your sentence ${n + 1}`, `Tu oración ${n + 1}`)}</li>`;
    })}
  </ul>`;
function makeHTML(I, p, st) {
  const made = st.made || [];
  if (st.over) return madeHTML(I, p, made);
  const sel = selOf(p, st);
  const art = makePicture(p, sel);
  return html`<div class="gp-maker">
      ${art ? html`<div class="gp-maker-pic">${raw(sceneSVG(art))}</div>` : ""}
      <p class="gp-maker-line" lang="en">${sel.map((i, k) => (p.slots[k][i] === "_" ? "" : html`<span>${plain(p.slots[k][i])}</span>`))}</p>
    </div>
    ${p.slots.map(
      (slot, k) => html`<div class="gp-chips" role="group" aria-label="${I.S(`Part ${k + 1}`, `Parte ${k + 1}`)}">
        ${slot.map((w, i) => html`<button type="button" class="gp-chip ${sel[k] === i ? "is-on" : ""}" data-ga-sel="${k}:${i}" aria-pressed="${sel[k] === i}" ${w === "_" ? "" : raw('lang="en"')}>${w === "_" ? I.T("nothing here", "nada aquí") : w}</button>`)}
      </div>`,
    )}
    <p class="gp-go"><button type="button" class="btn btn-primary" data-ga-check>${I.T("Check my sentence", "Revisar mi oración")}</button></p>
    ${madeHTML(I, p, made)}`;
}

export const VISUAL = {
  scene: {
    title: ["Which picture shows the sentence?", "¿Qué dibujo muestra la oración?"],
    how: () => ["Read or listen. Then tap the picture.", "Lee o escucha. Luego toca el dibujo."],
    parse: parseScene,
    draw: sceneHTML,
    say: (p) => p.sentence,
    hints: (I, p, rule) => [rule, I.T("Look at each picture. Say what you see.", "Mira cada dibujo. Di lo que ves."), I.T(...p.why)],
  },
  make: {
    title: ["Change the sentence", "Cambia la oración"],
    how: (p) => [
      `The sentence below is correct. Tap other parts to make ${p.goal === 1 ? "a new correct sentence" : `${p.goal} new correct sentences`}.`,
      `La oración de abajo es correcta. Toca otras partes para hacer ${p.goal === 1 ? "otra oración correcta" : `${p.goal} oraciones correctas nuevas`}.`,
    ],
    parse: parseMake,
    draw: makeHTML,
    say: () => "",
    hints: (I, p, rule) => [
      rule,
      I.T("Change one part. Then read the sentence out loud.", "Cambia una parte. Luego lee la oración en voz alta."),
      html`${I.T("This one works:", "Esta funciona:")} ${en(makeSentence(p, p.ok[1]))}`,
    ],
  },
};

/** One move. The caller turns a verdict into feedback; `why` and `next` replace the lesson's usual lines. */
export function visualAct(type, d, p, st) {
  if ("gaShow" in d) {
    if (type === "make") st.made = p.ok.slice(1, p.goal + 1).map((o) => o.join(""));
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
    st.sel = selOf(p, st).map((x, n) => (n === k ? i : x));
    return {};
  }
  if (type === "make" && "gaCheck" in d) {
    const sel = selOf(p, st);
    const key = sel.join("");
    const made = st.made || [];
    if (key === p.ok[0].join("")) return { say: ["That is our example. Change one part to make your own.", "Ese es nuestro ejemplo. Cambia una parte para hacer la tuya."] };
    if (!makeIsRight(p, sel)) return { verdict: "notyet", part: key, next: (I) => I.T("Change one part. Then check again.", "Cambia una parte. Luego revisa otra vez.") };
    if (made.includes(key)) return { say: ["You already made that one. Change a part.", "Ya hiciste esa. Cambia una parte."] };
    st.made = [...made, key];
    if (st.made.length === p.goal) return { verdict: "right", part: key, over: true };
    return { verdict: "right", part: key, say: ["That works! Now make a different one.", "¡Funciona! Ahora haz otra diferente."] };
  }
  return null;
}
