// The working area of each scaffold tool. Which supports render depends only on the support condition:
//   modeled      worked model (different topic) + frame + bank
//   partial      frame + bank
//   minimal      one hint, only when asked
//   independent  nothing but the task
// Frames are the visible part labels and part colours; banks are connector jobs and word chips. In the
// independent condition every part looks the same (neutral "Part 1" blocks), so colour never leaks the frame.
// Each tool draws its own picture of the language: a sentence blueprint, a claim held up by evidence pillars,
// and an everyday → academic upgrade meter. Practice content is English; the chrome is English and Spanish.
import { EVIDENCE_CONNECTORS, MODELS, SENTENCE_CONNECTORS } from "../content/scaffold-items.js";
import { evidenceText, pieceFor, sentenceText } from "../lang/scaffold-check.js";
import { html, icon } from "../util.js";

export const showsFrame = (cond) => cond === "modeled" || cond === "partial";
export const showsModel = (cond) => cond === "modeled";

/** Role → colour family and icon for the sentence blueprint. Colour is always paired with a label and an icon. */
const ROLE = {
  subject: { tone: "read", icon: "user" },
  action: { tone: "listen", icon: "arrow-right" },
  detail: { tone: "write", icon: "clock" },
  connector: { tone: "speak", icon: "conversation" },
  expansion: { tone: "brand", icon: "growth" },
};
const roleOf = (role) => ROLE[role] || ROLE.expansion;
const MODEL_ROLES = ["subject", "action", "detail", "connector", "expansion"];

/** Build / Check / Done: where the learner is in this try. Shown as a three-stop track with words, not colour alone. */
export function stagesHTML(I, S) {
  const stage = S.finished ? 3 : S.result ? 2 : 1;
  const stops = [
    ["Build", "Construir"],
    ["Check", "Revisar"],
    ["Done", "Listo"],
  ];
  return html`<ol class="sc-stages" aria-label="${I.S("Your progress", "Tu progreso")}">
    ${stops.map(
      ([en, es], i) =>
        html`<li
          class="${i + 1 < stage ? "is-done" : i + 1 === stage ? "is-now" : ""}"
          ${i + 1 === stage ? 'aria-current="step"' : ""}
        >
          <span class="sc-stage-dot" aria-hidden="true"
            >${i + 1 < stage ? icon("check") : i + 1}</span
          >
          <span>${I.T(en, es)}</span>
        </li>`,
    )}
  </ol>`;
}

export function modelHTML(I, tool) {
  const m = MODELS[tool];
  const parts = tool === "sentence-architecture" ? m.text.split("|").map((x) => x.trim()) : null;
  return html`<aside class="sc-model" aria-labelledby="scModelTitle">
    <h3 id="scModelTitle">${icon("bulb")} ${I.T("Watch it done first", "Míralo hecho primero")}</h3>
    ${
      parts
        ? html`<p class="sc-model-blocks" lang="en">
            ${parts.map((p, i) => html`<span class="sc-block tone-${roleOf(MODEL_ROLES[i]).tone}">${p}</span>`)}
          </p>`
        : html`<p class="sc-model-text" lang="en">${m.text}</p>`
    }
    <ol class="sc-model-steps" lang="en">
      ${m.steps.map((x) => html`<li>${x}</li>`)}
    </ol>
  </aside>`;
}

export function hintHTML(I, S, item) {
  if (S.condition !== "minimal") return "";
  return S.supports.hint
    ? html`<p class="sc-hint" role="note">${icon("bulb")} <span lang="en">${item.hint}</span></p>`
    : html`<button type="button" class="btn ghost" data-sc-hint>
        ${icon("bulb")} ${I.T("Show one hint", "Mostrar una pista")}
      </button>`;
}

const byText = (a, b) => a.text.localeCompare(b.text);

export function sentenceHTML(I, S, item) {
  const frame = showsFrame(S.condition);
  const used = new Set(Object.values(S.placed));
  const text = sentenceText(item, S.placed);
  const filled = item.slots.filter((sl) => S.placed[sl.id]).length;
  const tileBtn = (p) =>
    html`<button
      type="button"
      class="sc-tile${used.has(p.id) ? " is-used" : ""}${p.role === "connector" ? " is-connector" : ""}"
      data-tile="${p.id}"
      aria-pressed="${S.selectedTile === p.id ? "true" : "false"}"
    >
      <span lang="en">${p.text}</span
      >${frame && p.role === "connector" ? html`<small>${SENTENCE_CONNECTORS[p.id]}</small>` : ""}
    </button>`;
  return html`<div class="sc-work sc-sentence">
    <section class="sc-board" aria-labelledby="scBoardTitle">
      <div class="sc-board-head">
        <h2 id="scBoardTitle" class="sc-board-title">
          ${icon("construction")} ${I.T("Sentence blueprint", "Plano de la oración")}
        </h2>
        <p class="sc-count" aria-live="polite">
          ${I.T(`${filled} of ${item.slots.length} parts placed`, `${filled} de ${item.slots.length} partes colocadas`)}
        </p>
      </div>
      <p class="sc-how">
        ${I.T("Tap a piece. Then tap where it goes. You can drag it too. Tap a piece again to take it back.", "Toca una pieza. Luego toca dónde va. También puedes arrastrarla. Toca una pieza otra vez para quitarla.")}
      </p>
      <ol
        class="sc-slots${frame ? " has-frame" : ""}"
        aria-label="${I.S("Sentence frame", "Marco de la oración")}"
      >
        ${item.slots.map((sl, i) => {
          const p = pieceFor(item, S.placed[sl.id]);
          const name = frame ? sl.label : I.S(`Part ${i + 1}`, `Parte ${i + 1}`);
          const flagged = S.result?.results?.[i] && !S.result.results[i].ok;
          const r = roleOf(sl.role);
          return html`<li>
            <button
              type="button"
              class="sc-slot${p ? " is-filled" : ""}${flagged ? " is-flagged" : ""}${frame ? ` tone-${r.tone}` : ""}"
              data-slot="${sl.id}"
              aria-label="${name}: ${p ? p.text : I.S("empty", "vacío")}${flagged ? I.S(" (check this part)", " (revisa esta parte)") : ""}"
            >
              ${
                frame
                  ? html`<span class="sc-slot-label" lang="en">${icon(r.icon)} ${sl.label}</span>`
                  : html`<span class="sc-slot-num" aria-hidden="true">${i + 1}</span>`
              }<span class="sc-slot-text" lang="en"
                >${p ? p.text : I.S("Tap to place", "Toca para colocar")}</span
              >
              ${flagged ? html`<span class="sc-flag" aria-hidden="true">${icon("alert")}</span>` : ""}
            </button>
          </li>`;
        })}
      </ol>
    <div class="sc-banks">
      <div>
        <h3 class="sc-sub">${I.T("Sentence pieces", "Piezas de la oración")}</h3>
        <div
          class="sc-bank"
          role="group"
          aria-label="${I.S("Sentence pieces", "Piezas de la oración")}"
        >
          ${[...item.tiles].sort(byText).map(tileBtn)}
        </div>
      </div>
      <div>
        <h3 class="sc-sub">${I.T("Connectors", "Conectores")}</h3>
        <div class="sc-bank" role="group" aria-label="${I.S("Connectors", "Conectores")}">
          ${Object.keys(SENTENCE_CONNECTORS).map((w) => tileBtn({ id: w, role: "connector", text: w }))}
        </div>
      </div>
    </div>
      <p class="sc-preview" aria-live="polite">
        <span class="sc-preview-label">${icon("writing")} ${I.T("My sentence", "Mi oración")}</span>
        <span class="sc-preview-text" lang="en"
          >${text || I.T("Your sentence grows here as you place pieces.", "Tu oración crece aquí mientras colocas piezas.")}</span
        >
      </p>
    </section>
    <button type="button" class="btn ghost small sc-clear" data-sc-clear>
      ${icon("retry")} ${I.T("Clear the sentence", "Borrar la oración")}
    </button>
  </div>`;
}

/** The claim as a roof held up by evidence pillars: one pillar per card the claim needs, plus any extra chosen. */
function pillarsHTML(I, item, chosen, flagged) {
  const count = Math.max(item.need, chosen.length);
  const pillars = Array.from({ length: count }, (_, i) => chosen[i] || null);
  return html`<figure class="sc-temple" aria-labelledby="scTempleCap">
    <div class="sc-roof">
      <span class="sc-roof-label">${I.T("Claim", "Afirmación")}</span>
      <p class="sc-roof-text" lang="en">${item.claim}</p>
    </div>
    <ol class="sc-pillars">
      ${pillars.map((c, i) =>
        c
          ? html`<li class="sc-pillar is-filled${flagged.has(c.id) ? " is-flagged" : ""}">
              <span class="sc-pillar-num" aria-hidden="true">${i + 1}</span>
              <span class="sc-pillar-text" lang="en">${c.text}</span>
              <span class="sc-order">
                <button
                  type="button"
                  class="btn small ghost"
                  data-card-up="${c.id}"
                  ${i === 0 ? "disabled" : ""}
                  aria-label="${I.S(`Move evidence ${i + 1} up`, `Subir la evidencia ${i + 1}`)}"
                >
                  ${icon("chevron-down", "flip")}
                </button>
                <button
                  type="button"
                  class="btn small ghost"
                  data-card-down="${c.id}"
                  ${i === chosen.length - 1 ? "disabled" : ""}
                  aria-label="${I.S(`Move evidence ${i + 1} down`, `Bajar la evidencia ${i + 1}`)}"
                >
                  ${icon("chevron-down")}
                </button>
              </span>
            </li>`
          : html`<li class="sc-pillar is-empty">
              <span class="sc-pillar-num" aria-hidden="true">${i + 1}</span>
              <span class="sc-pillar-text"
                >${I.T("Empty pillar: choose a card that holds up the claim", "Pilar vacío: elige una tarjeta que sostenga la afirmación")}</span
              >
            </li>`,
      )}
    </ol>
    <div class="sc-base" aria-hidden="true"></div>
    <figcaption id="scTempleCap" class="visually-hidden">
      ${I.T(`The claim is held up by ${chosen.length} evidence card${chosen.length === 1 ? "" : "s"}.`, `La afirmación está sostenida por ${chosen.length} tarjeta${chosen.length === 1 ? "" : "s"} de evidencia.`)}
    </figcaption>
  </figure>`;
}

const EVIDENCE_ICON = {
  "For example,": "pin",
  "The evidence shows that": "evidence",
  "However,": "retry",
  "Instead,": "x",
};

export function evidenceHTML(I, S, item) {
  const frame = showsFrame(S.condition);
  const chosen = S.ev.selected.map((id) => item.cards.find((c) => c.id === id)).filter(Boolean);
  const flagged = new Set(S.result?.unsupported || []);
  const paragraph = evidenceText(item, S.ev.selected, S.ev.connector);
  return html`<div class="sc-work sc-evidence">
    <section class="sc-board" aria-labelledby="scBoardTitle">
      <div class="sc-board-head">
        <h2 id="scBoardTitle" class="sc-board-title">
          ${icon("evidence")} ${I.T("Hold up the claim", "Sostén la afirmación")}
        </h2>
        <p class="sc-count" aria-live="polite">
          ${I.T(`${chosen.length} card${chosen.length === 1 ? "" : "s"} chosen`, `${chosen.length} tarjeta${chosen.length === 1 ? "" : "s"} elegida${chosen.length === 1 ? "" : "s"}`)}
        </p>
      </div>
      ${pillarsHTML(I, item, chosen, flagged)}
      ${
        frame
          ? html`<ol class="sc-outline" aria-label="${I.S("Paragraph frame", "Marco del párrafo")}">
              <li class="tone-brand">${I.T("Claim", "Afirmación")}</li>
              <li class="tone-speak">${I.T("Connector", "Conector")}</li>
              <li class="tone-listen">
                ${I.T(item.ordered ? "Evidence, first event" : "Evidence", item.ordered ? "Evidencia, primer suceso" : "Evidencia")}
              </li>
              <li class="tone-listen">
                ${I.T(item.ordered ? "More evidence, next event" : "More evidence", item.ordered ? "Más evidencia, siguiente suceso" : "Más evidencia")}
              </li>
            </ol>`
          : ""
      }
    </section>
    <section aria-labelledby="scCardsTitle">
      <h3 class="sc-sub" id="scCardsTitle">
        ${I.T("Evidence cards: does it prove the claim?", "Tarjetas de evidencia: ¿prueba la afirmación?")}
      </h3>
      <div class="sc-cards" role="group" aria-labelledby="scCardsTitle">
        ${item.cards.map((c) => {
          const on = S.ev.selected.includes(c.id);
          return html`<button
            type="button"
            class="sc-card${flagged.has(c.id) ? " is-flagged" : ""}"
            data-card="${c.id}"
            aria-pressed="${on ? "true" : "false"}"
          >
            <span class="sc-card-mark" aria-hidden="true">${icon(on ? "check" : "evidence")}</span>
            <span lang="en">${c.text}</span>
          </button>`;
        })}
      </div>
    </section>
    <fieldset class="sc-connector-set">
      <legend>
        ${I.T("Pick a connector to join the claim and the evidence", "Elige un conector para unir la afirmación y la evidencia")}
      </legend>
      <div class="sc-connector-grid">
        ${Object.keys(EVIDENCE_CONNECTORS).map(
          (p) =>
            html`<label class="sc-radio"
              ><input
                type="radio"
                name="sc-connector"
                value="${p}"
                ${S.ev.connector === p ? "checked" : ""}
              /><span class="sc-radio-face"
                ><span class="sc-radio-icon" aria-hidden="true"
                  >${icon(EVIDENCE_ICON[p] || "conversation")}</span
                ><span class="sc-radio-word" lang="en">${p}</span
                >${frame ? html`<small lang="en">${EVIDENCE_CONNECTORS[p]}</small>` : ""}</span
              ></label
            >`,
        )}
      </div>
    </fieldset>
    <div class="sc-paper" aria-live="polite">
      <p class="sc-paper-label">${icon("writing")} ${I.T("My paragraph", "Mi párrafo")}</p>
      <p class="sc-paper-text" lang="en">${paragraph}</p>
    </div>
  </div>`;
}

const UPGRADE_GOALS = {
  detail: ["Add a detail", "Agrega un detalle", "pin"],
  precision: ["Use a precise word", "Usa una palabra precisa", "search"],
  connector: ["Connect two ideas", "Conecta dos ideas", "conversation"],
};

/** The frame with its blanks drawn as blanks (never filled in). */
const frameHTML = (frame) =>
  html`${String(frame)
    .split(/_{2,}/)
    .map(
      (part, i, all) =>
        html`${part}${i < all.length - 1 ? html`<span class="sc-blank" role="img" aria-label="blank"></span>` : ""}`,
    )}`;

export function upgradeHTML(I, S, item) {
  const frame = showsFrame(S.condition);
  const res = S.result;
  const words = (S.text.match(/[A-Za-z0-9°']+/g) || []).length;
  const goals = Object.entries(UPGRADE_GOALS);
  const met = res ? Object.values(res.checks).filter(Boolean).length : 0;
  return html`<div class="sc-work sc-upgrade">
    <section class="sc-board" aria-labelledby="scBoardTitle">
      <div class="sc-board-head">
        <h2 id="scBoardTitle" class="sc-board-title">
          ${icon("growth")} ${I.T("Upgrade the sentence", "Mejora la oración")}
        </h2>
        <p class="sc-count">
          ${res ? I.T(`${met} of 3 upgrades`, `${met} de 3 mejoras`) : I.T("3 upgrades to make", "3 mejoras por hacer")}
        </p>
      </div>
      <div class="sc-upgrade-row">
        <div class="sc-before">
          <span class="sc-tag">${I.T("Everyday", "Cotidiano")}</span>
          <p lang="en">${item.informal}</p>
        </div>
        <span class="sc-arrow" aria-hidden="true">${icon("arrow-right")}</span>
        <ul class="sc-goals" aria-label="${I.S("Upgrades to make", "Mejoras por hacer")}">
          ${goals.map(([k, [en, es, ic]]) => {
            const state = res ? (res.checks[k] ? "is-ok" : "is-no") : "";
            return html`<li class="${state}">
              <span class="sc-goal-icon" aria-hidden="true"
                >${icon(res ? (res.checks[k] ? "check" : ic) : ic)}</span
              >
              <span>${I.T(en, es)}</span>
              ${res ? html`<span class="sc-goal-state">${res.checks[k] ? I.T("done", "hecho") : I.T("not yet", "todavía no")}</span>` : ""}
            </li>`;
          })}
        </ul>
      </div>
    </section>
    ${
      frame
        ? html`<div class="sc-frame">
              <span class="sc-tag">${I.T("Frame", "Marco")}</span>
              <p lang="en">${frameHTML(item.frame)}</p>
            </div>
            <div
              class="sc-chips"
              role="group"
              aria-label="${I.S("Word bank: tap a word to add it", "Banco de palabras: toca una palabra para agregarla")}"
            >
              <span class="sc-chips-label">${I.T("Word bank", "Banco de palabras")}</span>
              ${[...item.precision, ...item.connectors.slice(0, 3)].map(
                (w) =>
                  html`<button type="button" class="sc-word" data-sc-word="${w}" lang="en">
                    ${w}
                  </button>`,
              )}
            </div>`
        : ""
    }
    <div class="sc-write">
      <label class="sc-label" for="scText">${I.T("My revision", "Mi revisión")}</label>
      <textarea
        id="scText"
        class="sc-text"
        rows="4"
        lang="en"
        spellcheck="true"
        data-sc-text
        aria-describedby="scWords"
      >
${S.text}</textarea>
      <p class="sc-words fine" id="scWords" aria-live="polite">
        ${I.T(`${words} words · the everyday version has ${(item.informal.match(/[A-Za-z0-9°']+/g) || []).length}`, `${words} palabras · la versión cotidiana tiene ${(item.informal.match(/[A-Za-z0-9°']+/g) || []).length}`)}
      </p>
    </div>
    ${
      res
        ? html`<div class="sc-compare">
              <div>
                <h3>${I.T("Before", "Antes")}</h3>
                <p lang="en">${item.informal}</p>
              </div>
              <div class="is-after">
                <h3>${I.T("After", "Después")}</h3>
                <p lang="en">${S.checkedText}</p>
              </div>
            </div>
            ${S.pattern ? html`<p class="fine">${icon("detective")} ${I.T("Also check this pattern:", "Revisa también este patrón:")} <span lang="en">${S.pattern}</span></p>` : ""}`
        : ""
    }
    ${
      S.versions.length
        ? html`<details class="sc-history">
            <summary>
              ${I.T(`My revisions (${S.versions.length})`, `Mis revisiones (${S.versions.length})`)}
            </summary>
            <ol>
              ${S.versions.map((v) => html`<li><span lang="en">${v.text}</span></li>`)}
            </ol>
          </details>`
        : ""
    }
  </div>`;
}
