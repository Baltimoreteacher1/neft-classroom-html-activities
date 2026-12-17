// The activity page with engage_feedback on: one clear first action, a fox guide, level and tools folded into one
// small row, and a response to every checked answer. views/activity.js keeps all judging and saving; this file only
// draws and reacts to what that view reports.
import { announce, html, icon, raw, rawText } from "../util.js";
import { countInARow, feedback, foxLine } from "./feedback.js";
import { foxHTML, setFox } from "./fox.js";
import { animate, motionOK } from "./motion.js";
import { playSound, setSound, soundLabel, soundOn } from "./sound.js";
import { TOKENS, applyTokens } from "./tokens.js";

const START = {
  Listening: ["play", "Listen", "Escuchar"],
  Reading: ["reading", "Start reading", "Empezar a leer"],
  Speaking: ["mic", "Start speaking", "Empezar a hablar"],
  Writing: ["writing", "Start writing", "Empezar a escribir"],
};

/**
 * The fox and the one big button. `step` is "start", "answer" or "next"; the button always names the next thing to do.
 * Listening plays the recording from here through the page's own [data-listen] handler.
 */
export function startHTML(I, { id, domain, listening, step, nextHref, nextLabel }) {
  applyTokens();
  const kind = listening ? "Listening" : domain;
  const [glyph, en, es] = START[kind] || START.Reading;
  const button =
    step === "next"
      ? html`<a class="eg-start" href="${nextHref}">${nextLabel} ${icon("arrow-right")}</a>`
      : step === "answer"
        ? html`<button type="button" class="eg-start" data-eg-go="answer">${icon("arrow-right")} ${I.T("Answer", "Responder")}</button>`
        : listening
          ? html`<button type="button" class="eg-start" data-listen="${id}">${icon(glyph)} ${I.T(en, es)}</button>`
          : html`<button type="button" class="eg-start" data-eg-go="${kind === "Reading" ? "source" : "answer"}">${icon(glyph)} ${I.T(en, es)}</button>`;
  const line = {
    start: ["Ready? Start here.", "¿Todo listo? Empieza aquí."],
    answer: ["Now show what you know.", "Ahora muestra lo que sabes."],
    next: ["You finished this one!", "¡Terminaste esta!"],
  }[step];
  return html`<div class="eg-first no-print">${foxHTML(step === "next" ? "cheer" : "idle", I.S(...line))}${button}</div>`;
}

/** Level, tools and the sound switch, folded. `levelName` shows on the closed row, so the choice is never hidden. */
export function toolbarHTML(I, { body, levelName, open }) {
  return html`<details class="eg-toolbar no-print" data-eg-toolbar ${open ? raw("open") : ""}>
    <summary>${icon("settings")} <span>${I.T("My level and tools", "Mi nivel y herramientas")}</span> <span class="eg-level-now">${levelName}</span></summary>
    <div class="eg-toolbar-body">${body}<button type="button" class="btn small" data-eg-sound aria-pressed="${soundOn()}">${icon("volume")} <span>${soundLabel(I)}</span></button></div>
  </details>`;
}

/** The fox beside a checked answer, and the stamp line once the activity is complete. */
export function resultHTML(I, { result, done, passportHref }) {
  if (!result) return "";
  return html`<div class="eg-result">${foxHTML(result.ok ? "cheer" : result.part ? "thinking" : "encourage", foxLine(result.ok ? "correct" : result.part ? "partial" : "incorrect", I))}
    ${done ? html`<a class="eg-stamped" href="${passportHref}">${icon("check")} ${I.T("Stamped in My Passport", "Sellado en Mi Pasaporte")}</a>` : ""}</div>`;
}

// ── reactions ─────────────────────────────────────────────────────────────────
const RIGHT = [".choice.is-right", ".eg-result", ".answer-zone", ".early-feedback"];
const MISS = [".choice.is-wrong", ".sort-row.is-wrong", ".order-row.is-wrong", ".hot.is-wrong", ".cloze-blank.is-wrong", ...RIGHT.slice(1)];
const first = (root, list) => list.map((q) => root.querySelector(q)).find(Boolean) || root;

/** After the page has drawn a checked answer. `result` is { ok, part, firstTry, fresh }: fresh = first completion. */
export function checked(root, I, { id, result }) {
  if (!root) return;
  const n = countInARow(id, result.ok && result.firstTry);
  const target = first(root, result.ok ? RIGHT : MISS);
  const type = result.ok ? (n ? "streak" : "correct") : result.part ? "partial" : "incorrect";
  feedback(type, { root, target, I, streak: n });
  if (!result.ok) root.querySelector(".feedback")?.classList.add("eg-nudge");
  if (result.ok && result.fresh) completed(root, I, { delay: TOKENS.time.pop, streak: n });
  else if (n) announce(foxLine("streak", I, { streak: n }), { toast: false });
}

/** A stamp lands in a little passport. The passport is a picture; the link beside the answer does the real work. */
export function completed(root, I, { delay = 0, streak = 0 } = {}) {
  const domain = [...(root?.classList || [])].find((c) => c.startsWith("d-")) || "";
  setTimeout(() => {
    if (!root?.isConnected) return;
    // The page has already announced its own result; this follows it instead of replacing it.
    const row = streak ? `${foxLine("streak", I, { streak })} ` : "";
    announce(row + I.S("Stamp added to My Passport.", "Sello añadido a Mi Pasaporte."), { toast: false });
    playSound("stamp");
    setFox(root, "cheer", foxLine(streak ? "streak" : "complete", I, { streak }));
    stamp(domain);
  }, delay);
}

function stamp(domain) {
  document.querySelector(".eg-passport")?.remove();
  const book = document.createElement("div");
  book.className = `eg-passport ${domain}`;
  book.setAttribute("aria-hidden", "true");
  book.innerHTML = `<span class="eg-passport-page"></span><span class="eg-stamp">${rawText(icon("check"))}</span>`;
  document.body.append(book);
  const mark = book.querySelector(".eg-stamp");
  if (motionOK()) {
    animate(book, [{ transform: "translateY(130%)" }, { transform: "translateY(0)" }], { time: "slide" });
    animate(
      mark,
      [
        { transform: "translate(-38vw, -42vh) scale(2.6) rotate(-30deg)", opacity: 0 },
        { transform: "translate(-30vw, -38vh) scale(2.4) rotate(-22deg)", opacity: 1, offset: 0.25 },
        { transform: "translate(0, 0) scale(1.25) rotate(-12deg)", opacity: 1, offset: 0.8 },
        { transform: "translate(0, 0) scale(.94) rotate(-12deg)", offset: 0.9 },
        { transform: "translate(0, 0) scale(1) rotate(-12deg)", opacity: 1 },
      ],
      { time: "stamp", ease: "inOut" },
    );
  } else animate(book, []);
  setTimeout(() => book.remove(), TOKENS.time.stamp + 1600);
}

/** A choice was picked: its letter turns over. */
export function picked(root) {
  playSound("tile");
  if (!motionOK()) return;
  for (const letter of root?.querySelectorAll(".choice:has(input:focus) .choice-letter, .choice.is-on:only-child .choice-letter") || [])
    animate(letter, [{ transform: "rotateY(180deg)" }, { transform: "rotateY(0)" }], { time: "slide" });
}

/** Shell controls. Returns "source" or "answer" when the page should move there, true when handled, else false. */
export function onShellClick(t, I) {
  const go = t.closest("[data-eg-go]");
  if (go) return go.dataset.egGo;
  const sound = t.closest("[data-eg-sound]");
  if (!sound) return false;
  const on = setSound(!soundOn());
  sound.setAttribute("aria-pressed", String(on));
  sound.querySelector("span").textContent = soundLabel(I, on);
  return true;
}

/** The fox listens while a recording plays. Returns the cleanup. */
export function mountShell(root, I) {
  const player = root.querySelector(".listen-player");
  if (!player) return () => {};
  const watch = new MutationObserver(() => {
    const on = player.classList.contains("is-playing");
    setFox(root.querySelector(".eg-first"), on ? "listening" : "idle", on ? I.S("I am listening too.", "Yo también escucho.") : "");
  });
  watch.observe(player, { attributes: true, attributeFilter: ["class"] });
  return () => watch.disconnect();
}
