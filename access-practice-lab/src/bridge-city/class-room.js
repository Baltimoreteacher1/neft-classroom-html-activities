// The teacher's side: the Week Drop, the class projector session (Story Vote, Fix the Sign, class bridge) and the printable
// episode comic. One device, no accounts, no speed. Every number here is a show of hands that the teacher taps in.
import { BASE, html, icon, raw, todayISO } from "../util.js";
import { panelArt, placeArt } from "./art-places.js";
import { pathHref } from "./load.js";
import { DISTRICTS, PER_WEEK, epId, epNumber, judgeLine, seasonOf, voteOptions, weekOf } from "./model.js";
import { NAMES, panelHTML } from "./player.js";
import { postcardHTML } from "./family.js";
import { backHTML } from "./screens.js";
import { bandState, loadCity, saveCity, trueFacts } from "./state.js";
import { pick, str } from "./task-ui.js";

const CLASS_GOAL = 60; // stones that finish one stage of the class bridge
const art = (ep) => ({ stage: seasonOf(epNumber(ep.id)) - 1 });
export const classOf = (city, band) => (city.extra.klass ||= {})[band] || (city.extra.klass[band] = { next: "", stones: 0, sessions: {} });

// ── projector session ────────────────────────────────────────────────────────
let V = null;
const fresh = (ep) => ({ ep, i: 0, shown: false, votes: [0, 0], path: "", found: new Set(), told: "", stones: 0 });
export const closeProjector = () => (V = null);
function parts(sign) {
  const { ep } = V;
  return [
    ...ep.open.map((p) => ({ k: "panel", p })),
    { k: "task" },
    { k: "vote" },
    ...(V.path ? [...ep[V.path], ...ep.end].map((p) => ({ k: "panel", p })) : []),
    ...(V.path && sign ? [{ k: "sign" }] : []),
    ...(V.path ? [{ k: "stones" }] : []),
  ];
}
const signOf = (signs, ep) => signs.signs.find((s) => s.week === weekOf(epNumber(ep.id)));

export function projectorHTML(I, { ep, signs, calendar }) {
  if (V?.ep !== ep) V = fresh(ep);
  const sign = signOf(signs, ep);
  const list = parts(sign);
  const st = list[V.i];
  const body = { panel: () => panelHTML(I, st.p, ep.band, art(ep)), task: () => taskScreen(I, ep), vote: () => voteScreen(I, ep), sign: () => signScreen(I, sign, signs.rules), stones: () => stonesScreen(I, ep, calendar) }[st.k]();
  const locked = st.k === "vote" && !V.path;
  return html`<div class="bc bc-projector" data-kind="${st.k}"><div class="bc-bar"><h1 class="bc-ep">${pick(I, ep.title)}</h1><p class="bc-small">${V.i + 1} / ${list.length}${V.path ? "" : "+"}</p>
      <button type="button" class="btn small" data-bc="full">${I.T("Full screen", "Pantalla completa")}</button><a class="btn small" href="${pathHref(ep.band, `week/${weekOf(epNumber(ep.id))}`)}">${I.T("Leave", "Salir")}</a></div>
    ${body}
    <div class="bc-nav"><button type="button" class="btn btn-big" data-bc="pj" data-v="-1" data-fk="pj-back" ${V.i ? "" : raw('aria-disabled="true"')}>${I.T("Back", "Atrás")}</button>
      ${V.i < list.length - 1 || locked ? html`<button type="button" class="btn btn-primary btn-big" data-bc="pj" data-v="1" data-fk="pj-next" ${locked ? raw('aria-disabled="true"') : ""}>${I.T("Next", "Siguiente")}</button>` : ""}</div></div>`;
}
const answerText = (t) => ({ choose: () => t.options.find((o) => o.ok).t[0], evidence: () => t.ok.map((i) => t.sentences[i]).join(" "), order: () => t.items.map((o, i) => `${i + 1}. ${o.t[0]}`).join("  "), sort: () => t.bins.map((b) => `${b.t[0]}: ${t.items.filter((o) => o.bin === b.id).map((o) => o.t[0]).join(", ")}`).join(". "), fix: () => t.tokens.map((w, i) => (i === t.at ? t.to : w)).join(" ") })[t.type]();
function taskScreen(I, ep) {
  const t = ep.task;
  const bits = t.options || t.items;
  return html`<section class="bc-class-task"><h2 tabindex="-1" data-bc-focus>${pick(I, t.ask)}</h2>
    ${t.text ? html`<blockquote class="bc-text" lang="en">${t.text[0]}</blockquote>` : ""}${t.clip ? html`<p><strong>${NAMES[t.clip[0]]}:</strong></p><p><button type="button" class="btn btn-big" data-bc="pj-clip">${icon("volume")} ${I.T("Listen together", "Escuchar juntos")}</button></p>` : ""}
    ${bits ? html`<ul class="bc-options" role="list">${[...bits].sort((a, b) => a.t[0].localeCompare(b.t[0])).map((o) => html`<li><span class="bc-option" lang="en">${o.t[0]}</span></li>`)}</ul>` : t.sentences ? html`<ol class="bc-page">${t.sentences.map((x) => html`<li lang="en">${x}</li>`)}</ol>` : html`<p class="bc-fix" lang="en">${t.tokens.join(" ")}</p>`}
    <p>${I.T("Talk with a partner first. Say how you know.", "Primero habla con tu pareja. Di cómo lo sabes.")}</p>
    ${V.shown ? html`<p class="bc-answer" lang="en" role="status">${answerText(t)}</p>` : html`<button type="button" class="btn btn-big" data-bc="pj-show" data-fk="pj-show">${I.T("Show what the class found", "Mostrar lo que encontró la clase")}</button>`}</section>`;
}
function voteScreen(I, ep) {
  const opts = voteOptions(ep);
  const tie = V.votes[0] === V.votes[1];
  return html`<section class="bc-vote"><h2 tabindex="-1" data-bc-focus>${pick(I, ep.line.ask)}</h2>
    <p>${I.T("Read both answers aloud. Raise your hand for one, and give a reason.", "Lean las dos respuestas en voz alta. Levanten la mano por una y den una razón.")}</p>
    <p class="bc-frame" lang="en">I choose ___ because ___. &nbsp; I hear you, and I think ___.</p>
    <ul class="bc-ballot" role="list">${opts.map((o, i) => html`<li><p class="bc-ballot-text" lang="en">${o.text}</p><div class="bc-count"><button type="button" class="btn" data-bc="pj-vote" data-v="${i}:-1" data-fk="v${i}m" aria-label="${I.S(`One hand fewer for answer ${i + 1}`, `Una mano menos para la respuesta ${i + 1}`)}">−</button><output aria-live="polite">${V.votes[i]}</output><button type="button" class="btn" data-bc="pj-vote" data-v="${i}:1" data-fk="v${i}p" aria-label="${I.S(`One more hand for answer ${i + 1}`, `Una mano más para la respuesta ${i + 1}`)}">+</button></div></li>`)}</ul>
    <p class="bc-go"><button type="button" class="btn btn-primary btn-big" data-bc="pj-play" data-fk="pj-play" ${tie ? raw('aria-disabled="true"') : ""}>${I.T("See what happens", "Ver qué pasa")}</button></p>
    ${tie ? html`<p class="bc-small">${I.T("It is even for now. Hear one more reason, then count again.", "Por ahora hay empate. Escuchen otra razón y cuenten otra vez.")}</p>` : ""}</section>`;
}
function signScreen(I, sign, rules) {
  return html`<section class="bc-sign-screen"><h2 tabindex="-1" data-bc-focus>${I.T("Fix the sign", "Arregla el letrero")}</h2><p>${I.T("Each line has one wrong word. Agree on it, then tap it.", "Cada línea tiene una palabra equivocada. Pónganse de acuerdo y tóquenla.")}</p>
    <div class="bc-sign" data-lit="${V.found.size}">${sign.lines.map((l, i) => {
      const ok = V.found.has(i);
      return html`<p class="bc-fix${ok ? " is-lit" : ""}" lang="en">${l.tokens.map((w, j) => (ok ? html`<span class="${j === l.at ? "bc-fixed" : ""}">${j === l.at ? l.to : w}</span> ` : html`<button type="button" class="bc-token" data-bc="pj-fix" data-v="${i}:${j}" data-fk="f${i}-${j}">${w}</button> `))}${ok ? html`<span class="bc-small" lang="${I.spanish ? "es" : "en"}">${str(I, rules[l.rule])}</span>` : ""}</p>`;
    })}</div><p role="status" data-bc-told>${V.told}</p>
    ${V.found.size === sign.lines.length ? html`<p class="bc-answer">${I.T("The sign is lit. Everyone can read it now.", "El letrero está encendido. Ahora todos pueden leerlo.")}</p>` : ""}</section>`;
}
function stonesScreen(I, ep, calendar) {
  const k = classOf(loadCity(), ep.band);
  const total = k.stones + V.stones;
  const stage = Math.min(3, Math.floor(total / CLASS_GOAL));
  const s = calendar.seasons[Math.min(2, stage)];
  const last = epNumber(ep.id) % 20 === 0;
  return html`<section class="bc-class-bridge"><h2 tabindex="-1" data-bc-focus>${last ? I.T("The finale: our bridge", "El final: nuestro puente") : I.T("Our class bridge", "El puente de nuestra clase")}</h2>
    <div class="bc-pic">${raw(placeArt("bridge", "day", { stage, extra: Math.ceil(((total % CLASS_GOAL) / CLASS_GOAL) * 12) }))}</div>
    <p>${I.T("Who worked on their own since our last session? Each raised hand is one stone.", "¿Quién trabajó por su cuenta desde la última sesión? Cada mano levantada es una piedra.")}</p>
    <div class="bc-count"><button type="button" class="btn" data-bc="pj-stone" data-v="-1" data-fk="sm" aria-label="${I.S("One stone fewer", "Una piedra menos")}">−</button><output aria-live="polite">${V.stones}</output><button type="button" class="btn" data-bc="pj-stone" data-v="1" data-fk="sp" aria-label="${I.S("One more stone", "Una piedra más")}">+</button></div>
    <p>${stage >= 3 ? I.T("The bridge is open.", "El puente está abierto.") : I.T(`${total} stones in all. ${CLASS_GOAL - (total % CLASS_GOAL)} more and: ${s.stage[0].toLowerCase()}.`, `${total} piedras en total. ${CLASS_GOAL - (total % CLASS_GOAL)} más y: ${s.stage[1].toLowerCase()}.`)}</p>
    ${last ? html`<p>${I.T("Read one sentence each from your own window, out loud, while the picture stays up.", "Cada quien lee en voz alta una oración de su vitrina mientras la imagen sigue en la pantalla.")}</p>` : ""}
    <p class="bc-go"><button type="button" class="btn btn-primary btn-big" data-bc="pj-save" data-fk="pj-save">${I.T("Add the stones and finish", "Agregar las piedras y terminar")}</button></p></section>`;
}
/** Returns "" to repaint, a focus key to repaint and keep focus there, { go } to leave, or false when not ours. */
export function projectorClick(b, I, { signs }) {
  if (!V || !String(b.dataset.bc).startsWith("pj") || b.getAttribute("aria-disabled") === "true") return false;
  const v = b.dataset.v;
  const { ep } = V;
  switch (b.dataset.bc) {
    case "pj": V.i += Number(v); return "";
    case "pj-show": V.shown = true; return "pj-next";
    case "pj-vote": {
      const [i, n] = v.split(":").map(Number);
      V.votes[i] = Math.max(0, V.votes[i] + n);
      V.path = "";
      return b.dataset.fk;
    }
    case "pj-play": V.path = voteOptions(ep)[V.votes[0] > V.votes[1] ? 0 : 1].q; V.i++; return "";
    case "pj-fix": {
      const [i, j] = v.split(":").map(Number);
      const line = signOf(signs, ep).lines[i];
      if (line.at === j) {
        V.found.add(i);
        V.told = I.S(`Yes: ${line.to}. ${signs.rules[line.rule][0]}`, `Sí: ${line.to}. ${signs.rules[line.rule][1]}`);
        return "pj-next";
      }
      V.told = I.S("That word works. Read the line aloud and listen for the part that sounds off.", "Esa palabra está bien. Lean la línea en voz alta y busquen la parte que suena rara.");
      return b.dataset.fk;
    }
    case "pj-stone": V.stones = Math.max(0, Math.min(60, V.stones + Number(v))); return b.dataset.fk;
    case "pj-save": {
      const city = loadCity();
      const k = classOf(city, ep.band);
      k.stones += V.stones;
      k.sessions[ep.id] = { d: todayISO(), path: V.path };
      k.next = epNumber(ep.id) < 60 ? epId(epNumber(ep.id) + 1) : "";
      saveCity(city);
      V = null;
      return { go: pathHref(ep.band, `week/${weekOf(epNumber(ep.id))}`) };
    }
    default: return false;
  }
}

// ── the Week Drop ────────────────────────────────────────────────────────────
/** A made-up learner for the demo, built by running the episodes' own sample lines through the page's own judge. */
function demoCity(band, eps) {
  const city = { v: 1, bands: {}, words: {}, shown: [], extra: {} };
  const b = bandState(city, band);
  eps.slice(0, 3).forEach((ep, i) => {
    const l = ep.line;
    const line = l.mode === "choose" ? l.options.find((o) => o.q === "strong").t[0] : l.mode === "build" ? l.strong[0] : l.samples.strong;
    const path = l.mode === "write" ? judgeLine(l, line).path : "strong";
    b.done[ep.id] = { t: new Date(Date.now() - (3 - i) * 864e5).toISOString(), path, stage: i ? "independent" : "supported", line };
    const w = ep.words[0];
    city.words[w.w] = { ...w, met: new Date().toISOString(), used: i ? [todayISO()] : [], recall: [] };
  });
  return city;
}
export function weekDropHTML(I, { band, week, eps, index }) {
  const city = loadCity();
  const k = classOf(city, band);
  const mine = Object.keys(city.bands[band]?.done || {}).length > 0;
  const facts = trueFacts(mine ? city : demoCity(band, eps), band, mine ? undefined : { entries: [] }).slice(0, 3);
  const first = eps.find((e) => !k.sessions[e.id]) || eps[0];
  const pinned = k.next || first.id;
  return html`<div class="bc bc-drop">${backHTML(I, band)}<h1 tabindex="-1" data-bc-focus>${I.T(`Week ${week} is ready`, `La semana ${week} está lista`)}</h1>
    <p class="bc-weeks">${week > 1 ? html`<a class="btn small" href="${pathHref(band, `week/${week - 1}`)}">${I.T(`Week ${week - 1}`, `Semana ${week - 1}`)}</a> ` : ""}${week < 12 ? html`<a class="btn small" href="${pathHref(band, `week/${week + 1}`)}">${I.T(`Week ${week + 1}`, `Semana ${week + 1}`)}</a>` : ""} <a class="btn small" href="${pathHref(band, "tour")}">${icon("play")} ${I.T("See it in one minute", "Verlo en un minuto")}</a></p>
    <section class="bc-drop-main"><h2>${I.T("Your class session", "Su sesión con la clase")}</h2><p>${I.T("About ten minutes on the projector: the story, a vote with reasons, and a sign to fix together.", "Unos diez minutos en el proyector: la historia, un voto con razones y un letrero para arreglar entre todos.")}</p>
      <p class="bc-go"><a class="btn btn-primary btn-big" href="${pathHref(band, `projector/${eps.some((e) => e.id === pinned) ? pinned : first.id}`)}">${icon("play")} ${I.T("Start the projector session", "Empezar la sesión con proyector")}</a></p>
      <label class="bc-pin">${I.T("Next class episode", "Próximo episodio de la clase")} <select data-bc-pin="${band}">${eps.map((e) => html`<option value="${e.id}" ${raw(e.id === pinned ? "selected" : "")}>${epNumber(e.id)}. ${str(I, e.title)}</option>`)}</select></label>
      <p class="bc-small">${I.T("This choice only moves the class session. Students keep their own place, and everything else stays open to them.", "Esta elección solo mueve la sesión de la clase. Cada estudiante sigue en su lugar y todo lo demás queda abierto.")}</p></section>
    <section><h2>${I.T("The five episodes", "Los cinco episodios")}</h2><ul class="bc-five" role="list">${eps.map((e) => html`<li><div class="bc-pic">${raw(panelArt(e.open[0], band, art(e)))}</div><h3>${epNumber(e.id)}. ${pick(I, e.title)}</h3><p>${pick(I, e.sum)}</p><p class="bc-small ${DISTRICTS[e.domain].cls}">${icon(DISTRICTS[e.domain].icon)} ${pick(I, DISTRICTS[e.domain].name)} · <span lang="en">${e.words.map((w) => w.w).join(", ")}</span></p>
      <p><a class="btn small" href="${pathHref(band, e.id)}">${I.T("Preview", "Ver")}</a> <a class="btn small" href="${pathHref(band, `print/${e.id}`)}">${icon("print")} ${I.T("Comic", "Cómic")}</a> <a class="btn small" href="${pathHref(band, `home/${e.id}`)}">${I.T("Family page", "Página familiar")}</a></p></li>`)}</ul></section>
    <section><h2>${I.T("What grew", "Lo que creció")}</h2>${mine ? html`<p class="bc-small">${I.T("From the work saved on this device.", "Del trabajo guardado en este dispositivo.")}</p>` : html`<p class="bc-demo"><strong>${I.T("Example class.", "Clase de ejemplo.")}</strong> ${I.T("This device has no student work, so these three lines come from the episodes’ own sample answers.", "Este dispositivo no tiene trabajo de estudiantes, así que estas tres líneas vienen de las respuestas de muestra de los episodios.")}</p>`}
      <ul class="bc-grew">${facts.map((f) => html`<li>${pick(I, f.t)}</li>`)}</ul></section>
    <section><h2>${I.T("What families will see", "Lo que verán las familias")}</h2>${postcardHTML(I, eps[0], mine ? city.bands[band].done[eps[0].id]?.line || "" : "")}</section></div>`;
}
export const pinEpisode = (band, id) => {
  const city = loadCity();
  classOf(city, band).next = id;
  saveCity(city);
};

/** One episode as a comic: the panels up to the question, room to write, then the question for home. No answers. */
export function comicHTML(I, ep) {
  const cell = (p) => html`<li><div class="bc-pic" role="img" aria-label="${str(I, p.alt)}">${raw(panelArt(p, ep.band, art(ep)))}</div><p lang="en">${p.t[0]}</p>${p.say ? html`<p class="bc-bubble" lang="en"><strong>${NAMES[p.say[0]]}</strong> ${p.say[1]}</p>` : ""}<p class="bc-small" lang="es">${p.t[1]}</p></li>`;
  return html`<div class="bc bc-comic">${backHTML(I, ep.band)}<p class="no-print"><button type="button" class="btn btn-primary" data-bc="print">${icon("print")} ${I.T("Print", "Imprimir")}</button></p>
    <header><h1 tabindex="-1" data-bc-focus lang="en">${ep.title[0]}</h1><p lang="es">${ep.title[1]}</p><p lang="en">Name ____________________</p></header>
    <ol class="bc-strip-print" role="list">${ep.open.map(cell)}</ol>
    ${ep.task.text ? html`<blockquote class="bc-text" lang="en">${ep.task.text[0]}</blockquote>` : ""}
    <section class="bc-lines"><h2 lang="en">${ep.line.ask[0]}</h2><p lang="es">${ep.line.ask[1]}</p>${ep.line.frame ? html`<p lang="en">${ep.line.frame}</p>` : ""}${raw('<p class="bc-rule" aria-hidden="true"></p>'.repeat(4))}</section>
    <section><h2 lang="en">Draw what happens next.</h2><p lang="es">Dibuja lo que pasa después.</p><div class="bc-box" aria-hidden="true"></div></section>
    <footer><p lang="es"><strong>Para la casa:</strong> ${ep.home.q[1]}</p><p lang="en">${ep.home.q[0]}</p></footer></div>`;
}
export const roadHref = (content) => `${BASE}/road?grades=${content}`;
export const weekEpisodes = (season, week) => season.filter((e) => Math.ceil(epNumber(e.id) / PER_WEEK) === week);
