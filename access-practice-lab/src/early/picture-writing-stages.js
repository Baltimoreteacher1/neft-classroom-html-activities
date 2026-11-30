// Stage bodies for Picture to Sentence (/early/picture-writing): the word bank, the picture questions, and the say,
// build, detail and write steps. Pure markup; src/early/picture-writing.js owns state and events.
import { dictationControlsHTML } from "../dictation-ui.js";
import { html, icon } from "../util.js";

export function bankHTML(task, I, { canAdd }) {
  return html`<section class="pw-bank" aria-labelledby="pwBankTitle">
    <h2 id="pwBankTitle">${I.T("Word bank", "Banco de palabras")}</h2>
    <ul class="pw-bank-list" role="list">
      ${task.bank.map(
        ([w, es, pic], i) =>
          html`<li class="pw-word">
            <button
              type="button"
              class="btn early-big pw-word-hear"
              data-pw-hear-word="${i}"
              aria-label="${I.S(`Hear the word ${w}`, `Escuchar la palabra ${w}`)}"
            >
              <span class="early-emoji" aria-hidden="true">${pic}</span> <span lang="en">${w}</span>
              ${I.spanish || I.bilingual ? html`<small class="fine" lang="es">${es}</small>` : ""}
            </button>
            ${
              canAdd
                ? html`<button
                    type="button"
                    class="btn small pw-word-add"
                    data-pw-add-word="${i}"
                    aria-label="${I.S(`Put ${w} in my writing`, `Poner ${w} en mi escritura`)}"
                  >
                    + ${I.T("Add", "Agregar")}
                  </button>`
                : ""
            }
          </li>`,
      )}
    </ul>
  </section>`;
}

/** The picture questions, each read aloud on a tap: used to rehearse (say) and to grow a sentence (expand). */
function asksHTML(task, I) {
  return html`<ul class="pw-asks" role="list">
    ${task.ask.map(
      ([, en, es], i) =>
        html`<li>
          <button type="button" class="btn pw-ask" data-pw-hear-ask="${i}">
            ${icon("volume")} ${I.T(en, es)}
          </button>
        </li>`,
    )}
  </ul>`;
}

export function sayHTML(task, work, I, flags) {
  return html`<div class="pw-say">
    <p>
      ${I.T("Say your idea out loud first. Talk about the picture with a grown-up or a friend, or by yourself.", "Primero di tu idea en voz alta. Habla del dibujo con un adulto o un amigo, o tú solo.")}
    </p>
    ${asksHTML(task, I)}
    <div class="pw-record">
      ${
        flags.canRecord
          ? html`<button
              type="button"
              class="btn early-big ${flags.recording ? "is-live" : ""}"
              data-pw-record
              aria-pressed="${flags.recording}"
            >
              ${icon(flags.recording ? "stop" : "speaking")}
              ${flags.recording ? I.T("Stop recording", "Parar la grabación") : I.T("Record my voice", "Grabar mi voz")}
            </button>`
          : ""
      }
      ${flags.takes.map(
        (t, i) =>
          html`<p class="pw-take">
            <span>${I.T(`My try ${i + 1}`, `Mi intento ${i + 1}`)}</span>
            <audio
              controls
              preload="metadata"
              src="${t.url}"
              aria-label="${I.S(`Play my try ${i + 1}`, `Escuchar mi intento ${i + 1}`)}"
            ></audio>
          </p>`,
      )}
      ${flags.micNote ? html`<p class="pw-note" role="status">${icon("info")} ${flags.micNote}</p>` : ""}
      <p class="fine">
        ${
          flags.canRecord
            ? I.T(
                "Recordings stay in this tab only. They are not saved or sent.",
                "Las grabaciones se quedan solo en esta pestaña. No se guardan ni se envían.",
              )
            : I.T(
                "This browser cannot record. Say it to a grown-up or a friend, or type your idea.",
                "Este navegador no puede grabar. Dilo a un adulto o a un amigo, o escribe tu idea.",
              )
        }
      </p>
    </div>
    <label class="pw-field-label" for="pwIdea"
      >${I.T("My idea (you can type it or use the talk button)", "Mi idea (puedes escribirla o usar el botón para hablar)")}</label
    >
    <div data-say-controls="pw-idea">
      ${dictationControlsHTML("pw-idea", I, { label: I.T("Talk: the words appear here", "Habla: las palabras aparecen aquí") })}
    </div>
    <p class="fine" data-say-preview="pw-idea" aria-live="polite"></p>
    <textarea id="pwIdea" class="pw-box" rows="2" data-pw-field="idea" lang="en">
${work.idea || ""}</textarea>
    <p class="early-actions">
      <button
        type="button"
        class="btn btn-primary early-big"
        data-pw-said
        aria-pressed="${Boolean(work.said)}"
      >
        ${icon("check")}
        ${work.said ? I.T("I said it out loud", "Lo dije en voz alta") : I.T("I said it out loud", "Lo dije en voz alta")}
      </button>
    </p>
  </div>`;
}

export function buildHTML(task, work, I) {
  const groups = [
    ["who", I.T("1. Who?", "1. ¿Quién?")],
    ["do", I.T("2. Does what?", "2. ¿Qué hace?")],
    ["what", I.T("3. What or where?", "3. ¿Qué o dónde?")],
  ];
  const strip = (work.built || []).map(([g, i]) => task.tiles?.[g]?.[i]).filter(Boolean);
  return html`<div class="pw-build">
    ${groups.map(
      ([g, label]) =>
        html`<fieldset class="early-sent-group">
          <legend>${label}</legend>
          <div class="early-sent-tiles">
            ${(task.tiles[g] || []).map(
              (tile, i) =>
                html`<button
                  type="button"
                  class="btn early-big early-sent-tile"
                  data-pw-tile="${g}:${i}"
                  lang="en"
                >
                  ${tile}
                </button>`,
            )}
          </div>
        </fieldset>`,
    )}
    <fieldset class="early-sent-group">
      <legend>${I.T("4. End mark", "4. Signo final")}</legend>
      <div class="early-sent-tiles">
        ${[
          [".", "period", "punto"],
          ["!", "exclamation mark", "signo de exclamación"],
          ["?", "question mark", "signo de pregunta"],
        ].map(
          ([m, en, es]) =>
            html`<button
              type="button"
              class="btn early-big pw-mark"
              data-pw-end="${m}"
              aria-pressed="${work.end === m}"
              aria-label="${I.S(en, es)}"
            >
              ${m}
            </button>`,
        )}
      </div>
    </fieldset>
    <h3 class="pw-strip-title">${I.T("My sentence", "Mi oración")}</h3>
    ${
      strip.length
        ? html`<ol
            class="pw-strip"
            aria-label="${I.S("My sentence, in order", "Mi oración, en orden")}"
          >
            ${strip.map(
              (tile, i) =>
                html`<li class="pw-strip-item">
                  <span lang="en">${tile}</span>
                  <button
                    type="button"
                    class="btn small"
                    data-pw-move="${i}:-1"
                    ${i === 0 ? "disabled" : ""}
                    aria-label="${I.S(`Move ${tile} earlier`, `Mover ${tile} antes`)}"
                  >
                    ${icon("arrow-left")}
                  </button>
                  <button
                    type="button"
                    class="btn small"
                    data-pw-move="${i}:1"
                    ${i === strip.length - 1 ? "disabled" : ""}
                    aria-label="${I.S(`Move ${tile} later`, `Mover ${tile} después`)}"
                  >
                    ${icon("arrow-right")}
                  </button>
                  <button
                    type="button"
                    class="btn small"
                    data-pw-unpick="${i}"
                    aria-label="${I.S(`Take out ${tile}`, `Quitar ${tile}`)}"
                  >
                    ${icon("close")}
                  </button>
                </li>`,
            )}
            ${work.end ? html`<li class="pw-strip-item"><span>${work.end}</span></li>` : ""}
          </ol>`
        : html`<p class="fine">
            ${I.T("Tap a tile to start your sentence.", "Toca una ficha para empezar tu oración.")}
          </p>`
    }
    <p class="early-actions">
      <button type="button" class="btn" data-pw-clear-built ${strip.length ? "" : "disabled"}>
        ${I.T("Start over", "Empezar de nuevo")}
      </button>
    </p>
  </div>`;
}

export function detailHTML(task, work, I) {
  const details = task.bank.filter((b) => b[3] === "detail");
  return html`<div class="pw-detail">
    <div
      class="early-sent-tiles"
      role="group"
      aria-label="${I.S("Label words", "Palabras para rotular")}"
    >
      ${details.map(
        ([w, , pic]) =>
          html`<button
            type="button"
            class="btn early-big early-sent-tile"
            data-pw-label="${w}"
            aria-pressed="${work.label === w}"
          >
            <span class="early-emoji" aria-hidden="true">${pic}</span> <span lang="en">${w}</span>
          </button>`,
      )}
    </div>
    <label class="pw-field-label" for="pwLabel">${I.T("My label", "Mi rótulo")}</label>
    <input
      id="pwLabel"
      class="pw-box"
      type="text"
      data-pw-field="label"
      value="${work.label || ""}"
      lang="en"
      autocomplete="off"
    />
  </div>`;
}

export function writeHTML(task, work, stage, I, prevText) {
  const support = work.support || 1;
  const frame = task.frames[String(support)]?.[stage.frame] || "";
  const box = work.text?.[stage.id] || "";
  return html`<div class="pw-write">
    ${stage.id === "expand" ? asksHTML(task, I) : ""}
    ${
      prevText
        ? html`<div class="pw-prev">
            <p class="fine">${I.T("What you wrote before", "Lo que escribiste antes")}</p>
            <p class="pw-prev-text" lang="en">${prevText}</p>
            ${
              support < 3 || stage.id !== "write"
                ? html`<button type="button" class="btn small" data-pw-use-prev>
                    ${I.T("Start from this", "Empezar con esto")}
                  </button>`
                : html`<p class="fine">
                    ${I.T("Copy it in your own handwriting or typing.", "Cópialo con tu letra o escribiéndolo.")}
                  </p>`
            }
          </div>`
        : ""
    }
    ${
      frame
        ? html`<p class="pw-frame">
            <span class="fine">${I.T("Sentence frame", "Marco de oración")}:</span>
            <span lang="en">${frame}</span>
            <button type="button" class="btn small" data-pw-use-frame>
              ${I.T("Use this frame", "Usar este marco")}
            </button>
          </p>`
        : ""
    }
    <label class="pw-field-label" for="pwText">${I.T("My writing", "Mi escritura")}</label>
    <div data-say-controls="pw-write">
      ${dictationControlsHTML("pw-write", I, { label: I.T("Say it: the words appear in the box", "Dilo: las palabras aparecen en la caja") })}
    </div>
    <p class="fine" data-say-preview="pw-write" aria-live="polite"></p>
    <textarea
      id="pwText"
      class="pw-box"
      rows="${task.band === "2-3" ? 7 : 4}"
      data-pw-field="text:${stage.id}"
      lang="en"
      spellcheck="false"
    >
${box}</textarea>
  </div>`;
}
