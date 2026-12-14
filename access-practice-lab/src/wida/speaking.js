// Speaking flow for WIDA Practice Tests, following the ACCESS Online Speaking screens (WIDA sample-item scripting
// and "Preparing Students", rev. 9/2026): a microphone check (stars fill while the student counts aloud, then
// "Can you hear your recording?"), a test administrator who gives the input and asks, a model student who answers
// a parallel question first, and one recording per task: Record stays off until the administrator stops, the
// screen says how many seconds the student has, Record becomes Stop with a green circle, the last 10 seconds turn
// into a red octagon that fills in 2-second steps, then "Recording Finished". No re-recording.
// Our own characters (Mr. Díaz, the test guide; Amara, the model student) stand in for the test's.
import { BASE, html, icon } from "../util.js";
import * as audioStore from "../audio-store.js";
import { canRecord, start as startRec, stop as stopRec, takesFor } from "../recorder.js";
import { speakingTasks } from "./engine.js";
import { mountSpeakingRive, speakingMicHostHTML } from "./speaking-rive.js";
import { SPEAKING_CAST } from "./voices.js";
import {
  S,
  T,
  domainRec,
  doneScreen,
  go,
  persist,
  pictureHTML,
  playButtonHTML,
  say,
  setNext,
  setProgress,
  showScreen,
} from "./player.js";

export const GUIDE = { name: "Mr. Díaz", img: "pictures/wida/guide-diaz.svg" };
export const MODEL = { name: "Amara", img: "pictures/wida/model-amara.svg" };
export const takeKey = (taskId) => `wida:${S.cluster}:${taskId}`;
let timer = 0;
let riveCtrl = null;

function disposeRive() {
  riveCtrl?.dispose?.();
  riveCtrl = null;
}

const tasks = () => speakingTasks(S.form, domainRec().tier || "BC");
const seconds = (task) =>
  Math.round(task.responseSeconds * (S.settings.extendedSpeaking ? 1.5 : 1));
const stripSpeaker = (line) => String(line).replace(/^\s*[A-Z][\w .'-]{0,30}:\s+/, "");

function bubble(who, text, side = "left") {
  return html`<figure class="wt-speaker is-${side}">
    <img src="${BASE}/${who.img}" alt="" width="96" height="96" />
    <figcaption><strong>${who.name}</strong><span class="wt-bubble">${text}</span></figcaption>
  </figure>`;
}

function clearTimer() {
  clearInterval(timer);
  timer = 0;
}

// ---------- microphone check ----------
function micCheck() {
  if (!canRecord()) {
    domainRec().noMic = true;
    persist();
    return showScreen(
      html`<section class="wt-directions">
        <h2 data-focus>${T("This device cannot record.", "Este dispositivo no puede grabar.")}</h2>
        <p>
          ${T("You can still practice. Say each answer out loud when it is your turn. A grown-up can listen.", "Igual puedes practicar. Di cada respuesta en voz alta cuando sea tu turno. Un adulto puede escuchar.")}
        </p>
      </section>`,
      { next: { enabled: true, onNext: () => go("intro:0") } },
    );
  }
  showScreen(
    html`<section class="wt-mic">
      <h2 data-focus>${T("Microphone Check", "Prueba del micrófono")}</h2>
      <p>
        ${T("Press Record. Count out loud: 1, 2, 3, 4, 5. Speak loud enough to fill the stars.", "Presiona Grabar. Cuenta en voz alta: 1, 2, 3, 4, 5. Habla fuerte para llenar las estrellas.")}
      </p>
      <div class="wt-stars" aria-hidden="true">
        ${[0, 1, 2, 3, 4].map(() => html`<span class="wt-star">★</span>`)}
      </div>
      <button type="button" class="wt-record" data-mic-record>
        ${icon("record")}<span>${T("Record", "Grabar")}</span>
      </button>
      <p class="wt-note" data-mic-status role="status"></p>
    </section>`,
    { next: { enabled: false, onNext: () => {} } },
  );
  S.onStageClick = async (e) => {
    const rec = e.target.closest("[data-mic-record]");
    if (rec) {
      if (rec.dataset.on === "1") return stopRec();
      const stars = [...S.root.querySelectorAll(".wt-star")];
      let filled = 0;
      let loud = 0;
      rec.dataset.on = "1";
      rec.querySelector("span").textContent = S.I.S("Stop", "Detener");
      try {
        await startRec(takeKey("mic"), {
          maxSeconds: 8,
          onLevel: (level) => {
            loud = level > 0.18 ? loud + 1 : loud;
            if (loud > 12 && filled < stars.length) {
              stars[filled].classList.add("is-on");
              filled += 1;
              loud = 0;
              say(S.I.S(`${filled} stars`, `${filled} estrellas`));
            }
          },
          onStop: () => heardScreen(filled),
        });
      } catch {
        domainRec().noMic = true;
        persist();
        S.root.querySelector("[data-mic-status]").textContent = S.I.S(
          "The microphone is blocked. Allow the microphone in the browser, or go on and say your answers out loud.",
          "El micrófono está bloqueado. Permite el micrófono en el navegador, o sigue y di tus respuestas en voz alta.",
        );
        setNext(true);
        S.onNext = () => go("intro:0");
      }
    }
  };
}

function heardScreen(filled) {
  const take = takesFor(takeKey("mic")).at(-1);
  showScreen(
    html`<section class="wt-mic">
      <h2 data-focus>${T("Can You Hear Your Recording?", "¿Puedes escuchar tu grabación?")}</h2>
      ${filled ? "" : html`<p class="wt-alert" role="alert">${T("We did not hear you. Speak a little louder and try again.", "No te escuchamos. Habla un poco más fuerte e inténtalo otra vez.")}</p>`}
      ${take ? html`<audio controls src="${take.url}" class="wt-mic-audio"></audio>` : ""}
      <div class="wt-done-actions">
        <button type="button" class="btn btn-primary" data-mic-ok ${filled ? "" : "disabled"}>
          ${T("I Heard My Recording", "Escuché mi grabación")}
        </button>
        <button type="button" class="btn" data-mic-again>
          ${T("Try Again", "Intentar otra vez")}
        </button>
      </div>
    </section>`,
    { next: { enabled: false, onNext: () => {} } },
  );
  S.onStageClick = (e) => {
    if (e.target.closest("[data-mic-ok]")) go("intro:0");
    if (e.target.closest("[data-mic-again]")) micCheck();
  };
}

// ---------- task screens ----------
function introScreen(n) {
  const { folder } = tasks()[n];
  const key = `${folder.id}:intro`;
  S.current = { key, audioLines: folder.intro, fixed: SPEAKING_CAST };
  showScreen(
    html`<section class="wt-speak">
      <p class="wt-folder-name">${folder.theme}</p>
      ${pictureHTML(folder.picture)} ${bubble(GUIDE, folder.intro.map(stripSpeaker).join(" "))}
      ${playButtonHTML(key)}
    </section>`,
    {
      next: { enabled: Boolean(S.audioDone[key]), onNext: () => go(`model:${n}`) },
      progress: [n, tasks().length],
    },
  );
  S.onStageClick = null;
}

function modelScreen(n) {
  const { folder, task } = tasks()[n];
  const key = `${task.id}:model`;
  S.current = {
    key,
    audioLines: [`Teacher: ${task.modelQuestion}`, `Student: ${task.modelResponse}`],
    fixed: SPEAKING_CAST,
  };
  showScreen(
    html`<section class="wt-speak">
      <p class="wt-folder-name">
        ${folder.theme} · ${T(`Listen to ${MODEL.name}`, `Escucha a ${MODEL.name}`)}
      </p>
      ${pictureHTML(folder.picture, "is-medium")} ${bubble(GUIDE, task.modelQuestion)}
      ${bubble(MODEL, task.modelResponse, "right")} ${playButtonHTML(key)}
    </section>`,
    {
      next: { enabled: Boolean(S.audioDone[key]), onNext: () => go(`task:${n}`) },
      progress: [n, tasks().length],
    },
  );
  S.onStageClick = null;
}

function recorderHTML(task, done) {
  const secs = seconds(task);
  if (done)
    return html`<div class="wt-rec-done-wrap">
      <p class="wt-rec-finished" role="status">
        ${icon("check")} ${T("Recording Finished", "Grabación terminada")}
      </p>
      ${S.mode === "coach" ? html`<button type="button" class="btn btn-small" data-rec-retry>${T("Try again", "Intentar otra vez")}</button>` : ""}
    </div>`;
  return html`<div class="wt-recorder" data-recorder>
    <p class="wt-rec-time" data-rec-time>
      ${T(`You have ${secs} seconds to speak.`, `Tienes ${secs} segundos para hablar.`)}
    </p>
    ${speakingMicHostHTML(S.I)}
    <button type="button" class="wt-record" data-rec-btn disabled>
      ${icon("record")}<span>${T("Record", "Grabar")}</span>
    </button>
    <span class="wt-rec-indicator" data-rec-ind aria-hidden="true"></span>
  </div>`;
}

function taskScreen(n) {
  const { folder, task } = tasks()[n];
  const d = domainRec();
  d.recorded ||= {};
  const key = `${task.id}:prompt`;
  const done = d.recorded[task.id] != null;
  S.current = { key, audioLines: [`Teacher: ${task.prompt}`], fixed: SPEAKING_CAST };
  showScreen(
    html`<section class="wt-speak is-turn">
      <p class="wt-folder-name">${folder.theme} · ${T("Your turn", "Tu turno")}</p>
      ${pictureHTML(folder.picture, "is-medium")} ${bubble(GUIDE, task.prompt)}
      ${done ? "" : playButtonHTML(key)} ${recorderHTML(task, done)}
    </section>`,
    { next: { enabled: done, onNext: () => go(nextStep(n)) }, progress: [n, tasks().length] },
  );
  disposeRive();
  if (!done) {
    riveCtrl = mountSpeakingRive(S.root);
    riveCtrl.update({ phase: S.audioDone[key] ? "idle" : "guideSpeaking", recording: false, level: 0 });
  }
  S.onAudioDone = (k) => {
    if (k !== key) return;
    riveCtrl?.update({ phase: "idle", recording: false, level: 0 });
    const btn = S.root.querySelector("[data-rec-btn]");
    if (btn) btn.disabled = false;
    if (d.noMic)
      btn.querySelector("span").textContent = S.I.S("Start speaking", "Empezar a hablar");
  };
  if (S.audioDone[key]) S.onAudioDone(key);
  S.onStageClick = async (e) => {
    if (e.target.closest("[data-rec-delete]")) {
      const take = takesFor(takeKey(task.id)).at(-1);
      if (take) await audioStore.remove(take.id);
      domainRec().kept = false;
      persist();
      S.root.querySelector("[data-rec-delete]")?.parentElement?.remove();
      return;
    }
    if (S.mode === "coach" && e.target.closest("[data-rec-retry]")) {
      delete d.recorded[task.id];
      persist();
      taskScreen(n);
      return;
    }
    const btn = e.target.closest("[data-rec-btn]");
    if (!btn || btn.disabled) return;
    if (btn.dataset.on === "1") return finish(task, n, true);
    begin(task, n, btn);
  };
}

function begin(task, n, btn) {
  const d = domainRec();
  const total = seconds(task);
  let left = total;
  btn.dataset.on = "1";
  btn.classList.add("is-recording");
  btn.querySelector("span").textContent = S.I.S("Stop", "Detener");
  const ind = S.root.querySelector("[data-rec-ind]");
  const time = S.root.querySelector("[data-rec-time]");
  ind.className = "wt-rec-indicator is-go";
  const tick = () => {
    left -= 1;
    if (time) time.textContent = S.I.S(`${left} seconds left`, `Quedan ${left} segundos`);
    if (left <= 10) {
      ind.className = "wt-rec-indicator is-stop";
      ind.style.setProperty("--fill", String(Math.min(5, Math.ceil((10 - left) / 2)) / 5));
    }
    if (left <= 0) finish(task, n, false);
  };
  timer = setInterval(tick, 1000);
  riveCtrl?.update({ phase: "recording", recording: true, level: 0.1 });
  if (!d.noMic) {
    startRec(takeKey(task.id), {
      maxSeconds: total + 1,
      onLevel: (level) => riveCtrl?.update({ phase: "recording", recording: true, level }),
    }).catch(() => {
      d.noMic = true;
      persist();
    });
  }
  S.recStarted = Date.now();
  S.recording = true;
  say(S.I.S("Recording", "Grabando"));
}

async function finish(task, n) {
  clearTimer();
  S.recording = false;
  riveCtrl?.update({ phase: "done", recording: false, level: 0 });
  disposeRive();
  const d = domainRec();
  let kept = false;
  if (!d.noMic) {
    // Wait for the take, then keep it on this device so the report can play it back and a teacher can delete it.
    await stopRec();
    const take = takesFor(takeKey(task.id)).at(-1);
    if (take && audioStore.available()) kept = await audioStore.keep(take, takeKey(task.id));
  }
  d.recorded[task.id] = Math.round((Date.now() - (S.recStarted || Date.now())) / 1000);
  d.kept = Boolean(kept);
  persist();
  const host = S.root.querySelector("[data-recorder]");
  if (host)
    host.outerHTML = `<div class="wt-rec-done-wrap"><p class="wt-rec-finished" role="status">${S.I.S("Recording Finished", "Grabación terminada")}</p>${
      kept
        ? `<p class="wt-rec-kept">${S.I.S("Saved on this device for your teacher. It is never sent.", "Guardado en este dispositivo para tu docente. Nunca se envía.")} <button type="button" class="btn btn-small btn-ghost" data-rec-delete>${S.I.S("Delete", "Borrar")}</button></p>`
        : ""
    }${S.mode === "coach" ? `<button type="button" class="btn btn-small" data-rec-retry>${S.I.S("Try again", "Intentar otra vez")}</button>` : ""}</div>`;
  say(S.I.S("Recording Finished", "Grabación terminada"));
  setNext(true);
}

function nextStep(n) {
  const list = tasks();
  if (n + 1 >= list.length) {
    const d = domainRec();
    d.done = true;
    d.finishedAt = new Date().toISOString();
    return "done";
  }
  return list[n + 1].folder.id !== list[n].folder.id ? `intro:${n + 1}` : `model:${n + 1}`;
}

function directions() {
  const tier = domainRec().tier;
  showScreen(
    html`<section class="wt-directions">
      <h2>${T("Speaking Test", "Prueba de expresión oral")}</h2>
      <div class="wt-cast">
        ${bubble(GUIDE, S.I.S("Hello! I am Mr. Díaz. I will ask you some questions.", "¡Hola! Soy el Sr. Díaz. Te haré algunas preguntas."))}${bubble(MODEL, S.I.S("I am Amara. I will answer first so you can hear how.", "Soy Amara. Yo responderé primero para que escuches cómo."), "right")}
      </div>
      <ol class="wt-steps">
        <li>
          ${T("Put on your headset with the microphone.", "Ponte los audífonos con micrófono.")}
        </li>
        <li>
          ${T("Listen to Mr. Díaz and to Amara. Then it is your turn.", "Escucha al Sr. Díaz y a Amara. Luego es tu turno.")}
        </li>
        <li>
          ${T("When Mr. Díaz stops talking, press Record and speak. You have one chance for each question.", "Cuando el Sr. Díaz deje de hablar, presiona Grabar y habla. Tienes una oportunidad para cada pregunta.")}
        </li>
        <li>
          ${T("Press Stop when you finish, or the recording stops when time is up.", "Presiona Detener cuando termines, o la grabación se detiene cuando se acaba el tiempo.")}
        </li>
      </ol>
      <p class="wt-note">
        ${T(`Speaking tier: ${tier === "BC" ? "B/C" : tier === "preA" ? "Pre-A" : "A"} · ${tasks().length} tasks`, `Nivel de la prueba: ${tier === "BC" ? "B/C" : tier === "preA" ? "Pre-A" : "A"} · ${tasks().length} tareas`)}
      </p>
    </section>`,
    {
      next: {
        enabled: true,
        label: S.I.S("Begin the test", "Comenzar la prueba"),
        onNext: () => go("mic"),
      },
    },
  );
  S.onStageClick = null;
}

export function speakingStep(step) {
  clearTimer();
  S.recording = false;
  disposeRive();
  S.onUnmount = () => {
    clearTimer();
    disposeRive();
  };
  S.onAudioDone = null;
  if (step === "directions") return directions();
  if (step === "mic") return micCheck();
  if (step === "done") return doneScreen();
  const [kind, raw] = step.split(":");
  const n = Number(raw);
  if (!tasks()[n]) return go("directions");
  if (kind === "intro") return introScreen(n);
  if (kind === "model") return modelScreen(n);
  if (kind === "task") return taskScreen(n);
  setProgress(0, 1);
  return go("directions");
}
