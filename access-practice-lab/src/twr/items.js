// TWR: one practice question at a time. renderItem() draws the question, check() grades it and returns the
// verdict. Controls are native radios, checkboxes and selects (keyboard and screen-reader ready), and every wrong
// answer is named: nothing marks the unpicked right answer until the learner has tried twice (the "reveal").
import { html, icon, raw } from "../util.js";
import { seededOrder } from "../prep/model.js";
import { blanksHTML, checkBtn, choicesHTML, hearPairHTML, resultHTML } from "../prep/ui.js";
import { buildText, checkBoxes, checkBuild, checkOrder } from "./model.js";
import { builtXrayHTML } from "./xray-ui.js";

const IGN = raw("data-nsr-ignore");
export const itemKey = (n) => `i${n}`;

/** What the Hear button reads: the sentence being worked on, else the instruction. */
export const sayText = (it) => it.say || it.text || it.prompt;

function pickHTML(I, it, k, st, res) {
  const picked = new Set(st.answers[k] || []);
  const locked = res?.ok;
  return html`<fieldset class="prep-q">
    <legend>${it.prompt}</legend>
    <div class="choices twr-picks">
      ${it.options.map((o, i) => {
        const on = picked.has(o.id);
        const wrong = res && !res.ok && res.wrong?.some((w) => w.id === o.id);
        const state = res
          ? on
            ? o.right
              ? "is-right"
              : "is-wrong"
            : res.reveal && o.right
              ? "is-answer"
              : ""
          : "";
        return html`<label class="choice ${on ? "is-on" : ""} ${state} ${wrong ? "is-wrong" : ""}">
          <input
            type="checkbox"
            value="${o.id}"
            data-prep-box="${k}"
            ${on ? raw("checked") : ""}
            ${locked ? raw("disabled") : ""}
            ${IGN}
          />
          <span class="choice-letter" aria-hidden="true">${String.fromCharCode(65 + i)}</span
          ><span class="opt-text">${o.text}</span>
        </label>`;
      })}
    </div>
  </fieldset>`;
}

/** Order items: tap the lines in order to build the paragraph; tap a placed line to send it back. Buttons only, so
 *  keyboard and touch work the same. Picks are { lineIndex: position }, the shape checkOrder() grades. */
function orderHTML(I, it, k, st, seed, res) {
  const picks = st.answers[k] || {};
  const locked = res?.ok;
  const placed = it.lines.map((_, pos) => {
    const i = Object.keys(picks).find((x) => Number(picks[x]) === pos + 1);
    return i === undefined ? null : Number(i);
  });
  const pool = seededOrder(
    it.lines.map((text, i) => ({ text, i })),
    seed,
  ).filter(({ i }) => !picks[i]);
  const next = placed.indexOf(null) + 1;
  return html`<fieldset class="prep-q twr-order twr-build" data-twr-order="${k}">
    <legend>${it.prompt}</legend>
    <p class="twr-build-help">
      ${icon("info")}
      ${I.T("Tap the sentences in order. To take one back, tap it again.", "Toca las oraciones en orden. Para quitar una, tócala otra vez.")}
    </p>
    <ol class="twr-build-slots" aria-label="${I.S("Your order", "Tu orden")}">
      ${placed.map((i, pos) => {
        if (i === null)
          return html`<li class="twr-build-slot is-empty">
            <span class="twr-build-n" aria-hidden="true">${pos + 1}</span>
            <span class="twr-build-empty">${pos + 1 === next ? I.T("Tap a sentence below", "Toca una oración abajo") : I.T("Empty", "Vacío")}</span>
          </li>`;
        const ok = res?.slots?.[i];
        return html`<li class="twr-build-slot ${res ? (ok ? "is-right" : "is-wrong") : ""}">
          <button
            type="button"
            class="twr-build-line"
            data-prep-act="order-unplace"
            data-key="${k}"
            data-line="${i}"
            ${locked ? raw("disabled") : ""}
            aria-label="${I.S(`Place ${pos + 1}: ${it.lines[i]}. Tap to take it back.`, `Lugar ${pos + 1}: ${it.lines[i]}. Toca para quitarla.`)}"
          >
            <span class="twr-build-n" aria-hidden="true">${pos + 1}</span>
            <span class="twr-build-text" lang="en">${it.lines[i]}</span>
            ${res ? html`<span class="twr-build-mark">${icon(ok ? "check" : "retry")}<span class="visually-hidden">${ok ? I.T("right place", "lugar correcto") : I.T("move this one", "mueve esta")}</span></span>` : locked ? "" : html`<span class="twr-build-undo" aria-hidden="true">${icon("replay")}</span>`}
          </button>
        </li>`;
      })}
    </ol>
    ${
      pool.length
        ? html`<div class="twr-build-pool" role="group" aria-label="${I.S("Sentences to put in order", "Oraciones para poner en orden")}">
            ${pool.map(
              ({ text, i }) => html`<button
                type="button"
                class="twr-build-card"
                data-prep-act="order-place"
                data-key="${k}"
                data-line="${i}"
                aria-label="${I.S(`Place as number ${next}: ${text}`, `Colocar como número ${next}: ${text}`)}"
              >
                <span class="twr-build-plus" aria-hidden="true">${next}</span>
                <span class="twr-build-text" lang="en">${text}</span>
              </button>`,
            )}
          </div>`
        : ""
    }
  </fieldset>`;
}

/** Place a line at the first empty position, or take it back. Returns the new picks. Pure, for the player and tests. */
export function placeLine(picks = {}, line, total) {
  const out = { ...picks };
  if (out[line]) {
    delete out[line];
    return out;
  }
  const used = new Set(Object.values(out).map(Number));
  for (let pos = 1; pos <= total; pos++)
    if (!used.has(pos)) {
      out[line] = pos;
      break;
    }
  return out;
}

/** A choice stem left open for its ending ("The ice melted because"): the ending snaps into a slot in the sentence. */
const OPEN_STEM = /\b(?:because|but|so|when|after|before|although|while|since|unless|until|if)\s*$/i;
export const isOpenStem = (it) => it.kind === "choice" && Boolean(it.text) && OPEN_STEM.test(it.text.trim());

/** The finished sentence a correct answer makes, for the X-ray after "Correct!": a stem plus its ending, the built
 *  sentence of a blanks item, or a right choice that is itself a full sentence. Null when there is none. */
export function finishedSentence(it) {
  if (it.kind === "blanks") return buildText(it.parts).trim();
  if (it.kind !== "choice") return null;
  const right = it.options.find((o) => o.id === it.answer)?.text || "";
  if (isOpenStem(it)) return `${it.text.trim()} ${right.trim()}`;
  return right.split(/\s+/).length >= 5 && /[.!?]["')]?$/.test(right.trim()) ? right.trim() : null;
}

function stemHTML(I, it, k, st, res) {
  const pick = it.options.find((o) => o.id === st.answers[k]);
  const state = res ? (res.ok ? "is-right" : "is-wrong") : pick ? "is-filled" : "";
  const said = pick ? `${it.text.trim()} ${pick.text.trim()}` : it.text;
  return html`<blockquote class="twr-text twr-stem">
    <p lang="en">
      ${it.text.trim()}
      <span class="twr-slot ${state}"
        >${pick ? pick.text : html`<span class="twr-slot-empty">${I.T("pick an ending", "elige un final")}</span>`}</span
      >
    </p>
    ${hearPairHTML(I, said)}
  </blockquote>`;
}

const ready = (it, st, k) => {
  const a = st.answers[k];
  if (it.kind === "choice") return Boolean(a);
  if (it.kind === "pick") return Array.isArray(a) && a.length > 0;
  if (it.kind === "blanks") return it.parts.every((p, i) => typeof p === "string" || a?.[i]);
  return it.lines.every((_, i) => a?.[i]);
};

function resultFor(I, it, res) {
  if (res.ok) return resultHTML(I, { ok: true, lead: I.T(it.why, it.whyEs || it.why) });
  const teach = I.T(it.why, it.whyEs || it.why);
  const answer =
    it.kind === "blanks"
      ? html`<p class="twr-answer">
          ${I.T("The sentence:", "La oración:")} <strong>${buildText(it.parts)}</strong>
        </p>`
      : it.kind === "order"
        ? html`<ol class="twr-answer">
            ${it.lines.map((l) => html`<li>${l}</li>`)}
          </ol>`
        : "";
  const lead =
    it.kind === "pick" || it.kind === "order"
      ? I.T(
          `${res.right ?? 0} of ${res.total ?? it.options?.length ?? it.lines.length} are right so far. Look again.`,
          `${res.right ?? 0} de ${res.total ?? it.options?.length ?? it.lines.length} están bien. Mira otra vez.`,
        )
      : I.T(
          "Not yet. Look at the clue words. Then try again.",
          "Todavía no. Mira las palabras clave. Luego inténtalo otra vez.",
        );
  return resultHTML(I, {
    ok: false,
    lead: res.reveal ? I.T("Here is how it works.", "Así funciona.") : lead,
    more: res.reveal
      ? html`${answer}
          <p>${teach}</p>`
      : "",
    moreLabel: I.T("Show me", "Muéstrame"),
  });
}

/** One question: the instruction, the text it is about, the controls, the check button and the verdict. */
/** "From lesson: …" on a unit set's question or writing task: the curriculum lesson the sentence comes from. */
export const lessonTagHTML = (I, lesson) =>
  lesson
    ? html`<p class="twr-from">
        <span class="twr-from-k">${I.T("From lesson", "De la lección")}</span>
        <span class="twr-from-t" lang="en">${lesson}</span>
      </p>`
    : "";

export function renderItem(I, set, n, st, early, slug = "") {
  const it = set.items[n];
  const k = itemKey(n);
  const res = st.checked?.[k];
  const done = res?.ok;
  const mode = res ? (res.reveal ? "reveal" : true) : false;
  const hearChoices =
    early && it.kind === "choice"
      ? html`<p>
          ${hearPairHTML(I, it.options.map((o, i) => `${String.fromCharCode(65 + i)}. ${o.text}`).join(". "), I.T("Hear the choices", "Escuchar las opciones"))}
        </p>`
      : "";
  let control;
  if (it.kind === "choice")
    control = choicesHTML(I, {
      name: k,
      label: it.prompt,
      options: it.options,
      picked: st.answers[k],
      answer: it.answer,
      checked: mode,
    });
  else if (it.kind === "blanks")
    control = html`<p class="prep-q-label">${it.prompt}</p>
      ${blanksHTML(I, { key: k, parts: it.parts, picks: st.answers[k] || {}, result: res })}`;
  else if (it.kind === "pick") control = pickHTML(I, it, k, st, res);
  else control = orderHTML(I, it, k, st, `${set.id}:${n}`, res);
  const built = done ? finishedSentence(it) : null;
  return html`<div class="twr-item" data-twr-kind="${it.kind}">
    ${lessonTagHTML(I, it.lesson)}
    ${
      isOpenStem(it)
        ? stemHTML(I, it, k, st, res)
        : it.text
        ? html`<blockquote class="twr-text">
            <p lang="en">${it.text}</p>
            ${hearPairHTML(I, sayText(it))}
          </blockquote>`
        : it.kind === "choice" || it.kind === "blanks"
          ? html`<p class="twr-hear">${hearPairHTML(I, it.say || it.prompt)}</p>`
          : ""
    }
    ${hearChoices} ${control}
    ${
      done
        ? ""
        : checkBtn(
            I,
            "check-item",
            ready(it, st, k),
            I.T("Check my answer", "Revisar mi respuesta"),
          )
    }
    ${res ? resultFor(I, it, res) : ""}
    ${built ? builtXrayHTML(I, slug, built, I.T("X-ray: how this sentence works", "Radiografía: cómo funciona esta oración")) : ""}
    ${
      done
        ? html`<p class="twr-next">
            <button type="button" class="btn btn-primary" data-prep-act="item-next">
              ${n === set.items.length - 1 ? I.T("Now write", "Ahora escribe") : I.T("Next question", "Siguiente pregunta")}
              ${icon("arrow-right")}
            </button>
          </p>`
        : ""
    }
  </div>`;
}

/** Grade one question. Returns the verdict to store; a second miss turns on the reveal. */
export function checkItem(it, st, k) {
  const a = st.answers[k];
  let res;
  if (it.kind === "choice") res = { ok: a === it.answer };
  else if (it.kind === "blanks") res = checkBuild(it.parts, a || {});
  else if (it.kind === "pick") {
    const r = checkBoxes(it.options, a || []);
    const total = it.options.filter((o) => o.right).length;
    res = { ok: r.ok, right: total - r.missed.length, total, wrong: r.wrong };
  } else res = checkOrder(it, a || {});
  st.tries ||= {};
  if (!res.ok) {
    st.tries[k] = (st.tries[k] || 0) + 1;
    res.reveal = st.tries[k] >= 2;
  }
  return res;
}

