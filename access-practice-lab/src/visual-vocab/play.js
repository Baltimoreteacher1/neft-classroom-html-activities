// Visual Vocabulary: the five activities as screens. Each one is a function of (activity, progress, ui) → markup, and a
// click handler that changes `progress` (saved on this device: first try right or not, and eventually right) or `ui`
// (what is on screen right now). Tap, keyboard and (for sorting) drag all go through the same handlers.
// Nothing is timed. A wrong answer takes nothing away and prints no answer: the learner tries again, and the right
// answer is explained only after they find it.
import { announceFeedback, feedbackPanelHTML } from "../activity-kit.js";
import { html, icon, raw, BASE } from "../util.js";
import { gloss, showEs } from "../views/wordlab-common.js";
import { speakBtn } from "../views/studio-kit.js";
import { WORD_BY_ID, picturePath } from "./words.js";

const W = (id) => WORD_BY_ID[id];
export const progressOf = (st, key) => {
  st.vv ||= {};
  const p = (st.vv[key] ||= { first: {}, ok: {}, helped: [] });
  p.first ||= {};
  p.ok ||= {};
  p.helped ||= [];
  return p;
};
export const doneCount = (a, p) => a.items.filter((i) => p.ok[i.id]).length;
export const isDone = (a, p) => doneCount(a, p) === a.items.length;
export const firstTryCount = (a, p) => a.items.filter((i) => p.first[i.id] === 1).length;

export const picture = (id, cls = "vv-pic") =>
  html`<img
    class="${cls}"
    src="${BASE}/${picturePath(id)}"
    alt="${W(id).alt}"
    width="240"
    height="180"
    decoding="async"
  />`;
/** A picture that is already named by text beside it: the text carries the meaning, so the image adds none. */
export const decorative = (id, cls = "vv-pic") =>
  html`<img
    class="${cls}"
    src="${BASE}/${picturePath(id)}"
    alt=""
    width="240"
    height="180"
    decoding="async"
  />`;

const esLine = (I, level, id) => (showEs(I, level) ? gloss(I, level, W(id).es, "vv-es") : "");
const wordLabel = (I, level, id) =>
  html`<span class="vv-word">${W(id).en}</span>${esLine(I, level, id)}`;

/** The item the learner is on: the one on screen until they press Next, else the first not yet right. */
export function currentItem(a, p, ui) {
  const kept = ui.cur && a.items.find((i) => i.id === ui.cur);
  return kept || a.items.find((i) => !p.ok[i.id]) || null;
}
const position = (a, item) => a.items.findIndex((i) => i.id === item.id) + 1;

function hintHTML(I, a, item, ui) {
  const w = W(item.word);
  if (!w) return "";
  return ui.hint?.[item.id]
    ? html`<p class="vv-hint" role="note">
        ${icon("search")} <b>${I.T("Hint:", "Pista:")}</b> ${w.clue}
      </p>`
    : html`<button type="button" class="btn small" data-vv="hint">
        ${icon("search")} ${I.T("Hint", "Pista")}
      </button>`;
}

function stepFooter(I, a, p, item, ui, rightWhy) {
  const solved = Boolean(p.ok[item.id]);
  const last = a.items.every((i) => i.id === item.id || p.ok[i.id]);
  if (solved)
    return html`${feedbackPanelHTML(I, {
      status: "right",
      why: rightWhy,
      live: true,
      actions: html`<button type="button" class="btn btn-primary" data-vv="next">
        ${last ? I.T("Finish", "Terminar") : I.T("Next", "Siguiente")} ${icon("arrow-right")}
      </button>`,
    })}`;
  if (ui.wrong?.length)
    return feedbackPanelHTML(I, {
      status: "notyet",
      why: I.T(
        "That one does not fit. Look again and try another.",
        "Esa no encaja. Mira otra vez e inténtalo con otra.",
      ),
      live: true,
    });
  return "";
}

const optionAttrs = (ui, value) => (ui.wrong?.includes(value) ? "disabled" : "");

/* ------------------------------------------------------------------ match */

function match(I, a, p, item, ui) {
  const solved = Boolean(p.ok[item.id]);
  const mode = item.mode;
  const options = item.options.map((id, i) => {
    const cls = solved && id === item.answer ? "is-right" : ui.wrong?.includes(id) ? "is-try" : "";
    const dis = solved || ui.wrong?.includes(id) ? "disabled" : "";
    if (mode === "word")
      return html`<button
        type="button"
        class="wl-choice vv-opt ${cls}"
        data-vv="pick"
        data-i="${i}"
        ${raw(dis)}
      >
        <b>${W(id).en}</b>${esLine(I, a.level, id)}
      </button>`;
    return html`<button
      type="button"
      class="vv-opt vv-opt-pic ${cls}"
      data-vv="pick"
      data-i="${i}"
      ${raw(dis)}
    >
      ${picture(id)}
    </button>`;
  });
  return html`<div class="vv-stage ${mode === "word" ? "" : "is-clue"}">
      ${
        mode === "word"
          ? html`<div class="vv-hero">${picture(item.word, "vv-pic vv-pic-big")}</div>`
          : html`<p class="vv-clue">${item.stem} ${speakBtn(I, item.stem)}</p>`
      }
      <div
        class="vv-opts ${mode === "word" ? "" : "is-pics"}"
        role="group"
        aria-label="${I.S("Choose one", "Elige una")}"
      >
        ${options}
      </div>
    </div>
    ${solved ? "" : hintHTML(I, a, item, ui)}
    ${stepFooter(I, a, p, item, ui, I.T(`${item.explain}.`, `${item.explain}.`))}`;
}

/* ------------------------------------------------------------------ cloze */

function cloze(I, a, p, item, ui) {
  const solved = Boolean(p.ok[item.id]);
  const used = new Set(a.items.filter((i) => p.ok[i.id] && i.id !== item.id).map((i) => i.answer));
  const filled = solved
    ? html`<b class="vv-filled">${W(item.answer).en}</b>`
    : html`<span class="vv-blank" aria-label="${I.S("blank", "espacio")}">______</span>`;
  const bank = a.bank.map((id, i) => {
    const dis = solved || used.has(id) || ui.wrong?.includes(id);
    const cls = ui.wrong?.includes(id) ? "is-try" : used.has(id) ? "is-used" : "";
    return html`<button
      type="button"
      class="wl-choice vv-chip ${cls}"
      data-vv="pick"
      data-i="${i}"
      ${dis ? raw("disabled") : ""}
    >
      ${a.pictures ? decorative(id, "vv-pic vv-pic-chip") : ""}<b>${W(id).en}</b>${esLine(I, a.level, id)}
    </button>`;
  });
  return html`<div class="vv-stage">
      ${a.pictures ? html`<div class="vv-hero">${picture(item.word, "vv-pic vv-pic-big")}</div>` : ""}
      <p class="vv-sentence">
        ${item.before}${filled}${item.after} ${solved ? speakBtn(I, W(item.word).sentence) : ""}
      </p>
      <p class="fine" id="vv-bank-h">${I.T("Word bank", "Banco de palabras")}</p>
      <div class="vv-bank" role="group" aria-labelledby="vv-bank-h">${bank}</div>
    </div>
    ${solved ? "" : hintHTML(I, a, item, ui)}
    ${stepFooter(I, a, p, item, ui, I.T("Yes, that word fits the sentence.", "Sí, esa palabra encaja en la oración."))}`;
}

/* ------------------------------------------------------------------ read */

function readPassage(I, a) {
  const words = a.words.map((id) => W(id));
  const glossList = a.pictures
    ? html`<ul class="vv-strip" aria-label="${I.S("Words in the passage", "Palabras del texto")}">
        ${words.map((w) => html`<li>${decorative(w.id, "vv-pic vv-pic-chip")}<b>${w.en}</b>${esLine(I, a.level, w.id)}</li>`)}
      </ul>`
    : "";
  return html`<section class="vv-passage" aria-labelledby="vv-ph" tabindex="-1">
    <h2 id="vv-ph">
      ${a.passage.title}
      ${speakBtn(I, a.passage.paras.join(" "), I.S("Hear the passage", "Escuchar el texto"))}
    </h2>
    ${a.passage.paras.map((t) => html`<p>${t}</p>`)} ${glossList}
  </section>`;
}

function read(I, a, p, item, ui) {
  const solved = Boolean(p.ok[item.id]);
  const options = item.options.map((text, i) => {
    const cls =
      solved && text === item.answer ? "is-right" : ui.wrong?.includes(text) ? "is-try" : "";
    const dis = solved || ui.wrong?.includes(text) ? "disabled" : "";
    return html`<button
      type="button"
      class="wl-choice vv-opt ${cls}"
      data-vv="pick"
      data-i="${i}"
      ${raw(dis)}
    >
      ${text}
    </button>`;
  });
  return html`${readPassage(I, a)}
    <div class="vv-stage">
      <p class="vv-q" id="vv-q">${item.stem}</p>
      <div class="vv-opts" role="group" aria-labelledby="vv-q">${options}</div>
    </div>
    ${stepFooter(I, a, p, item, ui, item.explain)}`;
}

/* ------------------------------------------------------------------ build */

function placedTiles(item, ui) {
  const ids = ui.placed?.[item.id] || [];
  return ids.map((id) => item.tiles.find((t) => t.id === id)).filter(Boolean);
}

function build(I, a, p, item, ui) {
  const solved = Boolean(p.ok[item.id]);
  if (item.write) return buildWrite(I, a, p, item, ui, solved);
  const placed = placedTiles(item, ui);
  const usedIds = new Set(placed.map((t) => t.id));
  const row = solved ? item.answer : placed.map((t) => t.t);
  const tiles = item.tiles.map(
    (t) =>
      html`<button
        type="button"
        class="vv-tile"
        data-vv="tile"
        data-id="${t.id}"
        ${usedIds.has(t.id) || solved ? raw("disabled") : ""}
      >
        ${t.t}
      </button>`,
  );
  const actions = solved
    ? ""
    : html`<button
          type="button"
          class="btn small"
          data-vv="check"
          ${placed.length ? "" : raw("disabled")}
        >
          ${icon("check")} ${I.T("Check my sentence", "Revisar mi oración")}
        </button>
        <button
          type="button"
          class="btn small"
          data-vv="undo"
          ${placed.length ? "" : raw("disabled")}
        >
          ${I.T("Take back a word", "Quitar una palabra")}
        </button>
        <button
          type="button"
          class="btn small"
          data-vv="clear"
          ${placed.length ? "" : raw("disabled")}
        >
          ${I.T("Start over", "Empezar de nuevo")}
        </button>`;
  return html`<div class="vv-stage">
      <div class="vv-hero">${picture(item.word, "vv-pic vv-pic-big")}</div>
      <p class="vv-target">${wordLabel(I, a.level, item.word)} ${speakBtn(I, W(item.word).en)}</p>
      <p class="vv-built" aria-live="polite" aria-label="${I.S("Your sentence", "Tu oración")}">
        ${item.given.map((t) => html`<span class="vv-given">${t}</span>`)}${row.map((t) => html`<span class="vv-placed">${t}</span>`)}
        ${row.length || item.given.length ? "" : html`<span class="fine">${I.T("Tap the words in order.", "Toca las palabras en orden.")}</span>`}
      </p>
      <div class="vv-tiles" role="group" aria-label="${I.S("Words to use", "Palabras para usar")}">
        ${tiles}
      </div>
      <div class="row-actions">${actions}</div>
    </div>
    ${solved ? "" : hintHTML(I, a, item, ui)}
    ${stepFooter(I, a, p, item, ui, I.T(`Your sentence is built: “${W(item.word).sentence}”`, `Tu oración está armada: «${W(item.word).sentence}»`))}`;
}

function buildWrite(I, a, p, item, ui, solved) {
  const ticks = ui.checks?.[item.id] || [];
  const all = item.checks.every((_, i) => ticks.includes(i));
  return html`<div class="vv-stage">
      <div class="vv-hero">${picture(item.word, "vv-pic vv-pic-big")}</div>
      <p class="vv-target">${wordLabel(I, a.level, item.word)} ${speakBtn(I, W(item.word).en)}</p>
      <label class="field vv-write"
        ><span
          >${I.T(`Write a sentence with “${W(item.word).en}”.`, `Escribe una oración con «${W(item.word).en}».`)}</span
        >
        <textarea
          class="lp-control"
          rows="3"
          data-vv-text="${item.id}"
          ${solved ? raw("disabled") : ""}
          placeholder="${I.S(item.frame, item.frame)}"
        >
${ui.text?.[item.id] || ""}</textarea>
      </label>
      <p class="fine">
        ${I.T("Your sentence stays on this screen. It is not saved or sent anywhere.", "Tu oración se queda en esta pantalla. No se guarda ni se envía a ningún lugar.")}
      </p>
      <fieldset class="vv-checks" ${solved ? raw("disabled") : ""}>
        <legend>${I.T("Check your work", "Revisa tu trabajo")}</legend>
        ${item.checks.map(([en, es], i) => html`<label><input type="checkbox" data-vv="tick" data-i="${i}" ${ticks.includes(i) ? raw("checked") : ""} /> ${I.T(en, es)}</label>`)}
      </fieldset>
      ${solved ? "" : html`<button type="button" class="btn btn-primary" data-vv="done-write" ${all ? "" : raw("disabled")}>${icon("check")} ${I.T("I checked my sentence", "Revisé mi oración")}</button>`}
    </div>
    ${solved ? stepFooter(I, a, p, item, ui, I.T(`Here is one way to say it: “${item.explain}”`, `Una manera de decirlo: «${item.explain}»`)) : ""}`;
}

/* ------------------------------------------------------------------ sort */

function sortBoard(I, a, p, ui) {
  const bins = ui.sortBins || {};
  const lockedRight = (c) => Boolean(p.ok[c.id]);
  const chosenBin = (c) => (lockedRight(c) ? c.bin : bins[c.id] || "");
  const isPlaced = (c) => Boolean(chosenBin(c));
  const cards = a.items.filter((c) => !isPlaced(c));
  const allPlaced = cards.length === 0;
  const checked = Boolean(ui.sortChecked);
  const card = (c) => {
    const picked = ui.sel === c.id;
    return html`<li>
      <button
        type="button"
        class="vv-card ${picked ? "is-picked" : ""}"
        data-vv="card"
        data-id="${c.id}"
        data-drag="${c.id}"
        draggable="true"
        aria-pressed="${String(picked)}"
      >
        ${a.pictures ? decorative(c.word, "vv-pic vv-pic-card") : ""}<b>${W(c.word).en}</b>${esLine(I, a.level, c.word)}
      </button>
    </li>`;
  };
  const bin = (b) => {
    const inside = a.items.filter((c) => chosenBin(c) === b.id);
    return html`<section class="vv-bin" data-drop="${b.id}" aria-labelledby="vv-bin-${b.id}">
      <h3 id="vv-bin-${b.id}">${I.T(b.en, b.es)}</h3>
      <ul class="vv-binlist">
        ${inside.map((c) => {
          if (lockedRight(c)) {
            return html`<li class="vv-in is-right">
              ${icon("check")} <span>${W(c.word).en}</span>
              <span class="vv-in-tag">${I.T("Correct", "Correcto")}</span>
            </li>`;
          }
          const isWrong = checked && chosenBin(c) !== c.bin;
          return html`<li class="vv-in ${isWrong ? "is-wrong" : "is-pending"}">
            ${isWrong ? icon("retry") : ""}
            <span>${W(c.word).en}</span>
            ${isWrong ? html`<span class="vv-in-tag">${I.T("Incorrect", "Incorrecto")}</span>` : ""}
            <button
              type="button"
              class="vv-unplace"
              data-vv="unplace"
              data-id="${c.id}"
              aria-label="${I.S(`Move ${W(c.word).en} back to cards`, `Devolver ${W(c.word).en} a las tarjetas`)}"
            >
              ${I.T("Move", "Mover")}
            </button>
          </li>`;
        })}
      </ul>
      <button
        type="button"
        class="btn small"
        data-vv="bin"
        data-id="${b.id}"
        ${ui.sel ? "" : raw("disabled")}
      >
        ${I.T("Put the card here", "Poner la tarjeta aquí")}<span class="visually-hidden">
          ${I.T(b.en, b.es)}</span
        >
      </button>
    </section>`;
  };
  const shownHint =
    ui.sel && ui.hint?.[ui.sel] ? W(a.items.find((c) => c.id === ui.sel).word).clue : "";
  return html`<div class="vv-stage">
      <ul class="vv-cards" aria-label="${I.S("Cards to sort", "Tarjetas para clasificar")}">
        ${cards.map(card)}
      </ul>
      <p class="fine" role="status">
        ${ui.sel
          ? I.T(`“${W(a.items.find((c) => c.id === ui.sel).word).en}” is picked. Now choose its group.`, `«${W(a.items.find((c) => c.id === ui.sel).word).en}» está elegida. Ahora elige su grupo.`)
          : allPlaced
            ? I.T("All cards are placed. Check your groups when ready.", "Todas las tarjetas están ubicadas. Revisa tus grupos cuando quieras.")
            : I.T("Sort all the cards into groups, then check your work at the end.", "Clasifica todas las tarjetas en grupos y luego revisa tu trabajo al final.")}
      </p>
      ${ui.sel && !shownHint ? html`<button type="button" class="btn small" data-vv="hint">${icon("search")} ${I.T("Hint", "Pista")}</button>` : ""}
      ${shownHint ? html`<p class="vv-hint" role="note">${icon("search")} <b>${I.T("Hint:", "Pista:")}</b> ${shownHint}</p>` : ""}
      <div class="vv-bins">${a.bins.map(bin)}</div>
      <div class="row-actions vv-sort-actions">
        <button
          type="button"
          class="btn btn-primary"
          data-vv="check-sort"
          ${allPlaced ? "" : raw("disabled")}
        >
          ${icon("check")} ${I.T("Check my groups", "Revisar mis grupos")}
        </button>
      </div>
    </div>
    ${ui.sortFb ? feedbackPanelHTML(I, { ...ui.sortFb, live: true }) : ""}`;
}

/* ------------------------------------------------------------------ dispatch */

const SCREEN = { match, cloze, read, build };

/** The activity's whole interactive body (without the page chrome). */
export function activityBody(I, a, p, ui) {
  if (a.act === "sort") return sortBoard(I, a, p, ui);
  const item = currentItem(a, p, ui);
  if (!item) return "";
  const n = position(a, item);
  const head = html`<p class="vv-count" id="vv-count" tabindex="-1">
      ${I.T(`Question ${n} of ${a.items.length}`, `Pregunta ${n} de ${a.items.length}`)}
    </p>
    <div class="bar" aria-hidden="true">
      <i style="width:${Math.round((doneCount(a, p) / a.items.length) * 100)}%"></i>
    </div>`;
  return html`${head}${SCREEN[a.act](I, a, p, item, ui)}`;
}

/** Record an answer: first try is kept once; `ok` marks the item right. Returns true when it was right. */
function record(p, id, right) {
  if (p.first[id] == null) p.first[id] = right ? 1 : 0;
  if (right) p.ok[id] = 1;
}

/**
 * One click/drag on an activity. Returns { handled, changed, finished } so the page can save and re-render.
 * `p` is the activity's saved progress; `ui` is the in-memory screen state (never saved).
 */
export function act(I, a, p, ui, kind, data) {
  const item = a.act === "sort" ? null : currentItem(a, p, ui);
  const out = { handled: true, changed: true };
  switch (kind) {
    case "pick": {
      if (!item || p.ok[item.id]) return out;
      const i = Number(data.i);
      const value =
        a.act === "read" ? item.options[i] : a.act === "cloze" ? a.bank[i] : item.options[i];
      const right = value === item.answer;
      record(p, item.id, right);
      ui.cur = item.id;
      if (right) ui.wrong = [];
      else (ui.wrong ||= []).push(value);
      if (right) announceFeedback(I, "right", I.S("Right.", "Correcto."));
      else announceFeedback(I, "notyet", I.S("Try another.", "Prueba con otra."));
      return out;
    }
    case "next":
      ui.cur = null;
      ui.wrong = [];
      return out;
    case "hint": {
      const id = a.act === "sort" ? ui.sel : item?.id;
      if (!id) return out;
      (ui.hint ||= {})[id] = true;
      if (!p.helped.includes(id)) p.helped.push(id);
      return out;
    }
    case "tile": {
      if (!item || p.ok[item.id]) return out;
      ui.cur = item.id;
      ((ui.placed ||= {})[item.id] ||= []).push(data.id);
      return out;
    }
    case "undo":
      if (item) (ui.placed?.[item.id] || []).pop();
      return out;
    case "clear":
      if (item && ui.placed) ui.placed[item.id] = [];
      return out;
    case "check": {
      if (!item) return out;
      const got = placedTiles(item, ui).map((t) => t.t);
      const right = got.length === item.answer.length && got.every((t, i) => t === item.answer[i]);
      record(p, item.id, right);
      ui.cur = item.id;
      if (right) {
        ui.wrong = [];
        announceFeedback(I, "right", I.S("Your sentence is right.", "Tu oración es correcta."));
      } else {
        ui.placed[item.id] = [];
        ui.wrong = ["x"];
        announceFeedback(
          I,
          "notyet",
          I.S(
            "Not yet. Try the words in a different order.",
            "Todavía no. Prueba las palabras en otro orden.",
          ),
        );
      }
      return out;
    }
    case "tick": {
      if (!item) return out;
      const arr = ((ui.checks ||= {})[item.id] ||= []);
      const i = Number(data.i);
      if (arr.includes(i)) arr.splice(arr.indexOf(i), 1);
      else arr.push(i);
      ui.cur = item.id;
      return out;
    }
    case "done-write": {
      if (!item) return out;
      record(p, item.id, true);
      ui.cur = item.id;
      return out;
    }
    case "card":
      ui.sel = ui.sel === data.id ? null : data.id;
      ui.sortFb = null;
      return out;
    case "unplace": {
      if (!data.id || p.ok[data.id]) return out;
      if (ui.sortBins) delete ui.sortBins[data.id];
      ui.sel = data.id;
      ui.sortChecked = false;
      ui.sortFb = null;
      return out;
    }
    case "bin":
    case "drop": {
      const card = a.items.find((c) => c.id === (kind === "drop" ? data.card : ui.sel));
      if (!card || p.ok[card.id]) return out;
      (ui.sortBins ||= {})[card.id] = data.id;
      ui.sel = null;
      ui.sortChecked = false;
      ui.sortFb = null;
      return out;
    }
    case "check-sort": {
      const bins = ui.sortBins || {};
      const allPlaced = a.items.every((c) => p.ok[c.id] || bins[c.id]);
      if (!allPlaced) return out;
      let rightCount = 0;
      for (const c of a.items) {
        const chosen = p.ok[c.id] ? c.bin : bins[c.id];
        const right = chosen === c.bin;
        record(p, c.id, right);
        if (right) rightCount += 1;
      }
      ui.sel = null;
      ui.sortChecked = true;
      if (rightCount === a.items.length) {
        ui.sortFb = {
          status: "right",
          why: I.T("Every card is in the right group!", "¡Todas las tarjetas están en el grupo correcto!"),
        };
        announceFeedback(I, "right", ui.sortFb.why);
      } else {
        const wrongCount = a.items.length - rightCount;
        ui.sortFb = {
          status: "notyet",
          why: I.T(
            `${rightCount} of ${a.items.length} are correct. ${wrongCount} marked incorrect ${wrongCount === 1 ? "belongs" : "belong"} in another group — click Move to try again, then check your groups.`,
            `${rightCount} de ${a.items.length} son correctas. ${wrongCount} ${wrongCount === 1 ? "marcada incorrecta va" : "marcadas incorrectas van"} en otro grupo — pulsa Mover para intentar otra vez y vuelve a revisar.`,
          ),
        };
        announceFeedback(I, "notyet", ui.sortFb.why);
      }
      return out;
    }
    default:
      return { handled: false, changed: false };
  }
}

/** The finished screen: counts only (first tries), never a grade. */
export function finishedHTML(I, a, p, { nextHref = "", setHref = "", downloads = "" } = {}) {
  const first = firstTryCount(a, p);
  return html`<section class="panel vv-done" aria-labelledby="vv-done-h">
    <h2 id="vv-done-h" tabindex="-1">
      ${icon("check")} ${I.T("You finished this activity.", "Terminaste esta actividad.")}
    </h2>
    <p>
      ${I.T(`${first} of ${a.items.length} were right on the first try. Nothing here is a grade. Do it again with a different support level any time.`, `${first} de ${a.items.length} estuvieron bien al primer intento. Nada de esto es una calificación. Vuelve a hacerla con otro nivel de apoyo cuando quieras.`)}
    </p>
    <div class="row-actions">
      ${nextHref ? html`<a class="btn btn-primary" href="${nextHref}">${I.T("Next activity", "Siguiente actividad")} ${icon("arrow-right")}</a>` : ""}
      <a class="btn" href="${setHref}">${I.T("Back to the words", "Volver a las palabras")}</a>
      <button type="button" class="btn" data-vv="reset">
        ${I.T("Do it again", "Hacerla otra vez")}
      </button>
    </div>
    ${downloads}
  </section>`;
}
