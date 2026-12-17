// Episode Maker (flag memorable_episode_maker): /path/<band>/maker and /path/<band>/premiere. A student builds a 4-8 panel branching
// episode from the city art kit with one language task and two endings, saves it as a .bridge file, and a teacher plays it on the
// projector. The form is the editor: every choice is a labeled control, and the picture beside it is a live preview of the same state.
// Everything stays on this device: no request is made here.
import { i18nFor } from "../i18n.js";
import { getStudentName } from "../store.js";
import { announce, html, icon, raw, toHtml } from "../util.js";
import { panelArt } from "./art-places.js";
import { FILE_EXT, KLUS, LIMITS, PROBLEM_TEXT, blankEpisode, blankPanel, feedbackOf, fileNameOf, fixDraft, problems, storyText, tidied, toFileText } from "./bridge-file.js";
import { FRAMES } from "../lang/lexicon.js";
import { CAST_LABEL, PLACE_LABEL, POSE_LABEL, PROP_LABEL, TILO_POSES, TIME_LABEL, altOf } from "./maker-labels.js";
import { MAX_SHELF, addToShelf, clearShelf, dropDraft, dropFromShelf, loadDrafts, loadShelf, makerOn, newDraft, recordMade, saveDraft } from "./maker-store.js";
import { CAST, PLACES, POSES, PROPS, TIMES } from "./names.js";
import { pathHref } from "./load.js";
import { backHTML } from "./screens.js";
import { FILE_ACCEPT, download, importNote, printHTML, readEpisodes, shelfHTML, startWalk, walkAct, walkAnswer, walkHTML } from "./premiere-ui.js";

export { makerOn };
let S = null; // { room, band, view, draft, step, W, note, ep (printing), back }
let off = null; // AbortController of the listeners on this page
let root = null;
let ctxNow = null;

const KLU_TEXT = { narrate: ["Tell what happened", "Contar qué pasó"], inform: ["Tell about something", "Informar sobre algo"], explain: ["Explain how or why", "Explicar cómo o por qué"], argue: ["Give an opinion with reasons", "Dar una opinión con razones"] };
const GROUP = { open: ["Opening", "Inicio"], strong: ["Ending 1: the answer has every word", "Final 1: la respuesta tiene todas las palabras"], weak: ["Ending 2: the answer is missing a word", "Final 2: a la respuesta le falta una palabra"] };
const GROUP_KEY = { o: "open", s: "strong", w: "weak" };
const panelsOf = (ep, g) => (g === "open" ? ep.open : ep[g].panels);
const stepRef = (ep, step) => (/^[osw]\d$/.test(step) ? { g: GROUP_KEY[step[0]], i: Number(step[1]) } : null);
const stepOf = (g, i) => `${g[0]}${i}`;
/** The first few words of a panel, cut at a word. */
const snip = (t) => (t.length <= 16 ? t : `${t.slice(0, 16).replace(/\s+\S*$/, "")}…`);
const total = (ep) => ep.open.length + ep.strong.panels.length + ep.weak.panels.length;
const lang = (I) => (I.spanish ? 1 : 0);
const lab = (I, pair) => I.S(pair[0], pair[1]);

/** The step a problem lives on, so the checklist can take the person to it. */
const stepFor = (at) => {
  const m = /^(open|strong|weak) (\d)/.exec(at);
  if (m) return stepOf(m[1], Number(m[2]));
  return /^(ask|need|made|strong sample|weak sample)/.test(at) ? "q" : "start";
};

// ── first paint and the room ─────────────────────────────────────────────────
export function pageHTML(I, room, band) {
  if (!S || S.room !== room || S.band !== band) S = { room, band, view: room === "maker" ? "home" : "shelf", step: "start", note: "" };
  return viewHTML(I);
}
function viewHTML(I) {
  const { room, view } = S;
  if (view === "walk") return walkHTML(I, S.W);
  if (view === "print") return html`${printHTML(I, S.ep)}<p class="bc-go no-print"><button type="button" class="btn" data-mk="close-print" data-fk="back">${I.T("Back", "Volver")}</button></p>`;
  if (room === "premiere") return shelfHTML(I, { band: S.band, items: loadShelf(), note: S.note });
  return view === "edit" ? editHTML(I) : homeHTML(I);
}
function paint(focus) {
  const I = i18nFor(ctxNow);
  root.innerHTML = toHtml(viewHTML(I));
  const to = (focus && root.querySelector(`[data-fk="${CSS.escape(focus)}"]`)) || root.querySelector("[data-bc-focus]");
  to?.focus({ preventScroll: Boolean(focus) });
  if (!focus) window.scrollTo({ top: 0, behavior: "instant" });
}
export function mountRoom(rootEl, ctx) {
  closeRoom(false);
  root = rootEl;
  ctxNow = ctx;
  off = new AbortController();
  const o = { signal: off.signal };
  root.addEventListener("click", onClick, o);
  root.addEventListener("input", onField, o);
  root.addEventListener("change", onChange, o);
  root.addEventListener("submit", onSubmit, o);
  root.addEventListener("keydown", onKey, o);
}
export function closeRoom(clear = true) {
  off?.abort();
  off = null;
  if (clear) S = null;
}

// ── the home of the maker: new, open a file, my drafts ───────────────────────
function homeHTML(I) {
  const drafts = loadDrafts();
  return html`<div class="bc bc-maker">${backHTML(I, S.band)}<h1 tabindex="-1" data-bc-focus>${I.T("Make an episode", "Haz un episodio")}</h1>
    <p>${I.T("Build a short story for Bridge City: 4 to 8 pictures, one question for the reader, and two endings. Then save it as a file and give it to your teacher.", "Crea una historia corta para Ciudad Puente: de 4 a 8 dibujos, una pregunta para quien lea y dos finales. Luego guárdala como archivo y dásela a tu docente.")}</p>
    <p class="bc-small">${I.T("Your episode stays on this device until you save a file. Nothing is uploaded.", "Tu episodio se queda en este dispositivo hasta que guardes un archivo. No se sube nada.")}</p>
    <p class="bc-go"><button type="button" class="btn btn-primary btn-big" data-mk="new" data-fk="new">${icon("writing")} ${I.T("Start a new episode", "Empezar un episodio nuevo")}</button></p>
    <p><label for="mkOpen"><strong>${I.T("Or open an episode file", "O abre un archivo de episodio")}</strong></label><br /><input id="mkOpen" type="file" accept="${FILE_ACCEPT}" data-mk-file="maker" /></p>
    <p role="status" class="bc-small" data-mk-note>${S.note}</p>
    ${drafts.length ? html`<section aria-labelledby="mkDr"><h2 id="mkDr">${I.T("My drafts", "Mis borradores")}</h2><ul class="bc-shelf" role="list">${drafts.map((d) => html`<li><div><strong>${d.ep.title || I.S("Untitled", "Sin título")}</strong><br /><span class="bc-small">${total(d.ep)} ${I.T("panels", "viñetas")}</span></div>
      <p class="bc-go"><button type="button" class="btn btn-primary" data-mk="open" data-v="${d.id}">${I.T("Keep working", "Seguir")}<span class="visually-hidden">: ${d.ep.title}</span></button> <button type="button" class="btn" data-mk="drop" data-v="${d.id}">${I.T("Delete", "Borrar")}<span class="visually-hidden">: ${d.ep.title}</span></button></p></li>`)}</ul></section>` : ""}
    <p class="bc-small"><a href="${pathHref(S.band, "premiere")}">${I.T("For teachers: Friday premiere", "Para docentes: estreno del viernes")}</a></p></div>`;
}

// ── the editor ───────────────────────────────────────────────────────────────
const sel = (I, id, field, label, items, cur, text, extra = "") => html`<label for="${id}">${label}</label> <select id="${id}" data-mk-f="${field}" data-fk="${id}" ${raw(extra)}>${items.map(([v, t]) => html`<option value="${v}" ${raw(v === cur ? "selected" : "")}>${t}</option>`)}</select>`;

function mapHTML(I, ep) {
  const row = (step, text) => html`<li><button type="button" class="btn small${S.step === step ? " btn-primary" : ""}" data-mk="step" data-v="${step}" ${S.step === step ? raw('aria-current="step"') : ""}>${text}</button></li>`;
  const group = (g) => panelsOf(ep, g).map((p, i) => row(stepOf(g, i), `${lab(I, GROUP[g]).split(":")[0]} · ${i + 1}${p.t ? `: ${snip(p.t)}` : ""}`));
  return html`<nav aria-label="${I.S("Story map", "Mapa de la historia")}"><ol class="bc-map-list" role="list">${row("start", I.T("Title", "Título"))}${group("open")}${row("q", I.T("The question", "La pregunta"))}${group("strong")}${group("weak")}${row("check", I.T("Check and save", "Revisar y guardar"))}</ol></nav>`;
}
function panelForm(I, ep) {
  const { g, i } = stepRef(ep, S.step);
  const list = panelsOf(ep, g);
  const p = list[i];
  const free = (who) => CAST.filter((c) => c === who || !p.cast.some((x) => x[0] === c));
  const [lo] = g === "open" ? LIMITS.open : LIMITS.branch;
  const hi = g === "open" ? LIMITS.open[1] : LIMITS.branch[1];
  const frames = ep.made === "alone" ? [] : FRAMES[{ narrate: "Narrate", inform: "Inform", explain: "Explain", argue: "Argue" }[ep.klu]]?.guided || [];
  return html`<h2 tabindex="-1" data-bc-focus>${lab(I, GROUP[g]).split(":")[0]} · ${I.T(`panel ${i + 1} of ${list.length}`, `viñeta ${i + 1} de ${list.length}`)}</h2>
    ${g !== "open" ? html`<p class="bc-small">${I.T("The listener half understands. Nobody is blamed, and nobody is shamed.", "Quien escucha entiende a medias. Nadie tiene la culpa y nadie queda en vergüenza.")}</p>` : ""}
    <div class="bc-mk-edit"><div class="bc-pic" role="img" data-mk-preview aria-label="${altOf(p, lang(I))}">${raw(panelArt(p, ep.band, { stage: 2, extra: 6 }))}</div>
    <div class="bc-mk-fields">
      <p>${sel(I, "mkAt", "p.at", I.T("Where", "Dónde"), PLACES.map((v) => [v, lab(I, PLACE_LABEL[v])]), p.at)}</p>
      <p>${sel(I, "mkTime", "p.time", I.T("When", "Cuándo"), TIMES.map((v) => [v, lab(I, TIME_LABEL[v])]), p.time)}</p>
      <fieldset><legend>${I.T("Who is there (1 to 3)", "Quién está (de 1 a 3)")}</legend>${p.cast.map(([who, pose], n) => html`<p>${sel(I, `mkWho${n}`, `p.who.${n}`, I.T(`Character ${n + 1}`, `Personaje ${n + 1}`), free(who).map((v) => [v, CAST_LABEL[v]]), who)} ${sel(I, `mkPose${n}`, `p.pose.${n}`, I.T("Pose", "Pose"), (who === "tilo" ? TILO_POSES : POSES).map((v) => [v, lab(I, POSE_LABEL[v])]), pose)}
        ${p.cast.length > 1 ? html`<button type="button" class="btn small" data-mk="cast-del" data-v="${n}">${I.T("Take out", "Quitar")}<span class="visually-hidden"> ${CAST_LABEL[who]}</span></button>` : ""}</p>`)}
        ${p.cast.length < LIMITS.cast ? html`<button type="button" class="btn small" data-mk="cast-add" data-fk="cast-add">${I.T("Add a character", "Añadir un personaje")}</button>` : ""}</fieldset>
      <fieldset><legend>${I.T("Things in the picture (up to 3)", "Cosas en el dibujo (hasta 3)")}</legend>${[0, 1, 2].map((n) => html`<p>${sel(I, `mkProp${n}`, "p.prop", I.T(`Thing ${n + 1}`, `Cosa ${n + 1}`), [["", I.S("None", "Ninguna")], ...PROPS.map((v) => [v, lab(I, PROP_LABEL[v])])], p.props[n] || "", "", "data-mk-prop")}</p>`)}</fieldset>
      <p><label for="mkT">${I.T("What the story says", "Lo que dice la historia")}</label><br /><textarea id="mkT" rows="3" maxlength="${LIMITS.t}" data-mk-f="p.t" data-fk="mkT">${p.t}</textarea></p>
      ${frames.length ? html`<p class="bc-small">${I.T("Sentence starters:", "Comienzos de oración:")} ${frames.map((f) => html`<q lang="en">${f}</q> `)}</p>` : ""}
      <p>${sel(I, "mkSay", "p.sayWho", I.T("Someone says something", "Alguien dice algo"), [["", I.S("Nobody", "Nadie")], ...p.cast.map(([c]) => [c, CAST_LABEL[c]])], p.say?.[0] || "")}
        <br /><label for="mkSayT">${I.T("What they say", "Lo que dice")}</label> <input id="mkSayT" type="text" maxlength="${LIMITS.say}" data-mk-f="p.sayT" value="${p.say?.[1] || ""}" ${p.say ? "" : raw("disabled")} /></p>
    </div></div>
    <p class="bc-go">${g === "open" || list.length < hi ? html`<button type="button" class="btn" data-mk="panel-add" data-fk="panel-add" ${total(ep) >= LIMITS.total[1] || list.length >= hi ? raw('aria-disabled="true"') : ""}>${I.T("Add a panel after this one", "Añadir una viñeta después de esta")}</button>` : ""}
      <button type="button" class="btn" data-mk="panel-del" data-fk="panel-del" ${list.length <= lo ? raw('aria-disabled="true"') : ""}>${I.T("Delete this panel", "Borrar esta viñeta")}</button></p>`;
}
function questionForm(I, ep) {
  return html`<h2 tabindex="-1" data-bc-focus>${I.T("The question and the two endings", "La pregunta y los dos finales")}</h2>
    <p>${I.T("Your reader answers one question in a sentence. If the sentence has every word you ask for, the story goes to Ending 1. If a word is missing, it goes to Ending 2.", "Quien lea responde una pregunta con una oración. Si la oración tiene todas las palabras que pides, la historia va al Final 1. Si falta una palabra, va al Final 2.")}</p>
    <p><label for="mkAsk">${I.T("The question", "La pregunta")}</label><br /><input id="mkAsk" type="text" maxlength="${LIMITS.ask}" data-mk-f="ask" data-fk="mkAsk" value="${ep.ask}" /></p>
    <fieldset><legend>${I.T("Words the answer needs (1 to 3). Use a/b when either word works.", "Palabras que necesita la respuesta (de 1 a 3). Usa a/b cuando sirva cualquiera.")}</legend>${ep.need.map((w, n) => html`<p><label for="mkNeed${n}">${I.T(`Word ${n + 1}`, `Palabra ${n + 1}`)}</label> <input id="mkNeed${n}" type="text" maxlength="${LIMITS.need}" data-mk-f="need.${n}" value="${w}" /> ${ep.need.length > 1 ? html`<button type="button" class="btn small" data-mk="need-del" data-v="${n}">${I.T("Take out", "Quitar")}<span class="visually-hidden"> ${n + 1}</span></button>` : ""}</p>`)}
      ${ep.need.length < LIMITS.needs ? html`<button type="button" class="btn small" data-mk="need-add" data-fk="need-add">${I.T("Add a word", "Añadir una palabra")}</button>` : ""}</fieldset>
    <p><label for="mkS">${I.T("An answer that has every word (Ending 1)", "Una respuesta con todas las palabras (Final 1)")}</label><br /><input id="mkS" type="text" maxlength="${LIMITS.sample}" data-mk-f="sample.strong" value="${ep.strong.sample}" /></p>
    <p><label for="mkW">${I.T("An answer that is missing a word (Ending 2)", "Una respuesta a la que le falta una palabra (Final 2)")}</label><br /><input id="mkW" type="text" maxlength="${LIMITS.sample}" data-mk-f="sample.weak" value="${ep.weak.sample}" /></p>
    <fieldset><legend>${I.T("How did you write your story?", "¿Cómo escribiste tu historia?")}</legend>
      <label class="bc-bin"><input type="radio" name="mkMade" value="help" data-mk-f="made" ${ep.made === "help" ? raw("checked") : ""} /> ${I.T("With help: show sentence starters.", "Con ayuda: mostrar comienzos de oración.")}</label>
      <label class="bc-bin"><input type="radio" name="mkMade" value="alone" data-mk-f="made" ${ep.made === "alone" ? raw("checked") : ""} /> ${I.T("On my own: no starters. This is saved as work I did on my own.", "Por mi cuenta: sin comienzos. Se guarda como trabajo hecho por mi cuenta.")}</label></fieldset>`;
}
function startForm(I, ep) {
  return html`<h2 tabindex="-1" data-bc-focus>${I.T("Your episode", "Tu episodio")}</h2>
    <p><label for="mkTitle">${I.T("Title", "Título")}</label><br /><input id="mkTitle" type="text" maxlength="${LIMITS.title}" data-mk-f="title" data-fk="mkTitle" value="${ep.title}" /></p>
    <p><label for="mkBy">${I.T("Your name on it (a nickname is fine, or leave it empty)", "Tu nombre en el episodio (un apodo sirve, o déjalo vacío)")}</label><br /><input id="mkBy" type="text" maxlength="${LIMITS.by}" data-mk-f="by" value="${ep.by}" /></p>
    <p>${sel(I, "mkKlu", "klu", I.T("What is your story for?", "¿Para qué es tu historia?"), KLUS.map((v) => [v, lab(I, KLU_TEXT[v])]), ep.klu)}</p>
    <p class="bc-small">${I.T("Use plain words. Links, addresses and symbols like < > & @ cannot go in an episode.", "Usa palabras sencillas. Los enlaces, las direcciones y símbolos como < > & @ no pueden ir en un episodio.")}</p>`;
}
function checkForm(I, ep) {
  const t = tidied(ep);
  const bad = problems(t);
  const text = storyText(t);
  const fb = text ? feedbackOf(t, text) : null;
  const ready = bad.length === 0;
  return html`<h2 tabindex="-1" data-bc-focus>${I.T("Check and save", "Revisar y guardar")}</h2>
    ${ready ? html`<p role="status">${icon("check")} ${I.T("Your episode is whole. You can play it, print it or save it.", "Tu episodio está completo. Puedes jugarlo, imprimirlo o guardarlo.")}</p>`
      : html`<section aria-labelledby="mkTodo"><h3 id="mkTodo">${I.T("Still to do", "Falta por hacer")}</h3><ul>${[...new Map(bad.map((b) => [`${b.code}:${stepFor(b.at)}`, b])).values()].map((b) => html`<li>${lab(I, PROBLEM_FOR(b.code))} <button type="button" class="btn small" data-mk="step" data-v="${stepFor(b.at)}">${I.T("Go there", "Ir allí")}</button></li>`)}</ul></section>`}
    ${fb ? html`<section aria-labelledby="mkFb"><h3 id="mkFb">${I.T("About your writing", "Sobre tu escritura")}</h3><p class="bc-small">${I.T("This checker runs on this device. It does not give a score. It does not catch every error, so read your story aloud too.", "Este revisor funciona en este dispositivo. No da calificación. No detecta todos los errores, así que lee tu historia en voz alta también.")}</p>
      ${fb.strengths.length ? html`<ul lang="en">${fb.strengths.map((s) => html`<li>${s}</li>`)}</ul>` : ""}
      ${fb.moves.length ? html`<h4>${I.T("Try next", "Prueba después")}</h4><ul lang="en">${fb.moves.map((m) => html`<li><strong>${m.title}.</strong> ${m.ask}${m.frame ? html` <q>${m.frame}</q>` : ""}</li>`)}</ul>` : ""}
      ${fb.fixes.length ? html`<h4>${I.T("Read these parts aloud", "Lee estas partes en voz alta")}</h4><ul lang="en">${fb.fixes.map((f) => html`<li><q>${f.text}</q> (${f.name})</li>`)}</ul>` : ""}
      <p class="bc-small">${fb.stage === "independent" ? I.T("You chose On my own, so no sentence starters are shown.", "Elegiste Por mi cuenta, así que no se muestran comienzos de oración.") : I.T("You chose With help.", "Elegiste Con ayuda.")}</p></section>` : ""}
    <p class="bc-go"><button type="button" class="btn" data-mk="play" data-fk="play" ${ready ? "" : raw('aria-disabled="true"')}>${icon("play")} ${I.T("Play my episode", "Jugar mi episodio")}</button>
      <button type="button" class="btn" data-mk="print" data-fk="print" ${ready ? "" : raw('aria-disabled="true"')}>${icon("print")} ${I.T("Print as a comic", "Imprimir como cómic")}</button>
      <button type="button" class="btn btn-primary" data-mk="save" data-fk="save" ${ready ? "" : raw('aria-disabled="true"')}>${I.T(`Save my episode file (${FILE_EXT})`, `Guardar mi archivo de episodio (${FILE_EXT})`)}</button></p>
    <p role="status" class="bc-small" data-mk-note>${S.note}</p>`;
}
const PROBLEM_FOR = (code) => PROBLEM_TEXT[code] || PROBLEM_TEXT.shape;

function editHTML(I) {
  const ep = S.draft.ep;
  const body = S.step === "start" ? startForm(I, ep) : S.step === "q" ? questionForm(I, ep) : S.step === "check" ? checkForm(I, ep) : panelForm(I, ep);
  return html`<div class="bc bc-maker"><p class="bc-back"><button type="button" class="btn small" data-mk="home">${icon("arrow-left")} ${I.T("My drafts", "Mis borradores")}</button></p>
    <h1>${I.T("Make an episode", "Haz un episodio")}</h1><p class="bc-small">${total(ep)} ${I.T("panels (4 to 8)", "viñetas (de 4 a 8)")} · ${I.T("Saved on this device as you type.", "Se guarda en este dispositivo mientras escribes.")}</p>
    <div class="bc-mk-grid">${mapHTML(I, ep)}<section aria-label="${I.S("Editor", "Editor")}">${body}</section></div></div>`;
}

// ── events ───────────────────────────────────────────────────────────────────
const keep = () => (S?.draft && saveDraft(S.draft) ? true : (announce(i18nFor(ctxNow).S("This device could not keep your draft. Save a file now.", "Este dispositivo no pudo guardar tu borrador. Guarda un archivo ahora."), { tone: "warn" }), false));
const cur = () => {
  const ep = S.draft.ep;
  const r = stepRef(ep, S.step);
  return r ? { ep, g: r.g, i: r.i, p: panelsOf(ep, r.g)[r.i] } : { ep };
};
function preview() {
  const { ep, p } = cur();
  const box = root.querySelector("[data-mk-preview]");
  if (!p || !box) return;
  box.innerHTML = panelArt(p, ep.band, { stage: 2, extra: 6 });
  box.setAttribute("aria-label", altOf(p, lang(i18nFor(ctxNow))));
}
/** A field changed. Returns true when the form must be redrawn (the choices on screen depend on it). */
function setField(path, el) {
  const { ep, p } = cur();
  const v = el.value;
  const [a, b, c] = path.split(".");
  if (a === "title" || a === "by" || a === "ask" || a === "klu") ep[a] = v;
  else if (a === "made") { ep.made = v; return true; }
  else if (a === "need") ep.need[Number(b)] = v;
  else if (a === "sample") ep[b].sample = v;
  else if (a === "p" && p) {
    if (b === "at" || b === "time" || b === "t") p[b] = v;
    else if (b === "who") {
      p.cast[Number(c)][0] = v;
      if (v === "tilo" && !TILO_POSES.includes(p.cast[Number(c)][1])) p.cast[Number(c)][1] = "stand";
      if (p.say && !p.cast.some((x) => x[0] === p.say[0])) delete p.say;
      return true;
    } else if (b === "pose") p.cast[Number(c)][1] = v;
    else if (b === "prop") p.props = [...new Set([...root.querySelectorAll("[data-mk-prop]")].map((x) => x.value).filter(Boolean))];
    else if (b === "sayWho") { if (v) p.say = [v, p.say?.[1] || ""]; else delete p.say; return true; }
    else if (b === "sayT" && p.say) p.say[1] = v;
  }
  return false;
}
function onField(e) {
  const f = e.target.dataset?.mkF;
  if (!f || !S?.draft || e.target.tagName === "SELECT" || e.target.type === "radio") return;
  setField(f, e.target);
  keep();
}
function onChange(e) {
  const t = e.target;
  if (t.dataset?.mkFile) return void importFiles(t);
  const f = t.dataset?.mkF;
  if (!f || !S?.draft) return;
  const redraw = setField(f, t);
  keep();
  if (redraw) paint(t.id || f);
  else preview();
}
const go = (step, focus) => ((S.step = step), keep(), paint(focus));
async function importFiles(input) {
  const I = i18nFor(ctxNow);
  const results = await readEpisodes(input.files);
  if (!S) return;
  if (S.room === "premiere") {
    for (const r of results) if (r.ok) { const a = addToShelf(r.episode); if (!a.ok) { r.ok = false; r.code = "size"; } }
    S.note = importNote(I, results) + (loadShelf().length >= MAX_SHELF ? ` ${I.S("The shelf is full.", "El estante está lleno.")}` : "");
    paint("file");
  } else {
    const r = results[0];
    if (r?.ok) {
      S.draft = newDraft(r.episode);
      S.step = "start";
      S.view = "edit";
      keep();
      paint();
    } else {
      S.note = importNote(I, results);
      paint();
    }
  }
  announce(S.note || "", { toast: false });
}
function onSubmit(e) {
  const f = e.target.closest?.("[data-mk-form]");
  if (!f || !S?.W) return;
  e.preventDefault();
  const I = i18nFor(ctxNow);
  walkAnswer(I, S.W, new FormData(f).get("a"));
  paint(S.W.hint ? "ans" : "");
  if (S.W.hint) announce(S.W.hint, { toast: false });
}
function onKey(e) {
  if (S?.view !== "walk" || S.W.mode !== "class" || e.target.closest("input,textarea,select")) return;
  const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
  if (!dir || (dir > 0 && root.querySelector('[data-mk="w"][data-v="1"][aria-disabled="true"], [data-kind="ask"]'))) return;
  if (walkAct("w", dir, S.W, dir < 0 && S.W.i === 0) !== false) paint("");
}
function onClick(e) {
  const b = e.target.closest?.("[data-mk]");
  if (!b || !S) return;
  const I = i18nFor(ctxNow);
  const act = b.dataset.mk;
  const v = b.dataset.v;
  if (b.getAttribute("aria-disabled") === "true") return void announce(I.S("Finish the missing parts first.", "Primero completa lo que falta."));
  if (S.W && /^w/.test(act)) {
    const r = walkAct(act, v, S.W, false);
    if (r === "leave") { S.W = null; S.view = S.back || (S.room === "maker" ? "edit" : "shelf"); return paint(S.view === "edit" ? "play" : ""); }
    return r === false ? undefined : paint(r);
  }
  switch (act) {
    case "new": { const ep = blankEpisode(S.band); ep.by = getStudentName().slice(0, LIMITS.by); S.draft = newDraft(ep); S.step = "start"; S.view = "edit"; keep(); return paint(); }
    case "open": { const d = loadDrafts().find((x) => x.id === v); if (!d) return; S.draft = { ...d, ep: fixDraft(d.ep) }; S.step = "start"; S.view = "edit"; return paint(); }
    case "drop": dropDraft(v); announce(I.S("Draft deleted.", "Borrador borrado.")); return paint("new");
    case "home": S.view = "home"; return paint();
    case "step": return go(v);
    case "cast-add": { const { p } = cur(); p.cast.push([CAST.find((c) => !p.cast.some((x) => x[0] === c)), "stand"]); keep(); return paint("cast-add"); }
    case "cast-del": { const { p } = cur(); p.cast.splice(Number(v), 1); if (p.say && !p.cast.some((x) => x[0] === p.say[0])) delete p.say; keep(); return paint("cast-add"); }
    case "need-add": S.draft.ep.need.push(""); keep(); return paint(`mkNeed${S.draft.ep.need.length - 1}`);
    case "need-del": S.draft.ep.need.splice(Number(v), 1); keep(); return paint("need-add");
    case "panel-add": { const { ep, g, i } = cur(); panelsOf(ep, g).splice(i + 1, 0, blankPanel(panelsOf(ep, g)[i].at)); S.step = stepOf(g, i + 1); keep(); announce(I.S("Panel added.", "Viñeta añadida.")); return paint(); }
    case "panel-del": { const { ep, g, i } = cur(); panelsOf(ep, g).splice(i, 1); S.step = stepOf(g, Math.max(0, i - 1)); keep(); announce(I.S("Panel deleted.", "Viñeta borrada.")); return paint(); }
    case "play": S.W = startWalk(tidied(S.draft.ep), "preview"); S.back = "edit"; S.view = "walk"; return paint();
    case "print": S.ep = tidied(S.draft.ep); S.back = "edit"; S.view = "print"; return paint();
    case "close-print": S.view = S.back || (S.room === "maker" ? "edit" : "shelf"); return paint(S.view === "edit" ? "print" : "");
    case "save": return save(I);
    case "shelf-play": { const x = loadShelf().find((i) => i.id === v); if (!x) return; S.W = startWalk(x.ep, "class"); S.back = "shelf"; S.view = "walk"; return paint(); }
    case "shelf-print": { const x = loadShelf().find((i) => i.id === v); if (!x) return; S.ep = x.ep; S.back = "shelf"; S.view = "print"; return paint(); }
    case "shelf-drop": dropFromShelf(v); S.note = I.S("Removed from this device.", "Quitado de este dispositivo."); announce(S.note, { toast: false }); return paint("file");
    case "shelf-clear": clearShelf(); S.note = I.S("The shelf is empty.", "El estante está vacío."); announce(S.note, { toast: false }); return paint("file");
  }
}
/** Saves the file the student asked for. The writing is recorded once per change, as counts only: independent when they chose On my own. */
function save(I) {
  const ep = tidied(S.draft.ep);
  if (problems(ep).length) return;
  const sig = `${storyText(ep)}|${ep.made}`;
  if (S.draft.sig !== sig) S.draft = { ...recordMade({ ...S.draft, ep }), sig };
  keep();
  download(fileNameOf(ep), toFileText(ep));
  S.note = I.S(`Saved ${fileNameOf(ep)} to your downloads. Give the file to your teacher.`, `Se guardó ${fileNameOf(ep)} en tus descargas. Dale el archivo a tu docente.`);
  paint("save");
  announce(S.note, { toast: false });
}

// ── doors on the city and the week room ──────────────────────────────────────
/** Adds the Maker's door to the city home and the Friday premiere door to the teacher's week room, when the flag is on. */
export async function mountEntry(rootEl, ctx, I) {
  const band = ctx.route.band;
  if (!(await makerOn(location.search, band))) return;
  if (rootEl.querySelector("[data-mk-door]")) return;
  const room = ctx.route.room;
  const link = (rest, en, es, name) => `<a class="bc-tile" data-mk-door="${rest}" href="${pathHref(band, rest)}"><span><strong>${toHtml(I.T(en, es))}</strong><span class="bc-small">${toHtml(I.T(name[0], name[1]))}</span></span></a>`;
  if (room === "") rootEl.querySelector(".bc-more")?.insertAdjacentHTML("beforeend", link("maker", "Make an episode", "Haz un episodio", ["Your own story, two endings", "Tu propia historia, dos finales"]));
  else if (room === "week") rootEl.querySelector(".bc-drop")?.insertAdjacentHTML("beforeend", `<section><h2>${toHtml(I.T("Friday premiere", "Estreno del viernes"))}</h2><p>${toHtml(I.T("Play the episodes your students made.", "Proyecten los episodios que hicieron sus estudiantes."))}</p>${link("premiere", "Open the premiere shelf", "Abrir el estante del estreno", ["Student .bridge files, on this device", "Archivos .bridge de estudiantes, en este dispositivo"])}</section>`);
}
