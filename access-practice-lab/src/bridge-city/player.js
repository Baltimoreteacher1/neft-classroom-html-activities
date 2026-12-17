// The episode player: panels, the task, the learner's line, the branch it causes, and what it changed. One screen at a time.
// All moves are buttons; the arrow keys are a shortcut for Next and Back on story panels only.
import { i18nFor } from "../i18n.js";
import * as rec from "../recorder.js";
import { announce, html, icon, raw, toHtml } from "../util.js";
import { panelArt } from "./art-places.js";
import { foxArt } from "./art-cast.js";
import { frame, at } from "./art-core.js";
import { propPicture } from "./art-props.js";
import { pathHref } from "./load.js";
import { BAND_MAP, DISTRICTS, EPISODES, epId, epNumber, judgeLine, judgeTask, seasonOf, spoken } from "./model.js";
import { finishEpisode, loadCity, saveCity } from "./state.js";
import { helpsFor, lineHTML, pick, str, taskHTML } from "./task-ui.js";
import { dropVoice, hush, say } from "./voice.js";

let S = null; // this visit to one episode
const fresh = () => ({ help: new Set(), answer: null, tried: new Set(), hint: null, text: "", checks: new Set(), said: false, heard: false, tries: 0 });

export function openPlayer(ep) {
  if (S?.ep.id === ep.id && S.ep.band === ep.band) return;
  S = { ep, i: -1, path: "", task: fresh(), line: fresh(), firstTry: true, saved: null, revising: false };
}
export const closePlayer = () => {
  dropVoice();
  rec.stop();
  S = null;
};

const steps = () => [
  ...S.ep.open.map((p, i) => ({ kind: "panel", p, key: `open${i}` })),
  { kind: "task" },
  { kind: "line" },
  ...(S.path ? S.ep[S.path].map((p, i) => ({ kind: "panel", p, key: `${S.path}${i}`, result: true })) : []),
  ...(S.path ? S.ep.end.map((p, i) => ({ kind: "panel", p, key: `end${i}` })) : []),
  ...(S.path ? [{ kind: "done" }] : []),
];
const now = () => steps()[S.i] || { kind: "start" };
const screen = () => (now().kind === "task" ? S.task : S.line);
const cityArt = () => ({ stage: seasonOf(epNumber(S.ep.id)) - 1, extra: Math.ceil(((epNumber(S.ep.id) - 1) % 20) / 2) });
const langOf = (I) => (I.mode === "es" ? "es" : "en");

const tilo = (pose, cls = "bc-tilo") => raw(frame(120, 124, at(60, 118, foxArt(pose, 116)), cls));
const sayHTML = (I, p) => (p.say ? html`<p class="bc-bubble"><strong class="bc-who">${NAMES[p.say[0]]}</strong> ${pick(I, [p.say[1], p.say[2]])}</p>` : "");
export const NAMES = { amara: "Amara", mateo: "Mateo", linh: "Linh", yusuf: "Yusuf", nia: "Nia", rosa: "Doña Rosa", okafor: "Mr. Okafor", june: "Captain June", haddad: "Ms. Haddad", bell: "Mayor Bell", tran: "Ông Tran", tilo: "Tilo" };

export function panelHTML(I, p, band, city) {
  return html`<figure class="bc-panel"><div class="bc-pic" role="img" aria-label="${str(I, p.alt)}">${raw(panelArt(p, band, city))}</div>
    <figcaption><p class="bc-tell" tabindex="-1" data-bc-focus>${pick(I, p.t)}</p>${sayHTML(I, p)}</figcaption></figure>`;
}
const dots = (I) => {
  const total = S.ep.open.length + 2 + (S.path ? S.ep[S.path].length : 1) + S.ep.end.length;
  const here = Math.min(total, S.i + 1);
  return html`<p class="bc-dots"><span class="visually-hidden">${I.T(`Part ${here} of ${total}`, `Parte ${here} de ${total}`)}</span>${raw(Array.from({ length: total }, (_, i) => `<i aria-hidden="true" class="${i < here ? "is-on" : ""}"></i>`).join(""))}</p>`;
};
const soundButton = (I) => html`<button type="button" class="btn small" data-bc="sound" data-fk="sound" aria-pressed="${String(loadCity().sound)}">${icon("volume")} ${I.T("Read to me", "Léemelo")}</button>`;

function startHTML(I) {
  const { ep } = S;
  const d = DISTRICTS[ep.domain];
  const done = loadCity().bands[ep.band]?.done?.[ep.id];
  return html`<div class="bc-start">
    <div class="bc-pic" role="img" aria-label="${str(I, ep.open[0].alt)}">${raw(panelArt(ep.open[0], ep.band, cityArt()))}</div>
    <div class="bc-start-text"><p class="bc-tag ${d.cls}">${icon(d.icon)} ${pick(I, d.name)}</p>
      <h1 tabindex="-1" data-bc-focus>${pick(I, ep.title)}</h1>
      <p>${I.T(`Episode ${epNumber(ep.id)} of ${EPISODES}. It takes about three minutes.`, `Episodio ${epNumber(ep.id)} de ${EPISODES}. Dura unos tres minutos.`)}</p>
      ${done ? html`<p class="bc-small">${I.T("You finished this one. You can read it again, and you can write a new line.", "Ya terminaste este. Puedes leerlo otra vez y escribir otra oración.")}</p>` : ""}
      <p class="bc-go"><button type="button" class="btn btn-primary btn-big" data-bc="begin" data-v="sound" data-fk="begin">${icon("volume")} ${I.T("Start and read to me", "Empezar y léemelo")}</button>
      <button type="button" class="btn btn-big" data-bc="begin" data-v="quiet" data-fk="quiet">${I.T("Start without sound", "Empezar sin sonido")}</button></p></div></div>`;
}

/** The recording of this hint, when the band has one (K–1 and 2–3 hear every hint). */
const hintKey = (hint) => spoken(S.ep).find((x) => x.key.startsWith("h-") && x.text[0] === hint[0])?.key || "";
function workHTML(I, step) {
  const { ep } = S;
  const s = screen();
  const src = step === "task" ? ep.task : ep.line;
  const d = DISTRICTS[ep.domain];
  const offers = helpsFor(ep, step).filter(([k]) => !s.help.has(k));
  return html`<div class="bc-work-screen ${d.cls}">
    <div class="bc-ask"><span class="bc-ask-fox">${tilo(s.hint ? "thinking" : "idle")}</span>
      <div><h2 tabindex="-1" data-bc-focus>${pick(I, src.ask)}</h2>
      <button type="button" class="btn small" data-bc="hear" data-key="${step}" data-fk="ask">${icon("volume")} ${I.T("Hear the question", "Escuchar la pregunta")}</button></div></div>
    <p class="bc-hint" role="status" data-bc-hint ${s.hint ? "" : raw("hidden")}>${s.hint ? html`<strong>${I.T("The story waits for you.", "La historia te espera.")}</strong> ${pick(I, s.hint)}${hintKey(s.hint) ? html` <button type="button" class="btn small" data-bc="hear" data-key="${hintKey(s.hint)}" data-fk="hint">${icon("volume")} ${I.T("Listen", "Escuchar")}</button>` : ""}` : ""}</p>
    ${step === "task" ? taskHTML(I, ep, s) : lineHTML(I, ep, s)}
    ${offers.length ? html`<div class="bc-helps"><p class="bc-small">${s.help.size ? I.T("You opened a help, so this one counts as done with help.", "Abriste una ayuda, así que este cuenta como hecho con ayuda.") : I.T("You are working on your own. You can open a help if you need it.", "Estás trabajando por tu cuenta. Puedes abrir una ayuda si la necesitas.")}</p>${offers.map(([k, t]) => html`<button type="button" class="btn small" data-bc="help" data-v="${k}" data-fk="help-${k}">${pick(I, t)}</button> `)}</div>` : ""}</div>`;
}

function doneHTML(I) {
  const { ep, saved } = S;
  const n = epNumber(ep.id);
  const alone = saved?.stage === "independent";
  const weak = saved?.path === "weak";
  // A kindergarten activity lives in the kindergarten bank, so K–1 links follow the activity and not the band.
  const content = /^gk-/.test(ep.activity || "") ? "K" : BAND_MAP[ep.band].content.at(-1);
  return html`<div class="bc-done">
    <div class="bc-done-top">${tilo("cheer", "bc-tilo is-big")}<div><h2 tabindex="-1" data-bc-focus>${I.T("Your words changed the city.", "Tus palabras cambiaron la ciudad.")}</h2>
      ${saved?.line ? html`<blockquote class="bc-mine" lang="en">${saved.line}</blockquote>` : html`<p>${I.T("You said it out loud, and you checked it yourself.", "Lo dijiste en voz alta y lo revisaste tú.")}</p>`}
      <p>${alone ? I.T("You did this one on your own.", "Este lo hiciste por tu cuenta.") : I.T("You did this one with help.", "Este lo hiciste con ayuda.")}</p></div></div>
    <ul class="bc-got" role="list">
      <li>${raw(propPicture("stone"))}<span>${I.T("One stone for the class bridge", "Una piedra para el puente de la clase")}</span></li>
      <li>${raw(propPicture(ep.item))}<span>${I.T("Something new for your place", "Algo nuevo para tu lugar")}</span></li>
      ${ep.words.map((w) => html`<li>${raw(w.pic ? propPicture(w.pic) : propPicture("book"))}<span><strong lang="en">${w.w}</strong> <span lang="es">${w.es}</span></span></li>`)}</ul>
    ${weak && ep.line.mode !== "speak" ? html`<p><button type="button" class="btn btn-secondary" data-bc="revise" data-fk="revise">${I.T("Say more and see what else could happen", "Di más y mira qué otra cosa puede pasar")}</button></p>` : ""}
    <p class="bc-go"><a class="btn btn-primary btn-big" href="${pathHref(ep.band)}">${I.T("Back to the city", "Volver a la ciudad")}</a>
      <a class="btn btn-big" href="${pathHref(ep.band, `home/${ep.id}`)}">${I.T("Teach it at home", "Enséñalo en casa")}</a>
      ${ep.activity ? html`<a class="btn btn-big" href="/access-practice-lab/play/${ep.activity}?grades=${content}" data-bc-more>${I.T("More practice like this", "Más práctica como esta")}</a>` : ""}</p>
    ${n < EPISODES ? html`<p class="bc-small">${I.T("The next episode opens on the next school day. It will wait for you.", "El próximo episodio se abre el siguiente día de clases. Te va a esperar.")}</p>` : ""}</div>`;
}

export function playerHTML(I) {
  const st = now();
  if (st.kind === "start") return startHTML(I);
  const body = st.kind === "panel" ? panelHTML(I, st.p, S.ep.band, cityArt()) : st.kind === "done" ? doneHTML(I) : workHTML(I, st.kind);
  return html`<div class="bc-play" data-kind="${st.kind}"><div class="bc-bar"><h1 class="bc-ep">${pick(I, S.ep.title)}</h1>${dots(I)}${soundButton(I)}</div>${body}
    ${st.kind === "done" ? "" : html`<div class="bc-nav"><button type="button" class="btn" data-bc="back" data-fk="back">${I.T("Back", "Atrás")}</button>
      ${st.kind === "panel" ? html`<button type="button" class="btn" data-bc="read" data-fk="read">${icon("volume")} ${I.T("Listen", "Escuchar")}</button><button type="button" class="btn btn-primary btn-big" data-bc="next" data-fk="next">${I.T("Next", "Siguiente")}</button>` : ""}</div>`}</div>`;
}

// ── moves ────────────────────────────────────────────────────────────────────
function paint(root, ctx, { focus = "" } = {}) {
  const stage = root.querySelector("[data-bc-stage]");
  if (!stage) return;
  const I = i18nFor(ctx);
  stage.innerHTML = toHtml(playerHTML(I));
  const target = focus ? stage.querySelector(`[data-fk="${CSS.escape(focus)}"]`) || stage.querySelector("[data-bc-focus]") : stage.querySelector("[data-bc-focus]");
  target?.focus({ preventScroll: Boolean(focus) });
  if (!focus) stage.scrollIntoView({ block: "start", behavior: "instant" });
}
const linesOf = (st) => {
  if (st.kind === "panel") return [{ key: st.key, text: st.p.t }, ...(st.p.say ? [{ key: `${st.key}s`, text: [st.p.say[1], st.p.say[2]] }] : [])];
  if (st.kind === "task") return [{ key: "task", text: S.ep.task.ask }];
  if (st.kind === "line") return [{ key: "line", text: S.ep.line.ask }];
  return [];
};
function read(root, I, lines = linesOf(now())) {
  const mark = (key) => {
    root.querySelector(".bc-tell")?.classList.toggle("is-read", Boolean(key) && !key.endsWith("s"));
    root.querySelector(".bc-bubble")?.classList.toggle("is-read", key.endsWith("s"));
  };
  return say(S.ep, lines, langOf(I), mark);
}
function move(root, ctx, i) {
  hush();
  rec.stop();
  S.i = Math.max(-1, Math.min(steps().length - 1, i));
  paint(root, ctx);
  if (S.i >= 0 && loadCity().sound) void read(root, i18nFor(ctx));
}
function miss(root, ctx, hint, focus) {
  const s = screen();
  s.hint = hint;
  s.tries++;
  S.firstTry = false;
  paint(root, ctx, { focus });
  if (loadCity().sound && hintKey(hint)) void say(S.ep, [{ key: hintKey(hint), text: hint }], langOf(i18nFor(ctx)));
  announce(`${i18nFor(ctx).S("The story waits for you.", "La historia te espera.")} ${str(i18nFor(ctx), hint)}`, { toast: false });
}
function answerTask(root, ctx, answer, tried, focus) {
  const r = judgeTask(S.ep.task, answer);
  if (r.ok) {
    S.task.hint = null;
    return move(root, ctx, S.i + 1);
  }
  if (tried != null) S.task.tried.add(String(tried));
  return miss(root, ctx, r.hint, focus);
}
function answerLine(root, ctx, answer, words, focus) {
  const r = judgeLine(S.ep.line, answer);
  if (r.path === "hint") {
    if (S.ep.line.mode === "choose") S.line.tried.add(answer);
    return miss(root, ctx, r.hint || S.ep.line.hint, focus);
  }
  S.line.hint = null;
  S.path = r.path;
  S.saved = finishEpisode(S.ep, { path: r.path, supported: S.task.help.size + S.line.help.size > 0, line: words, spoken: S.ep.line.mode === "speak", firstTry: S.firstTry });
  return move(root, ctx, S.i + 1);
}

export function playerClick(e, ctx, root) {
  const b = e.target.closest?.("[data-bc]");
  if (!b || !S || !root.querySelector("[data-bc-stage]")) return false;
  if (b.getAttribute("aria-disabled") === "true") {
    announce(i18nFor(ctx).S("Finish your answer first.", "Primero termina tu respuesta."));
    return true;
  }
  const I = i18nFor(ctx);
  const v = b.dataset.v;
  const s = screen();
  const { ep } = S;
  const again = (focus) => paint(root, ctx, { focus });
  switch (b.dataset.bc) {
    case "begin": {
      const city = loadCity();
      city.sound = v === "sound";
      saveCity(city);
      move(root, ctx, 0);
      break;
    }
    case "sound": {
      const city = loadCity();
      city.sound = !city.sound;
      saveCity(city);
      b.setAttribute("aria-pressed", String(city.sound));
      if (city.sound) void read(root, I);
      else hush();
      break;
    }
    case "next": move(root, ctx, S.i + 1); break;
    case "back": move(root, ctx, S.i - 1); break;
    case "read": void read(root, I); break;
    case "clip":
      s.heard = true;
      void say(ep, [{ key: "clip", text: [ep.task.clip[1], ep.task.clip[2]] }], "en");
      break;
    case "hear": {
      const key = b.dataset.key;
      if (key === "task" || key === "line") void read(root, I);
      else {
        // Anything a young learner can hear one by one is in the list of spoken lines (model.js); hints follow the page language.
        const found = spoken(ep).find((x) => x.key === key);
        const o = found || (ep.line.options || []).map((x) => ({ key: `l-${x.id}`, text: x.t })).find((x) => x.key === key);
        if (o) void say(ep, [o], key.startsWith("h-") ? langOf(I) : "en");
      }
      break;
    }
    case "help": s.help.add(v); again("send"); break;
    case "answer":
      if (ep.task.type === "fix") answerTask(root, ctx, { at: s.answer?.at, to: v }, null, `c-${v}`);
      else answerTask(root, ctx, ep.task.type === "evidence" ? Number(v) : v, v, `o-${v}`);
      break;
    case "token": s.answer = { at: Number(v) }; again(`o-${v}`); break;
    case "place": s.answer = [...(s.answer || []), v]; again(s.answer.length === ep.task.items.length ? "check" : `o-${v}`); break;
    case "unplace": s.answer = s.answer.filter((x) => x !== v); again(`o-${v}`); break;
    case "check": answerTask(root, ctx, s.answer, null, "check"); break;
    case "tile": s.answer = [...(s.answer || []), Number(v)]; again(`tile-${v}`); break;
    case "untile": s.answer = s.answer.filter((x) => x !== Number(v)); again(`tile-${v}`); break;
    case "line": answerLine(root, ctx, v, ep.line.options.find((o) => o.id === v).t[0], `o-${v}`); break;
    case "send": {
      if (ep.line.mode === "build") {
        const words = s.answer.map((i) => ep.line.tiles[i]).join(" ");
        answerLine(root, ctx, words, words, "send");
      } else if (ep.line.mode === "speak") answerLine(root, ctx, { said: s.said, checks: [...s.checks] }, "", "send");
      else answerLine(root, ctx, s.text, s.text.trim(), "send");
      break;
    }
    case "rec": {
      hush();
      const key = `city:${ep.band}:${ep.id}`;
      rec.start(key, { maxSeconds: 90, onStop: () => { if (S?.ep === ep) { s.said = true; again("rec"); } } })
        .then(() => S?.ep === ep && again("rec"))
        .catch(() => announce(I.S("The microphone is not available. Say it out loud and check the box.", "El micrófono no está disponible. Dilo en voz alta y marca la casilla."), { tone: "warn" }));
      break;
    }
    case "stop": rec.stop(); break;
    case "revise": S.line = { ...fresh(), text: S.saved?.line || "" }; S.path = ""; move(root, ctx, ep.open.length + 1); break;
    default: return false;
  }
  return true;
}
/** Typing and ticking update the state in place, so the caret never jumps. */
export function playerInput(e, root) {
  if (!S) return;
  const t = e.target;
  const ready = (on) => root.querySelector('[data-bc="send"],[data-bc="check"]')?.[on ? "removeAttribute" : "setAttribute"]("aria-disabled", "true");
  if (t.matches?.("[data-bc-text]")) ready(Boolean((S.line.text = t.value).trim()));
  else if (t.matches?.("[data-bc-said]")) ready((S.line.said = t.checked));
  else if (t.matches?.("[data-bc-need]")) S.line.checks[t.checked ? "add" : "delete"](t.value);
  else if (t.matches?.("[data-bc-bin]")) {
    S.task.answer = { ...(S.task.answer || {}), [t.dataset.bcBin]: t.value };
    ready(S.ep.task.items.every((o) => S.task.answer[o.id]));
  }
}
export function playerKey(e, ctx, root) {
  if (!S || now().kind !== "panel" || e.target.closest?.("input,textarea,select,[role=slider]") || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "ArrowRight") move(root, ctx, S.i + 1);
  else if (e.key === "ArrowLeft") move(root, ctx, S.i - 1);
}
export const nextOf = (id) => epId(epNumber(id) + 1);
