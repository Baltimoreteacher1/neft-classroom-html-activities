// The two things a learner does in an episode: the task (understand) and the line (say it). Markup and answer reading only;
// what is right lives in model.js. Options are in English: Spanish is a help the learner opens, and that is recorded.
import { canRecord, isRecording, takesFor } from "../recorder.js";
import { html, icon, raw } from "../util.js";
import { propPicture } from "./art-props.js";
import { mix } from "./model.js";

export const pick = (I, pair) => I.T(pair[0], pair[1]);
export const str = (I, pair) => I.S(pair[0], pair[1]);
const es = (s, pair) => (s.help.has("es") ? html`<span class="bc-gloss" lang="es">${pair[1]}</span>` : "");
const pic = (o) => (o.pic ? raw(`<span class="bc-opt-pic">${propPicture(o.pic)}</span>`) : "");
const hear = (I, key, words) => html`<button type="button" class="bc-hear" data-bc="hear" data-key="${key}" aria-label="${I.S(`Listen: ${words}`, `Escuchar: ${words}`)}">${icon("volume")}</button>`;

/** s = the player's screen state: { help:Set, answer, tried:Set, hint, text, checks:Set, said } */
export function taskHTML(I, ep, s) {
  const t = ep.task;
  const young = ep.band === "k-1" || ep.band === "2-3";
  const body = {
    choose: () => html`<ul class="bc-options" role="list">${mix(t.options, ep.id).map((o) => html`<li class="${s.tried.has(o.id) ? "is-tried" : ""}">
        <button type="button" class="bc-option" data-bc="answer" data-v="${o.id}" data-fk="o-${o.id}">${pic(o)}<span lang="en">${o.t[0]}</span>${es(s, o.t)}${s.tried.has(o.id) ? html`<span class="bc-tried">${I.T("Tried", "Probada")}</span>` : ""}</button>${young ? hear(I, `t-${o.id}`, o.t[0]) : ""}</li>`)}</ul>`,
    evidence: () => html`<ol class="bc-page" role="list">${t.sentences.map((x, i) => html`<li class="${s.tried.has(String(i)) ? "is-tried" : ""}"><button type="button" class="bc-option bc-sentence" data-bc="answer" data-v="${i}" data-fk="o-${i}" lang="en">${x}${s.tried.has(String(i)) ? html`<span class="bc-tried" lang="${I.spanish ? "es" : "en"}">${I.S("Tried", "Probada")}</span>` : ""}</button></li>`)}</ol>`,
    order: () => {
      const chosen = s.answer || [];
      const item = (id) => t.items.find((x) => x.id === id);
      return html`<ol class="bc-slots" aria-label="${I.S("Your order", "Tu orden")}">${t.items.map((_, i) => {
        const o = item(chosen[i]);
        return html`<li>${o ? html`<button type="button" class="bc-option" data-bc="unplace" data-v="${o.id}" data-fk="o-${o.id}" aria-label="${I.S(`${i + 1}: ${o.t[0]}. Take it out`, `${i + 1}: ${o.t[0]}. Quitar`)}">${pic(o)}<span lang="en">${o.t[0]}</span>${es(s, o.t)}</button>` : html`<span class="bc-slot">${I.T("Empty", "Vacío")}</span>`}</li>`;
      })}</ol>
      <ul class="bc-options" role="list">${mix(t.items, ep.id).filter((o) => !chosen.includes(o.id)).map((o) => html`<li><button type="button" class="bc-option" data-bc="place" data-v="${o.id}" data-fk="o-${o.id}">${pic(o)}<span lang="en">${o.t[0]}</span>${es(s, o.t)}</button>${young ? hear(I, `t-${o.id}`, o.t[0]) : ""}</li>`)}</ul>${checkButton(I, chosen.length === t.items.length)}`;
    },
    sort: () => html`<div class="bc-sort">${mix(t.items, ep.id).map((o) => html`<fieldset class="bc-sort-row"><legend>${pic(o)}<span lang="en">${o.t[0]}</span>${es(s, o.t)}</legend>${young ? hear(I, `t-${o.id}`, o.t[0]) : ""}
        <div class="bc-bins">${t.bins.map((b) => html`<label class="bc-bin"><input type="radio" name="bin-${o.id}" value="${b.id}" data-bc-bin="${o.id}" ${raw(s.answer?.[o.id] === b.id ? "checked" : "")} /><span lang="en">${b.t[0]}</span>${es(s, b.t)}</label>${young ? hear(I, `b-${b.id}`, b.t[0]) : ""}`)}</div></fieldset>`)}</div>${checkButton(I, t.items.every((o) => s.answer?.[o.id]))}`,
    fix: () => {
      const at = s.answer?.at;
      return html`<p class="bc-fix" lang="en">${t.tokens.map((w, i) => html`<button type="button" class="bc-token" data-bc="token" data-v="${i}" data-fk="o-${i}" aria-pressed="${String(at === i)}">${w}</button> `)}</p>
        ${at == null ? html`<p class="bc-small">${I.T("Tap the word that is wrong.", "Toca la palabra equivocada.")}</p>` : html`<fieldset class="bc-swap"><legend>${I.T("Change it to", "Cámbiala por")}</legend>${t.choices.map((c) => html`<button type="button" class="bc-option" data-bc="answer" data-v="${c}" data-fk="c-${c}" lang="en">${c}</button>`)}</fieldset>`}`;
    },
  }[t.type]();
  return html`${sourceHTML(I, ep, s)}<div class="bc-work" data-type="${t.type}">${body}</div>`;
}
const checkButton = (I, ready) => html`<p class="bc-go"><button type="button" class="btn btn-primary btn-big" data-bc="check" data-fk="check" ${ready ? "" : raw('aria-disabled="true"')}>${I.T("Check", "Revisar")}</button></p>`;

/** What the answer has to come from: a clip to hear, or a page to read. */
function sourceHTML(I, ep, s) {
  const t = ep.task;
  if (t.clip)
    return html`<div class="bc-clip"><button type="button" class="btn btn-secondary btn-big" data-bc="clip" data-fk="clip">${icon("volume")} ${s.heard ? I.T("Listen again", "Escuchar otra vez") : I.T("Listen", "Escuchar")}</button>
      ${s.help.has("words") ? html`<blockquote class="bc-text" lang="en">${t.clip[1]}</blockquote>` : html`<button type="button" class="btn" data-bc="help" data-v="words" data-fk="words">${I.T("Show the words", "Mostrar las palabras")}</button>`}
      ${s.help.has("es") ? html`<blockquote class="bc-text" lang="es">${t.clip[2]}</blockquote>` : ""}</div>`;
  if (t.text) return html`<blockquote class="bc-text" lang="en">${t.text[0]}</blockquote>${s.help.has("es") ? html`<blockquote class="bc-text" lang="es">${t.text[1]}</blockquote>` : ""}`;
  return "";
}

export function lineHTML(I, ep, s) {
  const l = ep.line;
  if (l.mode === "choose")
    return html`<ul class="bc-options bc-say" role="list">${mix(l.options, `${ep.id}l`).map((o) => html`<li class="${s.tried.has(o.id) ? "is-tried" : ""}"><button type="button" class="bc-option" data-bc="line" data-v="${o.id}" data-fk="o-${o.id}"><span lang="en">${o.t[0]}</span>${es(s, o.t)}</button>${hear(I, `l-${o.id}`, o.t[0])}</li>`)}</ul>`;
  if (l.mode === "build") {
    const used = s.answer || [];
    return html`<p class="bc-built" aria-live="polite" lang="en">${used.length ? used.map((i) => html`<button type="button" class="bc-token is-on" data-bc="untile" data-v="${i}" data-fk="tile-${i}" aria-label="${I.S(`${l.tiles[i]}. Take it out`, `${l.tiles[i]}. Quitar`)}">${l.tiles[i]}</button> `) : html`<span class="bc-slot">${I.T("Your sentence goes here.", "Aquí va tu oración.")}</span>`}</p>
      <p class="bc-tiles" lang="en">${mix(l.tiles.map((w, i) => ({ w, i })), `${ep.id}b`).filter((x) => !used.includes(x.i)).map((x) => html`<span class="bc-tile-pair"><button type="button" class="bc-token" data-bc="tile" data-v="${x.i}" data-fk="tile-${x.i}">${x.w}</button>${hear(I, `w-${x.i}`, x.w)}</span> `)}</p>
      ${sendButton(I, used.length > 0)}`;
  }
  const helpText = html`${s.help.has("frame") && l.frame ? html`<p class="bc-frame"><strong>${I.T("Start like this:", "Empieza así:")}</strong> <span lang="en">${l.frame}</span></p>` : ""}
    ${s.help.has("bank") && l.bank ? html`<p class="bc-bank"><strong>${I.T("Words you can use:", "Palabras que puedes usar:")}</strong> ${l.bank.map((w) => html`<span class="bc-chip" lang="en">${w}</span> `)}</p>` : ""}`;
  if (l.mode === "speak") {
    const key = `city:${ep.band}:${ep.id}`;
    const on = isRecording(key);
    const takes = takesFor(key);
    return html`${helpText}<div class="bc-rec">
      ${canRecord() ? html`<button type="button" class="btn btn-primary btn-big" data-bc="${on ? "stop" : "rec"}" data-fk="rec" aria-pressed="${String(on)}">${icon("mic")} ${on ? I.T("Stop", "Parar") : takes.length ? I.T("Record again", "Grabar otra vez") : I.T("Record", "Grabar")}</button>` : ""}
      ${takes.length && !on ? html`<audio controls src="${takes.at(-1).url}" aria-label="${I.S("Your recording", "Tu grabación")}"></audio>` : ""}
      <p class="bc-small">${I.T("Your recording stays on this device and is not sent anywhere.", "Tu grabación se queda en este dispositivo y no se envía a ningún lugar.")}</p>
      <label class="bc-check"><input type="checkbox" data-bc-said ${raw(s.said ? "checked" : "")} /> ${I.T("I said it out loud.", "Lo dije en voz alta.")}</label>
      <fieldset class="bc-needs"><legend>${I.T("Listen to yourself. What did you say?", "Escúchate. ¿Qué dijiste?")}</legend>${l.need.map((n) => html`<label class="bc-check"><input type="checkbox" value="${n.id}" data-bc-need ${raw(s.checks.has(n.id) ? "checked" : "")} /> ${pick(I, n.label)}</label>`)}</fieldset></div>${sendButton(I, s.said)}`;
  }
  return html`${helpText}<label class="bc-write"><span class="bc-small">${I.T("Write in English", "Escribe en inglés")}</span><textarea rows="4" data-bc-text lang="en" spellcheck="true" autocapitalize="sentences" maxlength="600">${s.text}</textarea></label>${sendButton(I, Boolean(s.text.trim()))}`;
}
const sendButton = (I, ready) => html`<p class="bc-go"><button type="button" class="btn btn-primary btn-big" data-bc="send" data-fk="send" ${ready ? "" : raw('aria-disabled="true"')}>${I.T("Send it", "Enviar")}</button></p>`;

/** The helps a step offers. Opening one marks the episode "with help", which is what the button says. */
export function helpsFor(ep, step) {
  const out = [];
  if (step === "line" && ep.line.frame) out.push(["frame", ["A way to start", "Una forma de empezar"]]);
  if (step === "line" && ep.line.bank) out.push(["bank", ["Word bank", "Banco de palabras"]]);
  const spanish = step === "task" ? ep.task.clip || ep.task.text || ep.task.options || ep.task.items : ep.line.mode === "choose";
  if (spanish) out.push(["es", ["See it in Spanish", "Verlo en español"]]);
  return out;
}
