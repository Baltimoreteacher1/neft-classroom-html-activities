// Visual Vocabulary (/wordlab/pictures): 24 picture words in four sets, five activities for each set, and three support
// levels (A Starting, B Growing, C Expanding) chosen with the Word Lab support picker. It is a Word Lab activity module
// ({ render, click, input, drop }, see views/wordlab.js), so it shares the picker, the saved state and the evidence
// ledger. Routes: /wordlab/pictures (the four sets), /wordlab/pictures/<set> (its words and activities) and
// /wordlab/pictures/<set>-<activity> (one activity).
// Practice on this device. Nothing is timed and nothing is a score; progress and evidence are counts and ids only.
import { html, icon } from "../util.js";
import { levelOf, speakBtn } from "../views/studio-kit.js";
import { gloss, showEs, wlEvidence, wlHref, wlSave } from "../views/wordlab-common.js";
import { ACTIVITIES, ACTIVITY_BY_ID, buildActivity, levelName } from "./activities.js";
import { downloadMatrixHTML, downloadPanelHTML, onVvDownload } from "./downloads.js";
import {
  act,
  activityBody,
  doneCount,
  finishedHTML,
  firstTryCount,
  isDone,
  picture,
  decorative,
  progressOf,
} from "./play.js";
import { SETS, SET_BY_ID, wordsOf } from "./words.js";

export const VV_ROUTE = "pictures";

const hrefFor = (sub, band) => wlHref(`${VV_ROUTE}${sub ? `/${sub}` : ""}`, band);
function parse(sub) {
  const [set = "", activity = ""] = String(sub || "").split("-");
  return { set: SET_BY_ID[set] ? set : "", act: ACTIVITY_BY_ID[activity] ? activity : "" };
}

/** How far a learner is in one activity at one level: "none" | "some" | "done", and the count. */
function standing(st, set, activity, level) {
  const a = buildActivity(set, activity, level);
  const p = progressOf(st, a.key);
  const n = doneCount(a, p);
  return {
    n,
    total: a.items.length,
    state: n === 0 ? "none" : n === a.items.length ? "done" : "some",
  };
}

function statusText(I, s) {
  if (s.state === "done") return I.T("Done", "Hecha");
  if (s.state === "some")
    return I.T(`${s.n} of ${s.total} right so far`, `${s.n} de ${s.total} bien hasta ahora`);
  return I.T("Not started", "Sin empezar");
}

/* ------------------------------------------------------------------ pages */

function hubHTML(ctx, I, st, level) {
  return html`<p class="lead">
      ${I.T("Every word has a picture. Meet the words, then match, sort, fill in, read and build with them. Each activity comes in three versions, so you can start with more help and move to less.", "Cada palabra tiene una imagen. Conoce las palabras y luego únelas, clasifícalas, complétalas, léelas y arma oraciones con ellas. Cada actividad tiene tres versiones, para que empieces con más ayuda y pases a menos.")}
    </p>
    <ul class="vv-sets">
      ${SETS.map((s) => {
        const done = ACTIVITIES.filter(
          (a) => standing(st, s.id, a.id, level).state === "done",
        ).length;
        return html`<li>
          <a class="card vv-set" href="${hrefFor(s.id, ctx.band)}">
            <span class="vv-mini" aria-hidden="true"
              >${wordsOf(s.id).map((w) => decorative(w.id, "vv-pic vv-pic-mini"))}</span
            >
            <strong>${I.T(s.en, s.es)}</strong>
            <span>${I.T(s.blurb[0], s.blurb[1])}</span>
            <small
              >${I.T(`${done} of ${ACTIVITIES.length} activities done at this support level`, `${done} de ${ACTIVITIES.length} actividades hechas en este nivel de apoyo`)}</small
            >
          </a>
        </li>`;
      })}
    </ul>`;
}

function wordCard(I, level, w) {
  return html`<li class="vv-wcard">
    ${picture(w.id)}
    <div class="vv-wtext">
      <h3>${w.en} ${showEs(I, level) ? gloss(I, level, w.es, "vv-es") : ""}</h3>
      <p class="fine">${I.T(w.pos, w.pos === "noun" ? "sustantivo" : "adjetivo")}</p>
      <p>${w.meaning}</p>
      <p class="vv-ex"><i>${w.sentence}</i></p>
      <p>
        ${speakBtn(I, w.en, I.S(`Hear “${w.en}”`, `Escuchar «${w.en}»`))}
        ${speakBtn(I, w.sentence, I.S("Hear the sentence", "Escuchar la oración"), false)}
      </p>
    </div>
  </li>`;
}

function setHTML(ctx, I, st, level, setId) {
  const set = SET_BY_ID[setId];
  const [tierEn, tierEs] = levelName(level);
  return html`<p>
      <a class="btn small" href="${hrefFor("", ctx.band)}"
        >${icon("arrow-left")} ${I.T("All word sets", "Todos los conjuntos")}</a
      >
    </p>
    <h2 id="vv-set-h" tabindex="-1">${I.T(set.en, set.es)}</h2>
    <p class="lead">${I.T(set.blurb[0], set.blurb[1])}</p>
    <ul class="vv-words" aria-label="${I.S("Words", "Palabras")}">
      ${wordsOf(setId).map((w) => wordCard(I, level, w))}
    </ul>
    <section class="task-group" aria-labelledby="vv-acts-h">
      <h2 id="vv-acts-h">${I.T("Choose an activity", "Elige una actividad")}</h2>
      <p class="fine">
        ${I.T(`Version: ${tierEn}. Change it with the support choice above.`, `Versión: ${tierEs}. Cámbiala con la opción de apoyo de arriba.`)}
      </p>
      <div class="task-grid">
        ${ACTIVITIES.map((a) => {
          const s = standing(st, setId, a.id, level);
          return html`<a class="card task-card" href="${hrefFor(`${setId}-${a.id}`, ctx.band)}">
            <span class="task-top"
              ><span class="task-ico">${icon(s.state === "done" ? "check" : "play")}</span></span
            >
            <strong class="task-title">${I.T(a.en, a.es)}</strong>
            <span class="task-desc">${I.T(a.dEn, a.dEs)}</span>
            <small
              >${statusText(I, s)} ·
              ${I.T(`about ${a.minutes} minutes`, `unos ${a.minutes} minutos`)}</small
            >
          </a>`;
        })}
      </div>
    </section>
    ${downloadMatrixHTML(I, setId)}`;
}

function activityHTML(ctx, I, st, ui, level, setId, actId) {
  const a = buildActivity(setId, actId, level);
  const p = progressOf(st, a.key);
  const meta = ACTIVITY_BY_ID[actId];
  const [tierEn, tierEs] = levelName(level);
  const next = ACTIVITIES[ACTIVITIES.findIndex((x) => x.id === actId) + 1];
  const done = isDone(a, p) && !ui.cur;
  const head = html`<p>
      <a class="btn small" href="${hrefFor(setId, ctx.band)}"
        >${icon("arrow-left")} ${I.T(SET_BY_ID[setId].en, SET_BY_ID[setId].es)}</a
      >
    </p>
    <h2 id="vv-act-h" tabindex="-1">${I.T(a.title[0], a.title[1])}</h2>
    <p class="fine">
      ${I.T(`Version ${level}: ${tierEn}`, `Versión ${level}: ${tierEs}`)} ·
      ${I.T(`about ${meta.minutes} minutes`, `unos ${meta.minutes} minutos`)}
    </p>
    <div class="directions" data-zone="instructions">
      <p>${I.T(a.directions[0], a.directions[1])}</p>
    </div>`;
  const downloads = downloadPanelHTML(I, setId, actId, level);
  if (done)
    return html`${head}${finishedHTML(I, a, p, { nextHref: next ? hrefFor(`${setId}-${next.id}`, ctx.band) : "", setHref: hrefFor(setId, ctx.band), downloads })}`;
  return html`${head}
    <section class="panel vv-task" aria-labelledby="vv-act-h">${activityBody(I, a, p, ui)}</section>
    ${downloads}
    <p class="fine">
      <button type="button" class="btn small" data-vv="reset">
        ${I.T("Start this activity over", "Empezar esta actividad de nuevo")}
      </button>
    </p>`;
}

/* ------------------------------------------------------------------ module */

function resetUi(ui, key) {
  for (const k of Object.keys(ui)) delete ui[k];
  ui.vvKey = key;
}

export const pictures = {
  render(ctx, I, st, ui, sub = "") {
    if (ui.vvKey !== sub) resetUi(ui, sub);
    const level = levelOf(st);
    const { set, act: activity } = parse(sub);
    const body = !set
      ? hubHTML(ctx, I, st, level)
      : !activity
        ? setHTML(ctx, I, st, level, set)
        : activityHTML(ctx, I, st, ui, level, set, activity);
    return html`<div class="vv">
      ${body}
      <p class="disclaimer">
        ${I.T("Practice on this device. The words, sentences and pictures are original to this site. Nothing here is timed, and it is not a WIDA or ACCESS score.", "Práctica en este dispositivo. Las palabras, las oraciones y las imágenes son originales de este sitio. Nada aquí tiene tiempo, y no es un puntaje de WIDA ni de ACCESS.")}
      </p>
    </div>`;
  },

  /** Where focus goes after a re-render, so keyboard and screen-reader users keep their place. */
  focusAfter(kind, a, p, ui) {
    const item = a.act === "sort" ? null : a.items.find((i) => i.id === ui.cur);
    const choices = ".vv-opt:not([disabled]), .vv-chip:not([disabled]), .vv-tile:not([disabled])";
    switch (kind) {
      case "pick":
      case "done-write":
      case "check":
        return item && p.ok[item.id] ? ['[data-vv="next"]'] : [choices];
      case "next":
        return ["#vv-done-h", "#vv-count", "#vv-act-h"];
      case "reset":
        return ["#vv-act-h"];
      case "tile":
      case "undo":
      case "clear":
        return ['.vv-tile:not([disabled])', '[data-vv="check"]'];
      case "card":
        return ['[data-vv="bin"]:not([disabled])'];
      case "bin":
      case "drop":
        return ['[data-vv="check-sort"]:not([disabled])', ".vv-card", "#vv-act-h"];
      case "check-sort":
        return ["#vv-done-h", ".vv-in.is-wrong .vv-unplace", "#vv-act-h"];
      case "unplace":
        return ['[data-vv="bin"]:not([disabled])', ".vv-card", "#vv-act-h"];
      case "hint":
        return [".vv-hint"];
      default:
        return [];
    }
  },

  click(e, ctx, I, st, ui) {
    if (onVvDownload(e, ctx)) return true;
    const el = e.target.closest?.("[data-vv]");
    const { set, act: activity } = parse(ui.vvKey);
    if (!el || !set || !activity) return false;
    const level = levelOf(st);
    const a = buildActivity(set, activity, level);
    const p = progressOf(st, a.key);
    const kind = el.dataset.vv;
    if (kind === "reset") {
      delete st.vv[a.key];
      resetUi(ui, ui.vvKey);
      wlSave(st);
      return (after(ctx, this.focusAfter(kind, a, p, ui)), true);
    }
    const r = act(I, a, p, ui, kind, el.dataset);
    if (!r.handled) return false;
    finish(st, ctx, a, p);
    wlSave(st);
    return (after(ctx, this.focusAfter(kind, a, p, ui)), true);
  },

  /** Typing a sentence (Expanding, build): kept on screen only, never saved. */
  input(e, ctx, st, ui) {
    const id = e.target?.dataset?.vvText;
    if (!id) return;
    (ui.text ||= {})[id] = e.target.value;
  },

  /** A card dropped on a group (sorting): the same step as tapping the card and then the group. */
  drop(ctx, I, st, ui, zone, el) {
    const { set, act: activity } = parse(ui.vvKey);
    if (activity !== "sort") return;
    const a = buildActivity(set, activity, levelOf(st));
    const p = progressOf(st, a.key);
    act(I, a, p, ui, "drop", { id: zone.dataset.drop, card: el.dataset.drag });
    finish(st, ctx, a, p);
    wlSave(st);
    after(ctx, this.focusAfter("drop", a, p, ui));
  },
};

/** The first time every item is right, one evidence entry: counts only. */
function finish(st, ctx, a, p) {
  if (!isDone(a, p) || p.logged) return;
  p.logged = 1;
  wlEvidence(
    st,
    ctx,
    `vv-${a.key}`,
    { n: a.items.length, right: firstTryCount(a, p) },
    p.helped.length ? { hint: true } : {},
    "Inform",
  );
}

/** Re-render, then focus the first of `selectors` that exists, so keyboard and screen-reader users keep their place. */
function after(ctx, selectors) {
  Promise.resolve(ctx.rerender()).then(() => {
    for (const sel of selectors || []) {
      const el = document.querySelector(sel);
      if (!el) continue;
      el.focus?.({ preventScroll: true });
      return;
    }
  });
}
