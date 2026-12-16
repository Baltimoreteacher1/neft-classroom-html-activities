// TWR set player: /twr/<strategy>/<setId>. Four steps (Learn, Practice, Write, Finish); the practice step shows one
// question at a time. This file owns routing into a set, the saved state (model.js) and the events; items.js draws
// and grades the questions. Untimed: nothing here is a score against anyone, stars only record how it went for you.
import { BAND_INFO } from "../bands.js";
import { loadTwr, loadTwrGlossary, loadTwrUnit } from "../content.js";
import { award } from "../engagement.js";
import { i18nFor } from "../i18n.js";
import { frameHTML, familyTeacherHTML, hearBtn, hearPairHTML } from "../prep/ui.js";
import { stop as stopSpeech } from "../speech.js";
import { announce, BASE, html, icon, raw, toHtml } from "../util.js";
import { checkItem, itemKey, lessonTagHTML, placeLine, renderItem } from "./items.js";
import {
  isDone,
  loadState,
  resetState,
  saveState,
  setProblems,
  starsFor,
  wordList,
  writeChecklist,
  writeComplete,
} from "./model.js";
import { lensHref } from "./hub-extras.js";
import { STRATEGIES, TWR_STEPS } from "./registry.js";
import {
  LANES,
  composeLanes,
  firstTryStreak,
  hasLanes,
  lanesFromText,
  mirrorParts,
  wordBank,
} from "./write-tools.js";
import { xray } from "./xray.js";
import { legendHTML, modelHTML, partsHTML } from "./xray-ui.js";
import {
  contextHTML,
  focusSet,
  goStepFromUrl,
  lessonIndexFromUrl,
  nextForLesson,
  withQuery,
} from "./focus.js";
import {
  FADE_NOTE,
  levelFromUrl,
  loadSupport,
  moveHintHTML,
  pickLevel,
  recordCheck,
  saveSupport,
  stretchHTML,
  supportBarHTML,
  writeSupports,
} from "./support.js";

/** Links keep the lens the hub was opened with (?subject=, ?from=teacher). */
export const twrHref = (slug, id, band) =>
  lensHref(`${slug ? `/${slug}` : ""}${id ? `/${id}` : ""}`, band);

/** A unit set id is `<unitId>--<strategy>` (tools/build-twr-unit-sets.mjs); lab set ids never hold "--". */
export const unitOfSetId = (setId) => {
  const m = /^(g(?:k|[1-8])-(?:ela|math|sci|ss)-u\d+)--([a-z-]+)$/.exec(setId || "");
  return m ? { unit: m[1], slug: m[2] } : null;
};

/** One BCPSS unit's pack with only playable sets, or null when it cannot load. */
export async function unitPackFor(unitId) {
  const pack = await loadTwrUnit(unitId).catch(() => null);
  if (!pack?.unit) return null;
  return { ...pack, sets: (pack.sets || []).filter((s) => !setProblems(s).length) };
}

let cur = null; // { strat, set, sets, st, band, I, xray }
/** The band of the set on screen (a unit set's own band), or null off a set page. */
export const activeBand = () => cur?.band || null;

export async function setsFor(slug, band) {
  const data = await loadTwr(band, slug);
  return (data.sets || []).filter((s) => !setProblems(s).length);
}

const skillOf = (strat) => ({
  slug: strat.slug,
  title: strat.title[0],
  titleEs: strat.title[1],
  icon: strat.icon,
  domain: "Writing",
});
const early = (band) => band === "K" || band === "1";

/** A set just opened: ?support= sets the learner's level, ?go=practice|write opens that step. Practising a finished
 *  set again starts its questions fresh (the writing stays). Both are then dropped from the address, so a reload or
 *  Back does not apply them twice. */
function openWith(set, st) {
  const level = levelFromUrl();
  if (level !== null) saveSupport(pickLevel(level));
  const go = goStepFromUrl();
  if (go !== null) {
    if (go === 1 && (st.done || (st.i || 0) >= set.items.length)) {
      st.i = 0;
      st.checked = {};
      st.tries = {};
      st.hints = {};
      st.answers = { write: st.answers?.write, lanes: st.answers?.lanes };
    }
    st.step = go;
    saveState(set.id, st);
  }
  if ((level !== null || go !== null) && typeof history !== "undefined") {
    const url = new URL(location.href);
    url.searchParams.delete("go");
    url.searchParams.delete("support");
    history.replaceState(history.state, "", url);
  }
}

/** Route: /twr/<strategy>/<setId>. Returns the page for one set. */
export async function render(ctx, slug, setId, band) {
  const I = i18nFor(ctx);
  const strat = STRATEGIES[slug];
  // A unit set plays inside its unit: its band, its six sets in order, and crumbs back to the unit page.
  const inUnit = unitOfSetId(setId);
  const pack = inUnit?.slug === slug ? await unitPackFor(inUnit.unit) : null;
  if (pack) band = pack.unit.band;
  const sets = pack ? pack.sets : await setsFor(slug, band);
  const whole = sets.find((s) => s.id === setId);
  if (!whole) return null;
  // ?lesson=<n> on a unit set plays only that lesson's questions (focus.js); ?go= and ?support= apply once, on open.
  const focus = pack
    ? focusSet(pack, whole, lessonIndexFromUrl())
    : { set: whole, lesson: "", focused: false };
  const set = focus.set;
  if (cur?.set.id !== set.id) cur = { strat, set, sets, band, st: loadState(set.id) };
  if (goStepFromUrl() !== null || levelFromUrl() !== null) openWith(set, cur.st);
  cur.sets = sets;
  cur.pack = pack;
  cur.focus = focus;
  cur.unit = pack?.unit || null;
  cur.band = band;
  cur.I = I;
  const { st } = cur;
  const step = Math.min(st.step || 0, TWR_STEPS.length - 1);
  const crumbs = [
    [I.S("Lab", "Laboratorio"), `${BASE}/?grades=${BAND_INFO[band]?.picker || band}`],
    ["TWR", twrHref("", "", band)],
    pack
      ? [pack.unit.title, twrHref("unit", pack.unit.id, band)]
      : [I.S(strat.title[0], strat.title[1]), twrHref(slug, "", band)],
    [I.S(set.title, set.titleEs), null],
  ];
  return {
    title: `${I.S(set.title, set.titleEs)} · TWR`,
    html: frameHTML(I, {
      skill: skillOf(strat),
      set,
      band,
      steps: TWR_STEPS,
      step,
      body: body(I, set, st, step, band),
      canNext: ready(set, st, step),
      crumbs,
      allHref: pack ? twrHref("unit", pack.unit.id, band) : twrHref(slug, "", band),
      cls: "twr-skill",
      hideNext: step === 1,
      // Writing can come first, so a step only shows a check when its work is done (not just because it is behind).
      done: [step > 0, (st.i || 0) >= set.items.length, step > 2, false],
    }),
  };
}

function learnHTML(I, set, slug) {
  const L = set.learn;
  const n = set.items.length;
  return html`<section class="twr-move" aria-label="${I.S("How to do it", "Cómo se hace")}">
      <p class="twr-label">${I.T("How to do it", "Cómo se hace")}</p>
      <p class="twr-rule">${icon("bulb")} <span>${I.T(L.rule, L.ruleEs)}</span></p>
    </section>
    <figure class="twr-model ${cur.xray ? "is-xray" : ""}">
      <figcaption>${I.T("See it in a sentence", "Mírala en una oración")}</figcaption>
      ${modelHTML(I, slug, set, cur.xray, hearPairHTML(I, L.model))}
    </figure>
    <p class="twr-notice">
      ${icon("sparkle")} <strong>${I.T("Look closer:", "Fíjate:")}</strong> ${L.notice}
    </p>
    <aside class="twr-next-up" aria-label="${I.S("What comes next", "Lo que sigue")}">
      <p class="twr-hint">${icon("info")} ${I.T("Tap any word to see its picture and meaning.", "Toca cualquier palabra para ver su imagen y su significado.")}</p>
      <ol class="twr-roadmap">
        <li><span>1</span> ${I.T(`${n} short questions`, `${n} preguntas cortas`)}</li>
        <li><span>2</span> ${I.T("Write your own", "Escribe tu propia oración")}</li>
        <li><span>3</span> ${I.T("Collect your stars", "Gana tus estrellas")}</li>
      </ol>
    </aside>`;
}

function practiceHTML(I, set, st, band) {
  const n = Math.min(st.i || 0, set.items.length - 1);
  return html`<p class="twr-progress" role="status">
      <span class="visually-hidden"
        >${I.T(`Question ${n + 1} of ${set.items.length}`, `Pregunta ${n + 1} de ${set.items.length}`)}</span
      >
      ${set.items.map((_, i) => html`<span class="twr-dot ${i < n || st.checked?.[itemKey(i)]?.ok ? "is-done" : ""} ${i === n ? "is-now" : ""}" aria-hidden="true"></span>`)}
      <span class="twr-progress-text" aria-hidden="true">${n + 1} / ${set.items.length}</span>
      ${streakHTML(I, set, st, n)}
    </p>
    ${moveHintHTML(I, set, loadSupport(), st.hints?.[itemKey(n)])}
    ${renderItem(I, set, n, st, early(band), cur.strat.slug)}`;
}

const nSay = (st) => (st.answers?.say || []).length;

/** "3 in a row" after the third first-try answer in a row; quiet otherwise. Never counts misses against anyone. */
function streakHTML(I, set, st, n) {
  const k = firstTryStreak(st, n);
  return k >= 2
    ? html`<span class="twr-streak">${icon("sparkle")} ${I.T(`${k} in a row`, `${k} seguidas`)}</span>`
    : "";
}

/** Tap a word to add it where the cursor is. Words come from the set's own checklist. */
function wordBankHTML(I, w) {
  const words = wordBank(w);
  if (!words.length) return "";
  return html`<div class="twr-bank" role="group" aria-label="${I.S("Word bank", "Banco de palabras")}">
    <span class="twr-bank-label">${I.T("Tap to add:", "Toca para agregar:")}</span>
    ${words.map((wd) => html`<button type="button" class="twr-chip" data-prep-act="word" data-word="${wd}" lang="en">${wd}</button>`)}
  </div>`;
}

/** The learner's own writing, X-rayed: the parts of the move in color with their labels, checklist words lit. The
 *  colored copy is visual (aria-hidden); the legend under it names the parts in words for everyone. */
function mirrorHTML(I, w, text, slug) {
  const x = String(text || "").trim() ? xray(slug, text) : null;
  const parts = x ? [] : mirrorParts(w, text);
  const body = x
    ? partsHTML(I, x, w)
    : parts.map((p) => (p.hit ? html`<mark class="twr-hit">${p.text}</mark>` : html`${p.text}`));
  const empty = !x && !parts.length;
  // One line on purpose: the mirror keeps the learner's own line breaks (pre-wrap), so template whitespace would show.
  return html`<div class="twr-mirror-wrap" data-twr-mirror-wrap><p class="twr-mirror ${x ? "twr-xray-line is-on" : ""} ${empty ? "is-empty" : ""}" data-twr-mirror data-no-wordpop aria-hidden="true" lang="en">${body}</p>${x ? html`<div class="twr-xray-mine"><span class="twr-xray-mine-label">${icon("sparkle")} ${I.T("X-ray of your writing:", "Radiografía de tu escritura:")}</span>${legendHTML(I, x, I.S("Parts found in your writing", "Partes que hay en tu escritura"))}</div>` : ""}</div>`;
}

function checklistHTML(I, w, text) {
  const list = writeChecklist(w, text);
  const met = list.filter((c) => c.ok).length;
  return html`<div class="twr-checks-wrap" data-twr-live>
    <p class="twr-checks-head">
      <span>${I.T("My checklist", "Mi lista")}</span>
      <span class="twr-checks-count ${met === list.length ? "is-all" : ""}">${I.T(`${met} of ${list.length}`, `${met} de ${list.length}`)}</span>
    </p>
    <ul class="twr-checks" aria-label="${I.S("My writing checklist", "Mi lista de revisión")}">
      ${list.map((c) => html`<li class="${c.ok ? "is-met" : ""}">${c.ok ? icon("check") : html`<span class="twr-box" aria-hidden="true"></span>`} ${I.T(c.rule.label[0], c.rule.label[1])}</li>`)}
    </ul>
  </div>`;
}

const LANE_JOB = {
  because: [["gives the reason", "da la razón"], ["Why is it true?", "¿Por qué es cierto?"]],
  but: [["shows a surprise or a difference", "muestra una sorpresa o una diferencia"], ["What is surprising or different?", "¿Qué es sorprendente o diferente?"]],
  so: [["tells what happened next", "dice lo que pasó después"], ["What happens because of it?", "¿Qué pasa por eso?"]],
};
const LANE_ROLE = { because: "reason", but: "contrast", so: "result" };

/** Because · But · So, three lanes: the stem is written for the learner, each lane adds one ending. */
function lanesHTML(I, w, st) {
  const lanes = st.answers?.lanes || {};
  const stem = w.text.trim().replace(/[.!?]+$/, "");
  return html`<div class="twr-lanes" role="group" aria-label="${I.S("Finish the sentence three ways", "Termina la oración de tres maneras")}">
    ${LANES.map(
      (word) => html`<div class="twr-lane xr-${LANE_ROLE[word]}">
        <label class="twr-lane-head" for="twrLane-${word}">
          <span class="twr-lane-stem" lang="en">${stem}${word === "because" ? "" : ","}</span>
          <span class="twr-lane-word" lang="en">${word}</span>
          <span class="twr-lane-job">${I.T(LANE_JOB[word][0][0], LANE_JOB[word][0][1])}</span>
        </label>
        <textarea
          id="twrLane-${word}"
          class="prep-textarea twr-lane-input"
          rows="2"
          data-twr-lane="${word}"
          lang="en"
          placeholder="${I.S(LANE_JOB[word][1][0], LANE_JOB[word][1][1])}"
        >
${lanes[word] || ""}</textarea
        >
      </div>`,
    )}
  </div>`;
}

/** Lanes are on for a because-but-so set unless the learner chose one box, or typed there before lanes existed. */
const lanesOn = (slug, w, st) =>
  hasLanes(slug, w) && !st.laneOff && !(st.answers?.write && !st.answers?.lanes);

function writeHTML(I, set, st, band) {
  const w = set.write;
  const head = html`${lessonTagHTML(I, w.lesson)}${
      w.text
        ? html`<blockquote class="twr-text">
            <p lang="en">${w.text}</p>
            ${hearPairHTML(I, w.text)}
          </blockquote>`
        : ""
    }
    <p class="twr-write-prompt">${I.T(w.prompt, w.promptEs)} ${hearBtn(I, w.prompt)}</p>`;
  const sup = writeSupports(loadSupport());
  const starter =
    sup.starterCard && w.frame && !w.say
      ? html`<p class="twr-starter"><span class="twr-starter-k">${icon("notepad")} ${I.T("Sentence starter", "Comienzo de oración")}</span> <span lang="en">${w.frame}</span></p>`
      : "";
  if (w.say) {
    const ticked = new Set(st.answers?.say || []);
    return html`${head}
      <div class="twr-say">
        <p class="twr-say-model">
          ${hearBtn(I, w.model, I.T("Hear an example", "Escuchar un ejemplo"))}
        </p>
        <fieldset class="prep-q">
          <legend>
            ${I.T("Say it to a partner. Then check what you did:", "Díselo a un compañero. Luego marca lo que hiciste:")}
          </legend>
          ${w.checks.map(
            (c, i) =>
              html`<label class="choice ${ticked.has(String(i)) ? "is-on" : ""}">
                <input
                  type="checkbox"
                  value="${i}"
                  data-prep-box="say"
                  ${ticked.has(String(i)) ? raw("checked") : ""}
                  data-nsr-ignore
                />
                <span class="opt-text">${I.T(c.label[0], c.label[1])}</span>
              </label>`,
          )}
        </fieldset>
        ${nSay(st) === w.checks.length ? html`<p class="twr-model-line">${icon("check")} <span lang="en">${w.model}</span></p>` : ""}
      </div>`;
  }
  const text = st.answers?.write || "";
  const slug = cur.strat.slug;
  const laned = lanesOn(slug, w, st);
  const switcher = hasLanes(slug, w)
    ? laned
      ? html`<button type="button" class="btn small" data-prep-act="lanes-off">${I.T("Write all three in one box", "Escribir las tres en un cuadro")}</button>`
      : html`<button type="button" class="btn small" data-prep-act="lanes-on">${icon("grid")} ${I.T("Write in three boxes", "Escribir en tres cuadros")}</button>`
    : "";
  const stretch = stretchHTML(I, slug, loadSupport());
  if (laned)
    return html`${head} ${lanesHTML(I, w, st)} ${mirrorHTML(I, w, text, slug)}
      <p class="twr-write-tools">
        ${hearBtn(I, text || w.prompt, I.T("Hear my writing", "Escuchar lo que escribí"))} ${switcher}
      </p>
      ${checklistHTML(I, w, text)} ${stretch} ${modelBoxHTML(I, w, st, text)}`;
  return html`${head} ${starter}
    <label class="visually-hidden" for="twrWrite">${I.T("Your writing", "Tu escritura")}</label>
    <textarea
      id="twrWrite"
      class="prep-textarea twr-textarea"
      rows="${band === "6-8" ? 7 : 5}"
      data-prep-text="write"
      lang="en"
      placeholder="${I.S("Write here…", "Escribe aquí…")}"
    >
${text}</textarea>
    ${sup.wordBank ? wordBankHTML(I, w) : ""} ${mirrorHTML(I, w, text, slug)}
    <p class="twr-write-tools">
      ${w.frame && sup.starterButton ? html`<button type="button" class="btn small" data-prep-act="frame">${I.T("Use the starter", "Usar el comienzo")}</button>` : ""}
      ${hearBtn(I, text || w.prompt, I.T("Hear my writing", "Escuchar lo que escribí"))} ${switcher}
    </p>
    ${checklistHTML(I, w, text)} ${stretch} ${modelBoxHTML(I, w, st, text)}`;
}

/** "Show a model" (after three words), then the model to compare with. */
function modelBoxHTML(I, w, st, text) {
  return html`${
      st.modelSeen
        ? html`<div class="feedback is-right twr-model-box" role="status">
            <p class="fb-title">
              ${icon("sparkle")} ${I.T("An example to look at", "Un ejemplo para mirar")}
            </p>
            <p lang="en">${w.model}</p>
            ${hearPairHTML(I, w.model)}
            <p class="fine">
              ${I.T("Yours can be different. Look at the checklist. Did you do every part?", "El tuyo puede ser diferente. Mira la lista. ¿Hiciste cada parte?")}
            </p>
          </div>`
        : html`<p>
            <button
              type="button"
              class="btn"
              data-prep-act="model"
              ${wordList(text).length >= 3 ? "" : raw("disabled")}
            >
              ${I.T("Show an example", "Mostrar un ejemplo")}
            </button>
          </p>`
    }`;
}

const FINISH_NOTE = [
  null,
  ["Good start. Try the set again to make it better.", "Buen comienzo. Haz el conjunto otra vez para mejorarlo."],
  ["Nice work. You used this skill well.", "Buen trabajo. Usaste bien esta destreza."],
  ["Great work. You wrote like a writer.", "Excelente. Escribiste como un escritor."],
];

/** The Sentence Card: the learner's finished writing, X-rayed, with the move it practiced. Printable on its own. */
function cardHTML(I, set, st, band, strat, stars) {
  const text = st.answers.write;
  const x = xray(strat.slug, text);
  return html`<figure class="twr-sentence-card" data-twr-card aria-labelledby="twrCardH">
      <p class="twr-sc-top">
        <span class="twr-sc-move">${icon(strat.icon)} ${I.T(strat.title[0], strat.title[1])}</span>
        <span class="twr-sc-set">${I.T(set.title, set.titleEs)}</span>
      </p>
      <h4 class="twr-sc-h" id="twrCardH">${I.T("My Sentence Card", "Mi tarjeta de oraciones")}</h4>
      <blockquote class="twr-sc-text">
        <p lang="en" class="${x ? "twr-xray-line is-on" : ""}">${x ? partsHTML(I, x) : text}</p>
      </blockquote>
      ${x ? legendHTML(I, x, I.S("Parts of my writing", "Partes de mi escritura")) : ""}
      <figcaption class="twr-sc-foot">
        <span class="twr-sc-stars" aria-hidden="true">${[1, 2, 3].map((n) => html`<span class="${n <= stars ? "is-on" : ""}">★</span>`)}</span>
        <span>${I.T("What I practiced:", "Lo que practiqué:")} ${I.T(set.learn.rule, set.learn.ruleEs)}</span>
      </figcaption>
    </figure>
    <p class="twr-sc-actions">
      ${hearBtn(I, text, I.T("Hear my writing", "Escuchar lo que escribí"))}
      <button type="button" class="btn small" data-prep-act="print-card">
        ${icon("print")} ${I.T("Print my card", "Imprimir mi tarjeta")}
      </button>
    </p>
    ${
      cur.unit
        ? html`<p class="twr-saved twr-book-note">${icon("save")} ${I.T("Saved on this device.", "Guardado en este dispositivo.")}</p>`
        : html`<p class="twr-saved twr-book-note">
            ${icon("bookmark")} ${I.T("Saved to My Sentence Book.", "Guardado en Mi libro de oraciones.")}
            <a href="${twrHref("", "", band)}#twr-book">${I.T("See your book", "Ver tu libro")}</a>
          </p>`
    }`;
}

/** After a set: the next skill for the same lesson when the set was opened for a lesson, else the next set in order. */
function nextAfter(set, band, strat) {
  const lessonIdx =
    cur.pack && cur.focus?.lesson
      ? cur.pack.lessons.findIndex((l) => l.title === cur.focus.lesson)
      : -1;
  if (lessonIdx >= 0) {
    const n = nextForLesson(cur.pack, strat.slug, lessonIdx);
    return n
      ? {
          href: withQuery(twrHref(n.slug, n.id, band), { lesson: lessonIdx + 1 }),
          title: STRATEGIES[n.slug].title,
        }
      : null;
  }
  const idx = cur.sets.findIndex((s) => s.id === set.id);
  const n = cur.sets[idx + 1];
  return n ? { href: twrHref(n.slug || strat.slug, n.id, band), title: [n.title, n.titleEs] } : null;
}

function finishHTML(I, set, st, band, strat) {
  const stars = starsFor(st);
  const next = nextAfter(set, band, strat);
  const note = FINISH_NOTE[Math.min(3, Math.max(1, stars))];
  return html`<div class="twr-finish" role="status">
      <p class="twr-stars" role="img" aria-label="${I.S(`${stars} of 3 stars`, `${stars} de 3 estrellas`)}">
        ${[1, 2, 3].map((n) => html`<span class="twr-star ${n <= stars ? "is-on" : ""}">${icon("star")}</span>`)}
      </p>
      <h3 class="twr-finish-h">${I.T("You finished!", "¡Terminaste!")}</h3>
      <p class="twr-finish-note">${I.T(note[0], note[1])}</p>
      ${st.answers?.write ? cardHTML(I, set, st, band, strat, stars) : ""}
      <p class="twr-finish-actions">
        ${next ? html`<a class="btn btn-primary" href="${next.href}">${cur.focus?.lesson ? I.T("Next skill for this lesson:", "Siguiente destreza de esta lección:") : I.T("Next set:", "Siguiente conjunto:")} ${I.T(next.title[0], next.title[1])} ${icon("arrow-right")}</a>` : cur.unit ? html`<a class="btn btn-primary" href="${twrHref("unit", cur.unit.id, band)}">${I.T("Back to this unit's sets", "Volver a los conjuntos de esta unidad")} ${icon("arrow-right")}</a>` : html`<a class="btn btn-primary" href="${twrHref("", "", band)}">${I.T("Back to writing skills", "Volver a destrezas de escritura")} ${icon("arrow-right")}</a>`}
        <button type="button" class="btn" data-prep-act="restart">
          ${icon("replay")} ${I.T("Do this set again", "Hacer este conjunto otra vez")}
        </button>
      </p>
      <p class="twr-recap"><strong>${I.T("Remember:", "Recuerda:")}</strong> ${I.T(set.learn.rule, set.learn.ruleEs)}</p>
    </div>
    ${!["K", "1"].includes(band) ? html`<section class="panel twr-desk"><h3>${I.T("Use this skill in your own writing", "Usa esta destreza en tu escritura")}</h3><p>${I.T("Go to your writing desk. Read a short text. Find evidence. Then write a paragraph.", "Ve a tu mesa de escritura. Lee un texto corto. Busca evidencia. Luego escribe un párrafo.")}</p><a class="btn" href="${BASE}/twr?desk=1&grades=${BAND_INFO[band]?.picker || band}&move=${({ "because-but-so": "because", expand: "expand", combine: "combine" })[strat.slug] || "paragraph"}">${I.T("Open my writing desk", "Abrir mi mesa de escritura")}</a></section>` : ""}
    <details class="twr-extras"><summary>${I.T("For families and teachers", "Para familias y docentes")}</summary>${familyTeacherHTML(I, set)}</details>`;
}

/** Learn and Practice are recommended, never a gate: from Learn a learner can jump straight to the questions or to
 *  writing, and from Practice straight to writing. */
function jumpHTML(I, step) {
  return html`<p class="twr-write-tools twr-write-now twr-jump">
    ${step === 0 ? html`<button type="button" class="btn btn-primary" data-prep-act="practice-now">${icon("play")} ${I.T("Jump to practice", "Ir a practicar")}</button>` : ""}
    <button type="button" class="btn" data-prep-act="write-now">
      ${icon("writing")} ${I.T("Start writing now", "Empieza a escribir ahora")}
    </button>
    <span class="twr-write-now-note">${step === 0 ? I.T("Do you know this skill? Go to the questions. You can come back to Learn any time.", "¿Ya conoces esta destreza? Ve a las preguntas. Puedes volver a Aprende cuando quieras.") : I.T("You can come back to the questions any time.", "Puedes volver a las preguntas cuando quieras.")}</span>
  </p>`;
}

/** Above every step of a unit set: where the practice comes from (grade, subject, unit, lesson). */
function contentStripHTML(I) {
  if (!cur.unit) return "";
  const whole = cur.focus?.focused
    ? twrHref(cur.strat.slug, cur.set.id.replace(/~l\d+$/, ""), cur.band)
    : "";
  return contextHTML(I, cur.unit, { ...cur.focus, wholeHref: whole });
}

function body(I, set, st, step, band) {
  const top = html`${contentStripHTML(I)} ${step < 3 && !early(band) ? supportBarHTML(I, loadSupport()) : ""}`;
  if (step === 0) return html`${top} ${jumpHTML(I, 0)} ${learnHTML(I, set, cur.strat.slug)}`;
  if (step === 1) return html`${top} ${jumpHTML(I, 1)} ${practiceHTML(I, set, st, band)}`;
  if (step === 2) return html`${top} ${writeHTML(I, set, st, band)}`;
  return html`${top} ${finishHTML(I, set, st, band, cur.strat)}`;
}

function ready(set, st, step) {
  if (step === 1) return (st.i || 0) >= set.items.length;
  if (step === 2) {
    const w = set.write;
    if (w.say) return nSay(st) === w.checks.length;
    return (
      wordList(st.answers?.write).length >= 3 &&
      (writeComplete(w, st.answers.write) || Boolean(st.modelSeen))
    );
  }
  return true;
}

const save = () => saveState(cur.set.id, cur.st);

/** After a re-render, put focus on the new result or the step heading. */
function settle(ctx, focus) {
  return Promise.resolve(ctx.rerender()).then(() => {
    const el = (focus && document.querySelector(focus)) || document.getElementById("prepStepH");
    if (!el) return;
    if (!el.matches("button, input, select, textarea, a[href]")) el.tabIndex = -1;
    el.focus({ preventScroll: true });
    const box = el.getBoundingClientRect();
    if (box.top < 80 || box.bottom > innerHeight)
      el.scrollIntoView?.({
        block: "nearest",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
  });
}

function advance(ctx) {
  const { st, set } = cur;
  st.step = Math.min((st.step || 0) + 1, TWR_STEPS.length - 1);
  if (st.step === TWR_STEPS.length - 1) {
    st.title = set.title; // My Sentence Book shows the set name without loading content
    st.titleEs = set.titleEs;
  }
  if (st.step === TWR_STEPS.length - 1 && !st.done) {
    st.done = true;
    award(ctx, `twr:${set.id}`, 4, `TWR ${set.title}`);
  }
  save();
  return settle(ctx, null);
}

export function onClick(e, ctx) {
  if (!cur) return false;
  const btn = e.target.closest("[data-prep-act]");
  if (!btn) return false;
  const I = i18nFor(ctx);
  const { set, st } = cur;
  const act = btn.dataset.prepAct;
  const step = st.step || 0;
  if (act === "next") {
    if (!ready(set, st, step)) {
      announce(I.S("Finish this step first.", "Termina este paso primero."), { toast: true });
      return true;
    }
    stopSpeech();
    advance(ctx);
    return true;
  }
  if (act === "practice-now") {
    stopSpeech();
    st.step = 1;
    save();
    settle(ctx, ".twr-progress");
    return true;
  }
  if (act === "support") {
    const level = Number(btn.dataset.level);
    if (![0, 1, 2].includes(level)) return true;
    saveSupport(pickLevel(level));
    settle(ctx, `[data-prep-act="support"][data-level="${level}"]`);
    return true;
  }
  if (act === "hint") {
    st.hints ||= {};
    st.hints[itemKey(st.i || 0)] = true;
    save();
    settle(ctx, ".twr-move-hint");
    return true;
  }
  if (act === "write-now") {
    stopSpeech();
    st.step = 2;
    save();
    settle(ctx, "#twrWrite");
    return true;
  }
  if (act === "back") {
    stopSpeech();
    st.step = Math.max(0, step - 1);
    save();
    settle(ctx, null);
    return true;
  }
  if (act === "restart") {
    resetState(set.id);
    cur.st = loadState(set.id);
    settle(ctx, null);
    return true;
  }
  if (act === "check-item") {
    const n = st.i || 0;
    const k = itemKey(n);
    st.checked ||= {};
    const wasRight = st.checked[k]?.ok;
    st.checked[k] = checkItem(set.items[n], st, k);
    save();
    // Supports fade with help-free first tries and come back after misses (support.js); a re-check of a question
    // already answered right is not a new try. The move shown at full supports is not help the learner asked for.
    if (!wasRight) {
      const ok = st.checked[k].ok;
      const change = recordCheck({
        correct: ok,
        firstTry: ok && !st.tries?.[k],
        helpUsed: Boolean(st.hints?.[k]),
      });
      if (change) announce(I.S(...FADE_NOTE[change]), { toast: true });
    }
    settle(ctx, ".prep-step .feedback");
    return true;
  }
  if (act === "item-next") {
    stopSpeech();
    st.i = (st.i || 0) + 1;
    save();
    if (st.i >= set.items.length) advance(ctx);
    else settle(ctx, ".twr-progress");
    return true;
  }
  if (act === "xray") {
    cur.xray = !cur.xray;
    if (cur.xray)
      announce(I.S("X-ray on: each part of the sentence has a color and a label.", "Radiografía activada: cada parte de la oración tiene un color y una etiqueta."), { toast: false });
    settle(ctx, '[data-prep-act="xray"]');
    return true;
  }
  if (act === "order-place" || act === "order-unplace") {
    const k = btn.dataset.key;
    const it = set.items[st.i || 0];
    if (!k || it?.kind !== "order") return true;
    st.answers ||= {};
    st.answers[k] = placeLine(st.answers[k], btn.dataset.line, it.lines.length);
    delete st.checked?.[k];
    save();
    const full = Object.keys(st.answers[k]).length === it.lines.length;
    settle(ctx, full ? '[data-prep-act="check-item"]' : ".twr-build-card");
    return true;
  }
  if (act === "lanes-off" || act === "lanes-on") {
    st.laneOff = act === "lanes-off";
    st.answers ||= {};
    if (!st.laneOff) {
      st.answers.lanes = { ...lanesFromText(st.answers.write), ...(st.answers.lanes || {}) };
      st.answers.write = composeLanes(set.write.text, st.answers.lanes);
    }
    save();
    settle(ctx, st.laneOff ? "#twrWrite" : "#twrLane-because");
    return true;
  }
  if (act === "print-card") {
    document.body.classList.add("twr-printing");
    addEventListener("afterprint", () => document.body.classList.remove("twr-printing"), { once: true });
    window.print?.();
    return true;
  }
  if (act === "frame") {
    st.answers.write = `${set.write.frame.replace(/_+\s*$/, "").trimEnd()} `;
    save();
    ctx.rerender();
    document.getElementById("twrWrite")?.focus();
    return true;
  }
  if (act === "word") {
    insertWord(btn.dataset.word || "");
    return true;
  }
  if (act === "model") {
    st.modelSeen = true;
    save();
    settle(ctx, ".twr-model-box");
    return true;
  }
  return false;
}

export function onChange(e, ctx) {
  if (!cur) return;
  const t = e.target;
  const { st } = cur;
  st.answers ||= {};
  if (t.matches("[data-prep-pick]")) {
    st.answers[t.dataset.prepPick] = t.value;
    delete st.checked?.[t.dataset.prepPick];
  } else if (t.matches("[data-prep-blank]")) {
    const [k, i] = t.dataset.prepBlank.split(":");
    st.answers[k] = { ...(st.answers[k] || {}), [i]: t.value };
    delete st.checked?.[k];
  } else if (t.matches("[data-prep-box]")) {
    const k = t.dataset.prepBox;
    const now = new Set(st.answers[k] || []);
    if (t.checked) now.add(t.value);
    else now.delete(t.value);
    st.answers[k] = [...now];
    delete st.checked?.[k];
  } else return;
  save();
  ctx.rerender({ keepFocus: true });
}

/** Put a word bank word at the caret with a space on each side, then let onInput refresh the live parts. */
function insertWord(word) {
  const ta = document.getElementById("twrWrite");
  if (!ta || !word) return;
  const a = ta.selectionStart ?? ta.value.length;
  const b = ta.selectionEnd ?? a;
  const before = ta.value.slice(0, a);
  const after = ta.value.slice(b);
  const lead = before && !/\s$/.test(before) ? " " : "";
  const tail = after && /^\s/.test(after) ? "" : " ";
  ta.value = `${before}${lead}${word}${tail}${after}`.slice(0, 1500);
  const pos = Math.min(ta.value.length, before.length + lead.length + word.length + tail.length);
  ta.focus();
  ta.setSelectionRange(pos, pos);
  ta.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Refresh the live parts of the Write step (checklist, X-ray mirror, model button, Next) without a re-render. */
function refreshLive(text) {
  const w = cur.set.write;
  const live = document.querySelector("[data-twr-live]");
  if (live) live.outerHTML = toHtml(checklistHTML(cur.I, w, text));
  const mirror = document.querySelector("[data-twr-mirror-wrap]");
  if (mirror) mirror.outerHTML = toHtml(mirrorHTML(cur.I, w, text, cur.strat.slug));
  const model = document.querySelector('[data-prep-act="model"]');
  if (model) model.disabled = wordList(text).length < 3;
  const next = document.querySelector('.prep-steps-nav [data-prep-act="next"]');
  if (next) next.setAttribute("aria-disabled", String(!ready(cur.set, cur.st, 2)));
}

/** Typing never re-renders (that would move the caret): only the live parts refresh. */
export function onInput(e) {
  if (!cur) return;
  const t = e.target;
  cur.st.answers ||= {};
  if (t.matches?.("[data-twr-lane]")) {
    cur.st.answers.lanes = { ...(cur.st.answers.lanes || {}), [t.dataset.twrLane]: t.value.slice(0, 500) };
    cur.st.answers.write = composeLanes(cur.set.write.text, cur.st.answers.lanes);
  } else if (t.matches?.("[data-prep-text]")) {
    cur.st.answers.write = t.value.slice(0, 1500);
  } else return;
  save();
  refreshLive(cur.st.answers.write);
}

// ---------------------------------------------------------------------------------------- tap-a-word popups
// Every meaningful word in the step (rule, model, questions, choices, texts, prompts, feedback) opens the shared
// word popup: a picture, a simple meaning, Listen and the Spanish word. Headings, buttons, links and the mirror stay
// plain. The glossary is per band and loads once; the popup module loads on the first set page.
const READING_BAND = { K: "K-2", 1: "K-2", "2-3": "K-2", "3-5": "3-5", "6-8": "6-8" };
let words = null; // disconnect() of the current attachment
let wordsReq = 0;

export async function attachWords(root, band) {
  const req = ++wordsReq;
  words?.();
  words = null;
  const step = root?.querySelector?.(".twr-skill .prep-step");
  if (!step) return;
  // Headings and small labels ("Model", "Notice:") stay plain; the sentences around them are what learners read.
  for (const el of step.querySelectorAll("#prepStepH, .twr-model figcaption, .twr-notice > strong, .fb-title, .twr-label, .twr-roadmap, .twr-hint, .twr-write-now-note, .twr-checks-head, .twr-saved, .twr-recap > strong, .xr-tag, .xr-sent-tag, .twr-xray-legend, .twr-xray-cue, .twr-xray-built figcaption, .twr-xray-mine-label, .twr-build-help, .twr-slot-empty, .twr-lane-job, .twr-sc-top, .twr-sc-h, .twr-sc-foot, .twr-context, .twr-support, .twr-jump, .twr-move-hint strong, .twr-move-ask, .twr-starter-k, .twr-stretch-k"))
    el.setAttribute("data-no-wordpop", "");
  const [mod, data] = await Promise.all([
    import("/shared/bcpss/word-popup.js").catch(() => null),
    loadTwrGlossary(band).catch(() => null),
  ]);
  if (req !== wordsReq || !mod || !data?.terms?.length || !step.isConnected) return;
  words = mod.attachWordPopups(step, data.terms, { band: READING_BAND[band] || "3-5" });
}

function detachWords() {
  wordsReq += 1;
  words?.();
  words = null;
  import("/shared/bcpss/word-popup.js").then((m) => m.closeWordPopup()).catch(() => {});
}

export function unmount() {
  stopSpeech();
  detachWords();
  cur = null;
}

