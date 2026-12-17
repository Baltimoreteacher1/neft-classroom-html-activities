// speak-compare: a live picture of the voice while recording, then "my voice" beside a model answer.
// Audio stays in this tab (src/recorder.js). "What the device heard" is offered only when the browser can recognize
// speech on the device itself, is off until the learner turns it on, and is labeled a helper, never a grade.
import { canDictate, localAvailability, startDictation } from "../../stt.js";
import { html, icon, raw, storage } from "../../util.js";
import { waveformSVG } from "../../waveform.js";
import { applyTokens } from "../tokens.js";

const BARS = 40;
const HEARD_KEY = "accessPracticeLab:v1:heardHelper";
let session = null;
const heard = new Map(); // activity id → text, this visit only

export const heardOn = () => storage.get(HEARD_KEY) === "on";

export function compareHTML(I, { id, takes, model, recording }) {
  applyTokens();
  const mine = takes.at(-1);
  if (recording) return html`<div class="eg-live" data-eg-live aria-hidden="true">${raw("<i></i>".repeat(BARS))}</div>`;
  const helper = canAsk()
    ? html`<label class="eg-heard-on"><input type="checkbox" data-eg-heard ${heardOn() ? raw("checked") : ""} data-nsr-ignore /> ${I.T("When I record, show the words this device heard", "Cuando grabe, mostrar las palabras que este dispositivo oyó")}</label>`
    : "";
  if (!mine) return helper;
  const words = heard.get(id);
  return html`<section class="eg-compare" aria-label="${I.S("My voice and a model", "Mi voz y un modelo")}">
    <div class="eg-compare-grid">
      <figure class="eg-voice is-mine"><figcaption>${I.T("My voice", "Mi voz")}${mine.seconds ? ` · ${mine.seconds}s` : ""}</figcaption>${raw(waveformSVG(mine.env))}
        <button type="button" class="btn" data-eg-play-mine>${icon("play")} ${I.T("Play my voice", "Escuchar mi voz")}</button></figure>
      ${model ? html`<figure class="eg-voice is-model"><figcaption>${I.T("A model answer", "Una respuesta modelo")}</figcaption><p class="eg-model-text" lang="en">${model}</p>
        <button type="button" class="btn" data-say="${model}">${icon("volume")} ${I.T("Play the model", "Escuchar el modelo")}</button></figure>` : ""}
    </div>
    ${model ? html`<p class="fine">${I.T("Listen to both. What did the model add? Your idea can be different and still be strong.", "Escucha las dos. ¿Qué añadió el modelo? Tu idea puede ser diferente y también ser buena.")}</p>` : ""}
    ${words ? html`<div class="eg-heard"><p><strong>${I.T("Words this device heard", "Palabras que este dispositivo oyó")}</strong></p><p lang="en">${words}</p><p class="fine">${I.T("This is a helper, not a grade. Devices often mishear people.", "Esto es una ayuda, no una calificación. Los dispositivos muchas veces oyen mal.")}</p></div>` : ""}
    ${helper}</section>`;
}

/** Only browsers that can say whether recognition runs on the device are offered the helper. */
const canAsk = () => canDictate() && typeof (globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition)?.available === "function";

/**
 * Turns the helper on or off. The browser is asked only here, when the learner chooses it (asking on page load crashed
 * one bare Chromium build). Resolves false when this device cannot do it by itself; the helper then stays off.
 */
export async function setHeard(on) {
  const ready = on && canAsk() && (await localAvailability("en-US")) === "available";
  storage.set(HEARD_KEY, ready ? "on" : "off");
  return !on || ready;
}

/** One loudness reading (0-1) while recording: the newest bar enters on the right. */
export function drawLevel(root, level) {
  const strip = root?.querySelector("[data-eg-live]");
  if (!strip) return;
  const bar = strip.firstElementChild;
  bar.style.transform = `scaleY(${Math.max(0.06, Math.min(1, level * 1.6)).toFixed(2)})`;
  strip.append(bar);
}

/** Starts the on-device helper when the learner turned it on. Safe to call on every draw. */
export async function followRecording(id, recording) {
  if (!recording) {
    const done = session;
    session = null;
    if (!done) return false;
    const text = (await done.stop()).trim();
    if (text) heard.set(done.id, text);
    return Boolean(text);
  }
  if (session || !heardOn()) return false;
  session = { id, stop: async () => "" };
  const live = await startDictation({ lang: "en-US", localOnly: true }); // never a cloud recognizer
  if (!live) return false;
  if (session) session = { id, stop: () => live.stop() };
  else live.stop();
  return false;
}

