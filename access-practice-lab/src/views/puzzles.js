// Puzzle Den: language puzzles with a three-step hint ladder. Sentence builders, clue grids and
// odd-one-out words. There is no timer and no lock; stars show how independently a puzzle was solved.
import { crumbsHTML, setComponentsI18n } from "../components.js";
import { award } from "../engagement.js";
import { i18nFor, makeI18n } from "../i18n.js";
import { loadPuzzles } from "../content.js";
import { speak, stop as stopSpeech } from "../speech.js";
import {
  MAX_HINTS,
  brokenClues,
  buildSentence,
  checkGrid,
  checkOdd,
  checkOrder,
  forBand,
  freshAttempt,
  gridComplete,
  gridSolutions,
  normalizePuzzleState,
  recordSolve,
} from "../puzzles.js";
import { BASE, announce, html, icon, safeJson, storage, todayISO } from "../util.js";
import { SoundEngine } from "../game-core/SoundEngine.js";
import { recordRoundOutcome } from "../game-core/ProgressionStore.js";

import { workshopCSS, lobby, sentenceBoard, detectiveBoard, oddBoard, extension, solvedDetail, steps, gameName } from "./puzzle-workshop.js";

const KEY = "accessPracticeLab:v1:puzzle-den";
const load = () => normalizePuzzleState(safeJson(storage.get(KEY), {}));
const save = (state) => storage.set(KEY, JSON.stringify(state));
const bandKey = (band) => (band === "3-5" ? "3-5" : "6-8");

let I = makeI18n("en");
// The router calls handlers synchronously, so the puzzles loaded by render stay here for them.
let DATA = null;

const starsHTML = (n, label) =>
  html`<span class="gm-stars" role="img" aria-label="${label}"
    >${[1, 2, 3].map((i) => html`<span class="gm-star ${i <= n ? "on" : ""}">${icon("star")}</span>`)}</span
  >`;
const starsLabel = (n) => I.S(`${n} of 3 stars`, `${n} de 3 estrellas`);
const rankLabel = (rank) => I.S(`Rank ${rank}`, `Rango ${rank}`);

function listHTML(puzzles, state, band) {
  return lobby(I, puzzles, state, band);
}

function orderBody(p, a, locked) { return sentenceBoard(I, p, a, locked); }

function gridBody(p, a, locked) { return detectiveBoard(I, p, a, locked); }

function oddBody(p, a, locked) { return oddBoard(I, p, a, locked); }

function solvedHTML(p, row, next, band, state) {
  return html`<section class="feedback is-right pz-victory" role="status" tabindex="-1">
    <div class="pz-win-seal" aria-hidden="true">✓</div><div><p class="fb-title">${I.T("Solved!", "¡Resuelto!")} ${starsHTML(row.stars, starsLabel(row.stars))}</p>
    <p>${p.type === "order" ? I.T("Your words work together.", "Tus palabras funcionan juntas.") : p.type === "grid" ? I.T("Every match fits the evidence.", "Cada pareja concuerda con la evidencia.") : I.T("You found the pattern.", "Encontraste el patrón.")}</p></div>
  </section>
  <section class="panel pz-debrief" aria-labelledby="pzDiscovery"><h2 id="pzDiscovery">${I.T("What you discovered", "Lo que descubriste")}</h2>${solvedDetail(I, p, state.notebook?.[p.id]?.sentence)}</section>
  <nav class="gm-actions pz-next" aria-label="${I.S("Continue playing", "Continuar jugando")}">
    ${next ? html`<a class="btn btn-primary" href="${BASE}/puzzles/${next.id}?grades=${band}">${I.T("Next challenge", "Siguiente reto")} ${icon("arrow-right")}</a>` : html`<a class="btn btn-primary" href="${BASE}/puzzles?grades=${band}">${I.T("Choose another game", "Elegir otro juego")}</a>`}
    <button class="btn" type="button" data-pz-retry>${I.T("Play again", "Jugar otra vez")}</button>
  </nav>
  <details class="pz-bonus" ${state.notebook?.[p.id]?.reason != null ? "open" : ""}><summary>${I.T("Bonus: make it yours", "Extra: hazlo tuyo")}</summary>${extension(I, p, state)}</details>`;
}

function playHTML(p, state, puzzles, band) {
  const solvedNow = state.solved[p.id];
  const showSolved = Boolean(solvedNow && !state.open[p.id]);
  const draft = attemptOf(state, p.id);
  // Recover a completed board for old saves too; completed attempts previously lost their tiles.
  const a = showSolved ? { ...draft,
    placed: p.type === "order" ? (() => { const used = new Set(); const answer = p.answers.find((words) => buildSentence(words, p.end) === state.notebook?.[p.id]?.sentence) || p.answers[0]; return answer.map((word) => { const i = p.tiles.findIndex((tile, n) => tile === word && !used.has(n)); used.add(i); return i; }); })() : [],
    picks: p.type === "grid" ? gridSolutions(p)[0] : {},
    odd: p.type === "odd" ? p.answer : null,
  } : draft;
  const series = forBand(puzzles, band).filter((q) => q.type === p.type).sort((x, y) => x.rank - y.rank);
  const position = series.findIndex((q) => q.id === p.id);
  const sequence = [...series.slice(position + 1), ...series.slice(0, position)];
  const next = sequence.find((q) => !state.solved[q.id]) || null;
  const solvedCount = series.filter((q) => state.solved[q.id]).length;
  const body = { order: orderBody, grid: gridBody, odd: oddBody }[p.type](p, a, showSolved);
  const left = MAX_HINTS - a.hints;
  return html`<div class="pz-world pz-${p.type} ${showSolved ? "pz-is-solved" : ""}">
    <nav class="pz-play-nav" aria-label="${I.S("Game navigation", "Navegación del juego")}"><a href="${BASE}/puzzles?grades=${band}">${icon("arrow-left")} ${I.T("All games", "Todos los juegos")}</a><span>${gameName(I, p.type)}</span><span>${I.T(`Challenge ${position + 1} of ${series.length}`, `Reto ${position + 1} de ${series.length}`)}</span><button class="pz-sound" type="button" data-pz-sound aria-pressed="${!SoundEngine.isMuted()}">${SoundEngine.isMuted() ? I.T("Sound off", "Sonido desactivado") : I.T("Sound on", "Sonido activado")}</button></nav>
    <header class="pz-play-hero"><div><p class="pz-eyebrow">${p.skill ? I.TO(p.skill) : gameName(I, p.type)}</p><h1 tabindex="-1">${p.title}</h1><p class="lead">${p.prompt}</p></div><div class="pz-level"><span>${I.T(`${solvedCount} solved`, `${solvedCount} resueltos`)}</span><progress value="${solvedCount}" max="${series.length}" aria-label="${I.S("Game progress", "Progreso del juego")}"></progress><span>${rankLabel(p.rank)}</span></div></header>
    ${steps(I, p, a, showSolved)}
    ${showSolved ? solvedHTML(p, solvedNow, next, band, state) : ""}
    ${showSolved ? html`<details class="pz-board-review"><summary>${I.T("Review the completed board", "Ver el tablero resuelto")}${html`<span class="pz-sr">: ${p.title}</span>`}</summary><section class="panel gm-play pz-play-board" aria-label="${I.S("Completed puzzle", "Rompecabezas resuelto")}">${body}</section></details>` : html`<section class="panel gm-play pz-play-board" aria-label="${I.S("Puzzle", "Rompecabezas")}">
      ${body}
      ${a.missText && !showSolved ? html`<p class="feedback is-hint pz-feedback" role="status" tabindex="-1">${icon("bulb")} ${a.missText}</p>` : ""}
    </section>`}
    ${showSolved ? "" : html`
      <details class="panel gm-hints pz-support" ${a.hints ? "open" : ""}><summary>${icon("bulb")} ${I.T("Need a nudge?", "¿Necesitas una pista?")}</summary>
        ${p.strategy ? html`<p>${I.TO(p.strategy)}</p>` : ""}
        <ol>${p.hints.slice(0, a.hints).map((hint) => html`<li>${hint}</li>`)}</ol>
        <button class="btn" type="button" data-pz-hint ${left ? "" : "disabled"}>${left ? I.T(`Show a hint (${left} left)`, `Mostrar una pista (quedan ${left})`) : I.T("All hints shown", "Todas las pistas mostradas")}</button>
        <p class="pz-quiet">${I.T("Use help whenever you need it. You can revise and try again.", "Usa ayuda cuando la necesites. Puedes revisar e intentarlo otra vez.")}</p>
      </details>`}
  </div>`;
}

export async function render(ctx) {
  I = i18nFor(ctx);
  setComponentsI18n(I);
  const band = bandKey(ctx.band);
  const data = await loadPuzzles();
  DATA = data;
  const state = load();
  const p = ctx.route.id ? data.puzzles.find((q) => q.id === ctx.route.id) : null;
  const crumbs = [
    [I.S("Lab", "Laboratorio"), `${BASE}/?grades=${band}`],
    [I.S("Puzzle Den", "Rincón de rompecabezas"), p ? `${BASE}/puzzles?grades=${band}` : null],
    ...(p ? [[p.title, null]] : []),
  ];
  return {
    title: p ? p.title : I.S("Puzzle Den", "Rincón de rompecabezas"),
    chrome: p ? "activity" : undefined,
    html: html`${workshopCSS()}${crumbsHTML(crumbs)}${p ? playHTML(p, state, data.puzzles, band) : listHTML(data.puzzles, state, band)}`,
  };
}

// ---- events: attempts are saved after every action, so a reload keeps hints and misses
const attemptOf = (state, id) => {
  const a = { ...freshAttempt(), ...state.open[id] };
  const p = DATA?.puzzles.find((q) => q.id === id);
  if (p?.type === "order") a.placed = [...new Set(a.placed)].filter((i) => i >= 0 && i < p.tiles.length);
  return a;
};
const withAttempt = (state, id, a) => ({ ...state, open: { ...state.open, [id]: a } });

function checkResult(ctx, p, state, a) {
  const done = {
    order: () =>
      checkOrder(
        p,
        a.placed.map((i) => p.tiles[i]),
      ),
    grid: () => checkGrid(p, a.picks),
    odd: () => checkOdd(p, a.odd),
  }[p.type]();
  if (done) {
    const next = recordSolve(state, p.id, a, todayISO());
    if (p.type === "order") next.notebook = { ...next.notebook, [p.id]: { ...next.notebook[p.id], sentence: buildSentence(a.placed.map((i) => p.tiles[i]), p.end) } };
    award(ctx, `puzzle:${p.id}`, next.solved[p.id].stars, "Puzzle solved");
    try {
      SoundEngine.unlock();
      SoundEngine.playCorrect(1);
      recordRoundOutcome({
        gameId: "puzzle-den",
        band: ctx.band,
        itemId: p.id,
        skill: p.type === "order" ? "Writing" : "Reading",
        ok: true,
        first: a.misses === 0 && a.hints === 0,
        revised: a.misses > 0,
        prompt: p.title,
      });
    } catch {}
    return next;
  }
  try {
    SoundEngine.unlock();
    SoundEngine.playError();
  } catch {}
  const missText =
    p.type === "grid" && !gridComplete(p, a.picks)
      ? I.S(
          "Choose something for every person, and use each option once.",
          "Elige algo para cada persona y usa cada opción una sola vez.",
        )
      : p.type === "grid"
        ? I.S(
            `Not yet. These clues are not all true in your answer: ${brokenClues(p, a.picks)
              .map((i) => i + 1)
              .join(", ")}. Reread them.`,
            `Todavía no. Estas pistas no se cumplen en tu respuesta: ${brokenClues(p, a.picks)
              .map((i) => i + 1)
              .join(", ")}. Vuelve a leerlas.`,
          )
        : p.type === "odd"
          ? (p.choiceFeedback?.[a.odd] ? I.S(p.choiceFeedback[a.odd].en, p.choiceFeedback[a.odd].es) : I.S(
              "Not that one. Find the rule that three of the words share.",
              "No es esa. Busca la regla que comparten tres de las palabras.",
            ))
          : I.S(
              "Not yet. Read your sentence aloud. Does it sound right? Move the tiles and try again.",
              "Todavía no. Lee tu oración en voz alta. ¿Suena bien? Mueve las fichas e inténtalo otra vez.",
            );
  announce(missText);
  // An unfinished grid is not a wrong answer, so it costs no star.
  const incomplete = p.type === "grid" && !gridComplete(p, a.picks);
  return withAttempt(state, p.id, { ...a, misses: a.misses + (incomplete ? 0 : 1), missText });
}

export function onClick(event, ctx) {
  const button = event.target.closest("button");
  if (!button || !DATA || !ctx.route.id) return false;
  const p = DATA.puzzles.find((q) => q.id === ctx.route.id);
  if (!p) return false;
  let state = load();
  const solved = state.solved[p.id] && !state.open[p.id];
  const a = attemptOf(state, p.id);
  if (button.hasAttribute("data-pz-sound")) {
    SoundEngine.toggleMute();
    ctx.rerender();
    return true;
  }
  if (button.hasAttribute("data-pz-listen")) {
    if (!("speechSynthesis" in window)) return true;
    const sentence = buildSentence(a.placed.map((i) => p.tiles[i]), a.placed.length === p.tiles.length ? p.end : "");
    speak(sentence, { lang: "en-US", volume: SoundEngine.getVolumes().speech }).catch(() =>
      announce(I.S("Read the sentence aloud, or ask a partner to read it with you.", "Lee la oración en voz alta o pídele a un compañero que la lea contigo.")),
    );
    return true;
  }
  if (button.hasAttribute("data-pz-reason-check")) {
    const note = state.notebook[p.id] || {};
    if (!Number.isInteger(note.reason)) return true;
    save({ ...state, notebook: { ...state.notebook, [p.id]: { ...note, checked: true } } });
    ctx.rerender();
    return true;
  }
  if (button.hasAttribute("data-pz-retry")) state = withAttempt(state, p.id, freshAttempt());
  else if (solved) return false;
  else if (button.hasAttribute("data-pz-tile")) {
    const tile = Number(button.dataset.pzTile);
    if (!Number.isInteger(tile) || tile < 0 || tile >= p.tiles.length || a.placed.includes(tile)) return true;
    const placed = [...a.placed];
    placed.splice(a.insert == null ? placed.length : Math.min(a.insert, placed.length), 0, tile);
    state = withAttempt(state, p.id, { ...a, placed, insert: null, missText: "" });
  }
  else if (button.hasAttribute("data-pz-group")) {
    const index = Number(button.dataset.pzGroup);
    const group = a.group || [];
    if (!Number.isInteger(index) || index < 0 || index >= p.words.length) return true;
    state = withAttempt(state, p.id, { ...a, group: group.includes(index) ? group.filter((i) => i !== index) : group.length < 3 ? [...group, index] : group });
  }
  else if (button.hasAttribute("data-pz-use-group")) {
    if (a.group?.length !== 3) return true;
    state = withAttempt(state, p.id, { ...a, odd: p.words.findIndex((_, i) => !a.group.includes(i)), missText: "" });
  }
  else if (button.hasAttribute("data-pz-insert"))
    state = withAttempt(state, p.id, { ...a, insert: Number(button.dataset.pzInsert) });
  else if (button.hasAttribute("data-pz-tool"))
    state = withAttempt(state, p.id, { ...a, tool: button.dataset.pzTool });
  else if (button.hasAttribute("data-pz-reset-grid"))
    state = withAttempt(state, p.id, { ...a, picks: {}, exclusions: [], clueNotes: [], missText: "" });
  else if (button.hasAttribute("data-pz-cell")) {
    const [row, col] = button.dataset.pzCell.split(":").map(Number);
    const person = p.people[row];
    const option = p.options[col];
    if (!person || !option) return true;
    const key = `${row}:${col}`;
    const picks = { ...a.picks };
    let exclusions = a.exclusions || [];
    if (a.tool === "exclude") {
      exclusions = exclusions.includes(key) ? exclusions.filter((x) => x !== key) : [...exclusions, key];
      if (picks[person] === option) delete picks[person];
    } else if (picks[person] === option) delete picks[person];
    else {
      for (const name of p.people) if (picks[name] === option) delete picks[name];
      picks[person] = option;
      exclusions = exclusions.filter((x) => x !== key);
    }
    state = withAttempt(state, p.id, { ...a, picks, exclusions, missText: "" });
    announce(I.S(`${person}: ${option}. ${picks[person] === option ? "Matched" : exclusions.includes(key) ? "Ruled out" : "Cleared"}.`, `${person}: ${option}. ${picks[person] === option ? "Unidos" : exclusions.includes(key) ? "Descartado" : "Borrado"}.`));
  }
  else if (button.hasAttribute("data-pz-remove"))
    state = withAttempt(state, p.id, {
      ...a,
      placed: a.placed.filter((_, i) => i !== Number(button.dataset.pzRemove)),
      insert: null,
      missText: "",
    });
  else if (button.hasAttribute("data-pz-undo"))
    state = withAttempt(state, p.id, { ...a, placed: a.placed.slice(0, -1), insert: null, missText: "" });
  else if (button.hasAttribute("data-pz-clear"))
    state = withAttempt(state, p.id, { ...a, placed: [], insert: null, missText: "" });
  else if (button.hasAttribute("data-pz-hint"))
    state = withAttempt(state, p.id, { ...a, hints: Math.min(MAX_HINTS, a.hints + 1) });
  else if (button.hasAttribute("data-pz-check")) state = checkResult(ctx, p, state, a);
  else return false;
  save(state);
  Promise.resolve(ctx.rerender()).then(() => {
    if (button.hasAttribute("data-pz-check")) document.querySelector(".pz-feedback, .pz-victory")?.focus({ preventScroll: true });
    else if (button.hasAttribute("data-pz-tile")) document.querySelector("[data-pz-tile]:not(:disabled), [data-pz-check]")?.focus({ preventScroll: true });
    else if (button.hasAttribute("data-pz-remove")) document.querySelector("[data-pz-remove], [data-pz-tile]:not(:disabled)")?.focus({ preventScroll: true });
  });
  return true;
}

export function onChange(event, ctx) {
  const target = event.target;
  if (!DATA || !ctx.route.id) return;
  const p = DATA.puzzles.find((q) => q.id === ctx.route.id);
  if (!p) return;
  const state = load();
  const a = attemptOf(state, p.id);
  if (target.matches("[data-pz-reason]")) {
    const note = state.notebook[p.id] || {};
    save({ ...state, notebook: { ...state.notebook, [p.id]: { ...note, reason: Number(target.value), checked: false } } });
    ctx.rerender();
  } else if (state.solved[p.id] && !state.open[p.id]) return;
  else if (target.matches("[data-pz-clue]")) {
    const i = Number(target.dataset.pzClue);
    const notes = a.clueNotes || [];
    save(withAttempt(state, p.id, { ...a, clueNotes: target.checked ? [...new Set([...notes, i])] : notes.filter((n) => n !== i) }));
    ctx.rerender();
  } else if (target.matches("[data-pz-select]")) {
    const picks = { ...a.picks };
    if (target.value) picks[target.dataset.pzSelect] = target.value;
    else delete picks[target.dataset.pzSelect];
    save(withAttempt(state, p.id, { ...a, picks, listMode: true, missText: "" }));
    ctx.rerender();
  } else if (target.matches("[data-pz-odd]")) {
    save(withAttempt(state, p.id, { ...a, odd: Number(target.value), missText: "" }));
    ctx.rerender();
  }
}

export function onInput(event, ctx) {
  if (!event.target.matches("[data-pz-draft]") || !ctx.route.id) return;
  const state = load();
  const id = ctx.route.id;
  save({ ...state, notebook: { ...state.notebook, [id]: { ...state.notebook[id], draft: event.target.value.slice(0, 1200) } } });
  const status = document.querySelector("[data-pz-save-note]");
  if (status) status.textContent = I.S("Saved on this browser. Writing practice is not automatically graded.", "Guardado en este navegador. La práctica escrita no se califica automáticamente.");
}

export function unmount() {
  stopSpeech();
}
