// Friday premiere and the walk-through of a student-made episode. One screen at a time, on one device: the same projector layout as
// class-room.js, but nothing is saved to the class bridge and no student work leaves the page. A premiere plays an episode the way the
// class session does (the story, a vote with reasons, then the ending the class chose); the maker's preview plays it for its author.
import { html, icon, raw } from "../util.js";
import { panelArt } from "./art-places.js";
import { FILE_EXT, MAX_BYTES, PROBLEM_TEXT, answerPath, asPanel, needsOf, parseFile } from "./bridge-file.js";
import { pathHref } from "./load.js";
import { BAND_MAP } from "./model.js";
import { NAMES, panelHTML } from "./player.js";
import { comicHTML } from "./class-room.js";
import { backHTML } from "./screens.js";
import { pick } from "./task-ui.js";

const ART = { stage: 2, extra: 6 };
const dual = (s) => [s, s];
const mono = (s) => [s, ""]; // the comic prints the writing once, as written, with no second copy beside it

// ── files: reading and saving (the only two places a person's file touches the page) ──
/** Starts a download of text the person asked to save. Nothing is sent anywhere. */
export function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name, hidden: true });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
/** Opens chosen files: [{ name, ok, episode | code }]. A file over the size cap is refused before it is read. */
export async function readEpisodes(files) {
  const out = [];
  for (const f of [...files]) {
    if (f.size > MAX_BYTES) out.push({ name: f.name, ok: false, code: "size" });
    else out.push({ name: f.name, ...parseFile(await f.text().catch(() => "")) });
  }
  return out;
}
export const FILE_ACCEPT = `${FILE_EXT},application/json,text/plain`;
/** A sentence for the screen reader and the page: what was opened and what was not, and why. */
export const importNote = (I, results) => {
  const good = results.filter((r) => r.ok).length;
  const lost = results.filter((r) => !r.ok).map((r) => `${r.name}: ${I.S(...PROBLEM_TEXT[r.code])}`);
  return [good ? I.S(`Opened ${good}.`, `Se abrió ${good}.`) : I.S("Nothing was opened.", "No se abrió nada."), ...lost].join(" ");
};

// ── the walk ─────────────────────────────────────────────────────────────────
export const startWalk = (ep, mode) => ({ ep, mode, i: 0, path: "", votes: [0, 0], hint: "" });
const parts = (W) => [
  ...W.ep.open.map((p) => ({ k: "panel", p })),
  { k: "ask" },
  ...(W.path ? W.ep[W.path].panels.map((p) => ({ k: "panel", p, result: true })) : []),
  ...(W.path ? [{ k: "end" }] : []),
];
/** The two endings as the class sees them, with the one that has every idea not always on the same side. */
const ballot = (ep) => {
  const pair = [{ q: "strong", text: ep.strong.sample }, { q: "weak", text: ep.weak.sample }];
  return ep.title.length % 2 ? pair.reverse() : pair;
};
const answerScreen = (I, W) => html`<section class="bc-class-task"><h2 tabindex="-1" data-bc-focus>${W.ep.ask}</h2>
  <form data-mk-form="answer"><label for="mkAns">${I.T("Your answer, in your own words", "Tu respuesta, con tus palabras")}</label><textarea id="mkAns" name="a" rows="3" maxlength="200" autocomplete="off" data-fk="ans"></textarea>
  <p class="bc-go"><button class="btn btn-primary btn-big" type="submit">${I.T("Say it", "Dilo")}</button></p></form>
  <p role="status" data-mk-hint>${W.hint}</p></section>`;
const voteScreen = (I, W) => {
  const tie = W.votes[0] === W.votes[1];
  return html`<section class="bc-vote"><h2 tabindex="-1" data-bc-focus>${W.ep.ask}</h2>
    <p>${I.T("Read both answers aloud. Raise your hand for one, and give a reason.", "Lean las dos respuestas en voz alta. Levanten la mano por una y den una razón.")}</p>
    <p class="bc-frame" lang="en">I choose ___ because ___. &nbsp; I hear you, and I think ___.</p>
    <ul class="bc-ballot" role="list">${ballot(W.ep).map((o, i) => html`<li><p class="bc-ballot-text">${o.text}</p><div class="bc-count"><button type="button" class="btn" data-mk="w-vote" data-v="${i}:-1" data-fk="v${i}m" aria-label="${I.S(`One hand fewer for answer ${i + 1}`, `Una mano menos para la respuesta ${i + 1}`)}">−</button><output aria-live="polite">${W.votes[i]}</output><button type="button" class="btn" data-mk="w-vote" data-v="${i}:1" data-fk="v${i}p" aria-label="${I.S(`One more hand for answer ${i + 1}`, `Una mano más para la respuesta ${i + 1}`)}">+</button></div></li>`)}</ul>
    <p class="bc-go"><button type="button" class="btn btn-primary btn-big" data-mk="w-play" data-fk="play" ${tie ? raw('aria-disabled="true"') : ""}>${I.T("See what happens", "Ver qué pasa")}</button></p>
    ${tie ? html`<p class="bc-small">${I.T("It is even for now. Hear one more reason, then count again.", "Por ahora hay empate. Escuchen otra razón y cuenten otra vez.")}</p>` : ""}</section>`;
};
const endScreen = (I, W) => html`<section class="bc-class-bridge"><h2 tabindex="-1" data-bc-focus>${I.T("The end", "Fin")}</h2>
  <p>${W.mode === "class" ? I.T("Thank the author. Then ask: what would you change in the other ending?", "Den las gracias a quien lo hizo. Luego pregunten: ¿qué cambiarían en el otro final?") : I.T("That is how your story ends when the answer goes this way.", "Así termina tu historia cuando la respuesta va por este camino.")}</p>
  <p class="bc-go"><button type="button" class="btn" data-mk="w-again" data-fk="again">${I.T("Play it again", "Verlo otra vez")}</button> <button type="button" class="btn btn-primary" data-mk="w-leave" data-fk="leave">${W.mode === "class" ? I.T("Back to the shelf", "Volver al estante") : I.T("Back to my episode", "Volver a mi episodio")}</button></p></section>`;

export function walkHTML(I, W) {
  const list = parts(W);
  const st = list[W.i];
  const body = st.k === "panel" ? panelHTML(I, asPanel(st.p), W.ep.band, ART) : st.k === "end" ? endScreen(I, W) : W.mode === "class" ? voteScreen(I, W) : answerScreen(I, W);
  const locked = st.k === "ask";
  return html`<div class="bc ${W.mode === "class" ? "bc-projector" : "bc-walk"}" data-kind="${st.k}"><div class="bc-bar"><h1 class="bc-ep">${W.ep.title}</h1>${W.ep.by ? html`<p class="bc-small">${I.T("by", "por")} ${W.ep.by}</p>` : ""}<p class="bc-small">${W.i + 1} / ${list.length}${W.path ? "" : "+"}</p>
      ${W.mode === "class" ? html`<button type="button" class="btn small" data-bc="full">${I.T("Full screen", "Pantalla completa")}</button>` : ""}<button type="button" class="btn small" data-mk="w-leave">${I.T("Leave", "Salir")}</button></div>
    ${body}
    <div class="bc-nav"><button type="button" class="btn btn-big" data-mk="w" data-v="-1" data-fk="w-back" ${W.i ? "" : raw('aria-disabled="true"')}>${I.T("Back", "Atrás")}</button>
      ${W.i < list.length - 1 || locked ? html`<button type="button" class="btn btn-primary btn-big" data-mk="w" data-v="1" data-fk="w-next" ${locked ? raw('aria-disabled="true"') : ""}>${I.T("Next", "Siguiente")}</button>` : ""}</div></div>`;
}
/** A click inside a walk. Returns a focus key to repaint and keep focus there, "leave" to close it, or false when it is not ours. */
export function walkAct(act, v, W, disabled) {
  if (disabled) return false;
  switch (act) {
    case "w": W.i = Math.max(0, W.i + Number(v)); return "";
    case "w-vote": { const [i, n] = v.split(":").map(Number); W.votes[i] = Math.max(0, W.votes[i] + n); W.path = ""; return `v${i}${n > 0 ? "p" : "m"}`; }
    case "w-play": W.path = ballot(W.ep)[W.votes[0] > W.votes[1] ? 0 : 1].q; W.i++; return "";
    case "w-again": Object.assign(W, startWalk(W.ep, W.mode)); return "";
    case "w-leave": return "leave";
    default: return false;
  }
}
/** The audience's answer in the maker's preview: the story waits for a real sentence, then goes the way it goes. */
export function walkAnswer(I, W, text) {
  const path = answerPath(W.ep, text);
  if (path === "hint") {
    W.hint = I.S(`Write a whole sentence. Try to use: ${needsOf(W.ep).map((a) => a.join(" or ")).join(", ")}.`, `Escribe una oración completa. Intenta usar: ${needsOf(W.ep).map((a) => a.join(" o ")).join(", ")}.`);
    return false;
  }
  W.path = path;
  W.i++;
  return true;
}

// ── the comic: print any episode ─────────────────────────────────────────────
const cell = (ep, p) => html`<li><div class="bc-pic" role="img" aria-label="${asPanel(p).alt[0]}">${raw(panelArt(asPanel(p), ep.band, ART))}</div><p>${p.t}</p>${p.say ? html`<p class="bc-bubble"><strong>${NAMES[p.say[0]]}</strong> ${p.say[1]}</p>` : ""}</li>`;
/** An episode as a printable comic: the opening, the question, room to answer, then both endings (comicHTML from class-room.js, plus the endings it does not know about). */
export function printHTML(I, ep) {
  const e = {
    id: "s1-01", band: ep.band, title: mono(ep.title), open: ep.open.map((p) => ({ ...asPanel(p), t: mono(p.t) })), task: {},
    line: { ask: mono(ep.ask), frame: `${I.S("Use these words", "Usa estas palabras")}: ${ep.need.join(", ")}` },
    home: { q: ["Tell someone at home how your episode ends.", "Cuéntale a alguien en casa cómo termina tu episodio."] },
  };
  const ending = (en, es, k) => html`<section><h2>${I.T(en, es)}</h2><p lang="en">${ep[k].sample}</p><ol class="bc-strip-print" role="list">${ep[k].panels.map((p) => cell(ep, p))}</ol></section>`;
  return html`${comicHTML(I, e)}<div class="bc bc-comic bc-comic-more">${ending("Ending 1: the answer has every word", "Final 1: la respuesta tiene todas las palabras", "strong")}${ending("Ending 2: the answer is missing a word", "Final 2: a la respuesta le falta una palabra", "weak")}</div>`;
}

// ── the premiere shelf ───────────────────────────────────────────────────────
export function shelfHTML(I, { band, items, note }) {
  return html`<div class="bc bc-premiere">${backHTML(I, band)}<h1 tabindex="-1" data-bc-focus>${I.T("Friday premiere", "Estreno del viernes")}</h1>
    <p>${I.T("Open the .bridge files your students saved. Each episode plays on the projector, the class votes on the answer, and the story goes the way the class chose.", "Abran los archivos .bridge que guardaron sus estudiantes. Cada episodio se proyecta, la clase vota la respuesta y la historia sigue el camino que eligió.")}</p>
    <p class="bc-small">${I.T("Files open on this device only. Nothing is uploaded, and nothing is sent to anyone.", "Los archivos se abren solo en este dispositivo. No se sube nada y no se envía nada a nadie.")}</p>
    <p><label for="mkShelfFile"><strong>${I.T("Open student files", "Abrir archivos de estudiantes")}</strong></label><br /><input id="mkShelfFile" type="file" multiple accept="${FILE_ACCEPT}" data-mk-file="shelf" data-fk="file" /></p>
    <p role="status" class="bc-small" data-mk-note>${note || ""}</p>
    <section aria-labelledby="mkShelfH"><h2 id="mkShelfH">${I.T(`On the shelf: ${items.length}`, `En el estante: ${items.length}`)}</h2>
      ${items.length ? html`<ul class="bc-shelf" role="list">${items.map(({ id, ep }) => html`<li><div><strong>${ep.title}</strong>${ep.by ? html` <span class="bc-small">${I.T("by", "por")} ${ep.by}</span>` : ""}<br /><span class="bc-small">${pick(I, BAND_MAP[ep.band].label)} · ${ep.open.length + ep.strong.panels.length + ep.weak.panels.length} ${I.T("panels", "viñetas")}</span></div>
        <p class="bc-go"><button type="button" class="btn btn-primary" data-mk="shelf-play" data-v="${id}" data-fk="play-${id}">${icon("play")} ${I.T("Play on the projector", "Proyectar")}<span class="visually-hidden">: ${ep.title}</span></button>
        <button type="button" class="btn" data-mk="shelf-print" data-v="${id}">${icon("print")} ${I.T("Comic", "Cómic")}<span class="visually-hidden">: ${ep.title}</span></button>
        <button type="button" class="btn" data-mk="shelf-drop" data-v="${id}">${I.T("Remove", "Quitar")}<span class="visually-hidden">: ${ep.title}</span></button></p></li>`)}</ul>
        <p><button type="button" class="btn small" data-mk="shelf-clear">${I.T("Remove all from this device", "Quitar todo de este dispositivo")}</button></p>`
        : html`<p class="bc-empty">${I.T("No episodes yet. Choose the files above.", "Todavía no hay episodios. Elijan los archivos de arriba.")}</p>`}</section>
    <p class="bc-small"><a href="${pathHref(band, "maker")}">${I.T("Make an episode of your own", "Hacer un episodio propio")}</a></p></div>`;
}
