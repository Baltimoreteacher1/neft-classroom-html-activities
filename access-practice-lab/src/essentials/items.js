// English Essentials item screens: pure markup for one item and its transient UI state. The view owns state and
// events (src/views/essentials.js); this file only draws. Every control is a real <button> or form field, so the
// whole course works with a keyboard, a switch or a screen reader, and nothing needs dragging.
import { GUIDES } from "../content/essentials.js";
import { BASE, html, icon, raw } from "../util.js";
import { sentenceTiles, seeded, tileOrder, writingChecks } from "./engine.js";

/** A picture: emoji, a Visual Vocabulary drawing, or a scene. `alt` is the text alternative ("" = decorative). */
export function picHTML(pic, alt = "", cls = "") {
  if (!pic) return "";
  if (pic.startsWith("vv:"))
    return html`<img
      class="es-pic is-drawing ${cls}"
      src="${BASE}/pictures/visual-vocab/${pic.slice(3)}.svg"
      alt="${alt}"
      loading="lazy"
      decoding="async"
    />`;
  if (pic.startsWith("img:"))
    return html`<img
      class="es-pic is-scene ${cls}"
      src="${BASE}/pictures/${pic.slice(4)}"
      alt="${alt}"
      loading="lazy"
      decoding="async"
    />`;
  return alt
    ? html`<span class="es-pic is-emoji ${cls}" role="img" aria-label="${alt}">${pic}</span>`
    : html`<span class="es-pic is-emoji ${cls}" aria-hidden="true">${pic}</span>`;
}

const DIRECTIONS = {
  hear: ["Listen. Choose what you hear.", "Escucha. Elige lo que oyes."],
  pic: ["What is it? Choose the word.", "¿Qué es? Elige la palabra."],
  first: ["What letter does it start with?", "¿Con qué letra empieza?"],
  pairs: [
    "Match the pairs. Tap a card, then tap its partner.",
    "Une las parejas. Toca una tarjeta y luego su pareja.",
  ],
  frame: [
    "Choose the word that finishes the sentence.",
    "Elige la palabra que completa la oración.",
  ],
  label: [
    "Tap a word. Then tap its place in the picture.",
    "Toca una palabra. Luego toca su lugar en la imagen.",
  ],
  chunks: [
    "Build the word. Tap the pieces in order.",
    "Forma la palabra. Toca las partes en orden.",
  ],
  build: [
    "Build the sentence. Tap the words in order.",
    "Forma la oración. Toca las palabras en orden.",
  ],
  buildListen: [
    "Listen. Then build the sentence you hear.",
    "Escucha. Luego forma la oración que oyes.",
  ],
  card: ["Read the card. Answer the question.", "Lee la tarjeta. Responde la pregunta."],
  dialog: ["Listen. Choose the missing word.", "Escucha. Elige la palabra que falta."],
  dictate: ["Listen. Type what you hear.", "Escucha. Escribe lo que oyes."],
  speak: [
    "Look and listen. Then say your answer out loud.",
    "Mira y escucha. Luego di tu respuesta en voz alta.",
  ],
  write: ["Look at the picture. Write your sentences.", "Mira la imagen. Escribe tus oraciones."],
};

export function directionKey(item) {
  if (item.kind === "pic" && item.ask === "first") return "first";
  if (item.kind === "build" && item.listen) return "buildListen";
  return item.kind;
}
export const directionsOf = (item) => DIRECTIONS[directionKey(item)];

/** The words a screen reads aloud for its "Hear" button. */
export function spokenOf(item) {
  switch (item.kind) {
    case "hear":
    case "dictate":
      return item.say;
    case "chunks":
      return item.say || item.word;
    case "build":
      return item.listen ? item.sentence : "";
    case "dialog":
      return item.line.replace("___", "blank");
    case "frame":
      return `${item.before} blank ${item.after}`;
    case "card":
      return item.q;
    case "speak":
    case "write":
      return item.prompt;
    default:
      return "";
  }
}

const hearBtn = (I, text, { slow = false, big = false } = {}) =>
  text
    ? html`<button
        type="button"
        class="btn es-hear${big ? " is-big" : ""}"
        data-say="${text}"
        ${raw(slow ? 'data-say-rate="0.6"' : "")}
        aria-label="${slow ? I.S("Hear it slowly", "Escuchar despacio") : I.S("Hear it", "Escuchar")}"
      >
        ${icon("volume")}<span>${slow ? I.T("Slow", "Despacio") : I.T("Hear", "Escuchar")}</span>
      </button>`
    : "";

/** One answer button. `state`: "" | "right" | "out" (ruled out after a miss). */
function choiceBtn(I, i, inner, state) {
  return html`<button
    type="button"
    class="es-choice${state ? ` is-${state}` : ""}"
    data-es-choice="${i}"
    ${raw(state === "out" ? 'aria-disabled="true"' : "")}
    ${raw(state === "right" ? 'aria-pressed="true"' : "")}
  >
    ${inner}${state === "right" ? html`<span class="visually-hidden">${I.S(" (correct)", " (correcto)")}</span>` : ""}${state === "out" ? html`<span class="visually-hidden">${I.S(" (not this one)", " (esta no)")}</span>` : ""}
  </button>`;
}

function choicesHTML(I, item, ui, render) {
  const order = seeded(
    item.choices.map((c, i) => ({ c, i })),
    item.key,
    "choices",
  );
  return html`<div
    class="es-choices${item.show === "pic" ? " is-pictures" : ""}"
    role="group"
    aria-label="${I.S("Answer choices", "Opciones de respuesta")}"
  >
    ${order.map(({ c, i }) => choiceBtn(I, i, render(c), ui.solved && i === item.answer ? "right" : ui.out.includes(i) ? "out" : ""))}
  </div>`;
}

const word = (t) => html`<span lang="en">${t}</span>`;
const blankHTML = (ui, item) =>
  html`<span class="es-blank${ui.solved ? " is-filled" : ""}"
    >${ui.solved ? item.choices[item.answer] : raw("&nbsp;")}<span class="visually-hidden"
      >${ui.solved ? "" : "blank"}</span
    ></span
  >`;

function tilesHTML(I, item, ui, tiles, { joiner = "" } = {}) {
  const order = tileOrder(tiles, item.key);
  const placed = new Set(ui.sel);
  return html`<div class="es-build${joiner ? " is-sentence" : " is-word"}">
    <p class="es-answer-line" aria-live="polite" aria-label="${I.S("Your answer", "Tu respuesta")}">
      ${
        ui.sel.length
          ? ui.sel.map(
              (ti) =>
                html`<button
                  type="button"
                  class="es-tile is-placed"
                  data-es-unplace="${ti}"
                  ${raw(ui.solved ? "disabled" : "")}
                  aria-label="${I.S(`Remove ${tiles[ti]}`, `Quitar ${tiles[ti]}`)}"
                >
                  ${word(tiles[ti])}
                </button>`,
            )
          : html`<span class="es-answer-empty"
              >${I.T("Tap the pieces below", "Toca las partes de abajo")}</span
            >`
      }
    </p>
    <div class="es-tiles" role="group" aria-label="${I.S("Pieces", "Partes")}">
      ${order.map(({ t, i }) => html`<button type="button" class="es-tile" data-es-tile="${i}" ${raw(placed.has(i) || ui.solved ? 'disabled aria-hidden="true"' : "")}>${word(t)}</button>`)}
    </div>
    ${
      ui.solved
        ? ""
        : html`<div class="es-row">
            <button type="button" class="btn" data-es-clear ${raw(ui.sel.length ? "" : "disabled")}>
              ${icon("retry")} ${I.T("Start over", "Empezar de nuevo")}
            </button>
            <button
              type="button"
              class="btn btn-primary"
              data-es-check
              ${raw(ui.sel.length === tiles.length ? "" : "disabled")}
            >
              ${icon("check")} ${I.T("Check", "Revisar")}
            </button>
          </div>`
    }
  </div>`;
}

function pairsHTML(I, item, ui) {
  const left = seeded(
    item.pairs.map((p, i) => ({ t: p[0], i })),
    item.key,
    "L",
  );
  const right = seeded(
    item.pairs.map((p, i) => ({ t: p[1], i })),
    item.key,
    "R",
  );
  const side = (list, s) =>
    list.map(({ t, i }) => {
      const done = ui.matched.includes(i);
      const picked = ui.first?.side === s && ui.first.i === i;
      const emoji = /\p{Extended_Pictographic}/u.test(t);
      return html`<button
        type="button"
        class="es-pair${done ? " is-done" : ""}${picked ? " is-picked" : ""}"
        data-es-pair="${s}:${i}"
        aria-pressed="${picked ? "true" : "false"}"
        ${raw(done ? "disabled" : "")}
      >
        ${emoji ? picHTML(t, item.pairs[i][1]) : word(t)}${done ? html`<span class="visually-hidden">${I.S(" (matched)", " (unida)")}</span>` : ""}
      </button>`;
    });
  return html`<div class="es-pairs">
    <div class="es-pair-col" role="group" aria-label="${I.S("First cards", "Primeras tarjetas")}">
      ${side(left, "L")}
    </div>
    <div class="es-pair-col" role="group" aria-label="${I.S("Partner cards", "Tarjetas pareja")}">
      ${side(right, "R")}
    </div>
  </div>`;
}

function labelHTML(I, item, ui) {
  const bank = seeded(
    item.spots.map((s, i) => ({ w: s.word, i })),
    item.key,
    "bank",
  );
  return html`<div class="es-label">
    <div class="es-scene">
      ${picHTML(item.scene, item.alt)}
      ${item.spots.map((s, i) => {
        const done = ui.matched.includes(i);
        return html`<button
          type="button"
          class="es-spot${done ? " is-done" : ""}"
          style="left:${s.x}%;top:${s.y}%"
          data-es-spot="${i}"
          ${raw(done ? "disabled" : "")}
          aria-label="${done ? s.word : I.S(`Place ${i + 1}`, `Lugar ${i + 1}`)}"
        >
          ${done ? word(s.word) : html`<span aria-hidden="true">${i + 1}</span>`}
        </button>`;
      })}
    </div>
    <div class="es-tiles" role="group" aria-label="${I.S("Words", "Palabras")}">
      ${bank.map(({ w, i }) => html`<button type="button" class="es-tile${ui.word === i ? " is-picked" : ""}" data-es-word="${i}" aria-pressed="${ui.word === i ? "true" : "false"}" ${raw(ui.matched.includes(i) ? "disabled" : "")}>${word(w)}</button>`)}
    </div>
  </div>`;
}

function guideHTML(I, item, ui) {
  const g = GUIDES[item.who] || GUIDES.diaz;
  const [a, b] = item.line.split("___");
  return html`<div class="es-dialog">
    <figure class="es-guide">
      ${picHTML(g.pic, "")}
      <figcaption>${g.name}</figcaption>
    </figure>
    <div class="es-bubble" lang="en">
      ${hearBtn(I, item.line.replace("___", ui.solved ? item.choices[item.answer] : "blank"))}
      <p>${a}${blankHTML(ui, item)}${b}</p>
    </div>
    ${ui.solved && item.reply ? html`<div class="es-bubble is-reply" lang="en">${hearBtn(I, item.reply)}<p>${item.reply}</p></div>` : ""}
  </div>`;
}

function speakHTML(I, item, ui, mic) {
  return html`<div class="es-speak">
    <figure class="es-stage-pic">${picHTML(item.pic, "")}</figure>
    <div class="es-bubble" lang="en">
      ${hearBtn(I, item.prompt)}
      <p>${item.prompt}</p>
    </div>
    ${item.frame ? html`<p class="es-frame-help"><strong>${I.T("You can say:", "Puedes decir:")}</strong> <span lang="en">${item.frame}</span></p>` : ""}
    <div class="es-row">
      ${
        mic.can
          ? mic.recording
            ? html`<button type="button" class="btn is-recording" data-es-stop>
                ${icon("stop")} ${I.T("Stop", "Detener")}
              </button>`
            : html`<button type="button" class="btn" data-es-record>
                ${icon("mic")}
                ${mic.has ? I.T("Record again", "Grabar otra vez") : I.T("Record my voice", "Grabar mi voz")}
              </button>`
          : ""
      }
      ${mic.has && !mic.recording ? html`<button type="button" class="btn" data-es-play>${icon("play")} ${I.T("Hear me", "Escucharme")}</button>` : ""}
      <button type="button" class="btn" data-say="${item.model}">
        ${icon("volume")} ${I.T("Hear an example", "Escuchar un ejemplo")}
      </button>
    </div>
    ${ui.showModel ? html`<p class="es-model" lang="en">${item.model}</p>` : ""}
    <p class="fine">
      ${I.T("Your voice stays on this device. We never send it.", "Tu voz se queda en este dispositivo. Nunca la enviamos.")}
    </p>
    ${ui.solved ? "" : html`<button type="button" class="btn btn-primary" data-es-said>${icon("check")} ${I.T("I said it", "Ya lo dije")}</button>`}
  </div>`;
}

function writeHTML(I, item, ui) {
  const c = ui.checked ? writingChecks(ui.text, item) : null;
  const row = (ok, en, es) =>
    html`<li class="${ok ? "is-ok" : "is-todo"}">
      ${icon(ok ? "check" : "bulb")}<span>${I.T(en, es)}</span>
    </li>`;
  return html`<div class="es-write">
    <figure class="es-stage-pic">${picHTML(item.pic, "")}</figure>
    <div class="es-bubble" lang="en">
      ${hearBtn(I, item.prompt)}
      <p>${item.prompt}</p>
    </div>
    ${
      item.frame
        ? html`<details class="es-frame-help">
            <summary>${I.T("Need help starting?", "¿Necesitas ayuda para empezar?")}</summary>
            <p lang="en">${item.frame}</p>
          </details>`
        : ""
    }
    <label class="es-write-box"
      ><span
        >${I.T(`Write ${item.min} sentences or more.`, `Escribe ${item.min} oraciones o más.`)}</span
      >
      <textarea
        data-es-text
        rows="5"
        lang="en"
        spellcheck="true"
        ${raw(ui.solved ? "readonly" : "")}
      >
${ui.text}</textarea>
    </label>
    ${
      c
        ? html`<ul
            class="es-checks"
            role="list"
            aria-label="${I.S("Check my writing list", "Lista para revisar mi escritura")}"
          >
            ${row(c.enough, `${c.count} of ${item.min} sentences`, `${c.count} de ${item.min} oraciones`)}
            ${row(c.capitals, "Each sentence starts with a capital letter.", "Cada oración empieza con mayúscula.")}
            ${row(c.endMarks, "Each sentence ends with . ! or ?", "Cada oración termina con . ! o ?")}
            ${c.iCapital ? "" : row(false, "Write I as a capital letter.", "Escribe I con mayúscula.")}
            ${item.words.length ? row(!c.missing.length, c.missing.length ? `Try to use: ${c.missing.join(", ")}` : "You used the key words.", c.missing.length ? `Trata de usar: ${c.missing.join(", ")}` : "Usaste las palabras clave.") : ""}
          </ul>`
        : ""
    }
    ${
      ui.solved
        ? ""
        : html`<div class="es-row">
            <button type="button" class="btn" data-es-check-writing>
              ${icon("bulb")} ${I.T("Check my writing", "Revisar mi escritura")}
            </button>
            ${c?.enough ? html`<button type="button" class="btn btn-primary" data-es-done-writing>${icon("check")} ${I.T("I am done", "Terminé")}</button>` : ""}
          </div>`
    }
  </div>`;
}

/** The middle of the screen for one item: stimulus, task and response together. */
export function itemBodyHTML(I, item, ui, mic) {
  switch (item.kind) {
    case "hear":
      return html`<div class="es-listen">
          ${hearBtn(I, item.say, { big: true })}${hearBtn(I, item.say, { slow: true })}
        </div>
        ${choicesHTML(I, item, ui, (c) => (item.show === "pic" ? html`${picHTML(c.pic, "")}<span class="es-choice-word">${word(c.word || c.t)}</span>` : html`<span class="es-choice-big">${word(c.t)}</span>`))}`;
    case "pic":
      return html`<figure class="es-stage-pic is-solo">
          ${picHTML(item.pic, I.S("Picture", "Imagen"))}
        </figure>
        ${choicesHTML(I, item, ui, (c) => word(c))}`;
    case "frame":
      return html`${item.pic ? html`<figure class="es-stage-pic">${picHTML(item.pic, "")}</figure>` : ""}
        <p class="es-sentence" lang="en">${item.before} ${blankHTML(ui, item)} ${item.after}</p>
        ${choicesHTML(I, item, ui, (c) => word(c))}`;
    case "card":
      return html`<div class="es-card-wrap">
          ${item.pic ? picHTML(item.pic, "", "is-avatar") : ""}
          <dl class="es-card" lang="en">
            ${item.card.map(
              ([k, v]) =>
                html`<div>
                  <dt>${k}</dt>
                  <dd>${v}</dd>
                </div>`,
            )}
          </dl>
        </div>
        <p class="es-question" lang="en">${hearBtn(I, item.q)} ${item.q}</p>
        ${choicesHTML(I, item, ui, (c) => word(c))}`;
    case "dialog":
      return html`${guideHTML(I, item, ui)}${choicesHTML(I, item, ui, (c) => word(c))}`;
    case "pairs":
      return pairsHTML(I, item, ui);
    case "label":
      return labelHTML(I, item, ui);
    case "chunks":
      return html`<div class="es-word-head">
          ${item.pic ? picHTML(item.pic, "") : ""}${hearBtn(I, item.say || item.word)}
        </div>
        ${tilesHTML(I, item, ui, item.tiles)}`;
    case "build":
      return html`<div class="es-word-head">
          ${item.pic ? picHTML(item.pic, "") : ""}${item.listen ? html`${hearBtn(I, item.sentence, { big: true })}${hearBtn(I, item.sentence, { slow: true })}` : ""}
        </div>
        ${tilesHTML(I, item, ui, sentenceTiles(item.sentence), { joiner: " " })}`;
    case "dictate":
      return html`<div class="es-listen">
          ${hearBtn(I, item.say, { big: true })}${hearBtn(I, item.say, { slow: true })}
        </div>
        <form class="es-dictate" data-es-dictate>
          <label
            ><span class="visually-hidden"
              >${I.S("Type what you hear", "Escribe lo que oyes")}</span
            >
            <input
              type="text"
              data-es-typed
              lang="en"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              value="${ui.text}"
              ${raw(ui.solved ? "readonly" : "")}
          /></label>
          ${ui.solved ? "" : html`<button type="submit" class="btn btn-primary">${icon("check")} ${I.T("Check", "Revisar")}</button>`}
        </form>`;
    case "speak":
      return speakHTML(I, item, ui, mic);
    case "write":
      return writeHTML(I, item, ui);
    default:
      return "";
  }
}
