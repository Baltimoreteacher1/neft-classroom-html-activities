// Record control: record, stop, listen, record again. Audio is captured on this device with MediaRecorder and
// handed to the caller as a Blob in memory. Nothing here uploads, stores or sends audio, and it never uses a
// browser speech-recognition API (which can send audio to a cloud service).
import { html, toHtml } from "../../util.js";

/** Pure state machine so the flow is testable without a browser. States: idle, asking, recording, recorded, unsupported, denied, error. */
export function nextState(state, event) {
  const t = {
    idle: { start: "asking", unsupported: "unsupported" },
    asking: { granted: "recording", denied: "denied", unsupported: "unsupported", fail: "error" },
    recording: { stop: "recorded", fail: "error" },
    recorded: { start: "asking", discard: "idle" },
    denied: { start: "asking" },
    error: { start: "asking" },
    unsupported: {},
  };
  return t[state]?.[event] ?? state;
}

const MAX_MS_DEFAULT = 60000;

/** renderRecordControlHTML({ I, state = "idle", maxSeconds }) -> markup. State drives which buttons show. */
export function renderRecordControlHTML({ I, state = "idle" } = {}) {
  const status = {
    idle: I.S("Ready. Press Record to start.", "Listo. Pulse Grabar para empezar."),
    asking: I.S("Waiting for the microphone.", "Esperando el micrófono."),
    recording: I.S("Recording. Press Stop when you are done.", "Grabando. Pulse Detener cuando termine."),
    recorded: I.S("Recording saved on this device. You can listen to it.", "Grabación guardada en este dispositivo. Puede escucharla."),
    denied: I.S("The microphone is blocked. Allow it in the browser, or skip this step.", "El micrófono está bloqueado. Permítalo en el navegador, o omita este paso."),
    error: I.S("Recording did not work. Try again, or skip this step.", "La grabación no funcionó. Inténtelo de nuevo, u omita este paso."),
    unsupported: I.S("This device cannot record audio here. You can skip this step.", "Este dispositivo no puede grabar audio aquí. Puede omitir este paso."),
  }[state];
  const btn = (act, en, es, cls = "btn-secondary", extra = "") =>
    html`<button type="button" class="btn ${cls}" data-act="${act}" ${extra}>${I.T(en, es)}</button>`;
  const canRecord = ["idle", "recorded", "denied", "error"].includes(state);
  return toHtml(
    html`<div class="lp-record" data-state="${state}">
      <p class="lp-record__note">${I.T("Audio stays on this device. Nothing is uploaded.", "El audio se queda en este dispositivo. No se sube nada.")}</p>
      <div class="lp-record__buttons">
        ${canRecord ? btn("record", state === "recorded" ? "Record again" : "Record", state === "recorded" ? "Grabar de nuevo" : "Grabar", "btn-primary") : ""}
        ${state === "recording" ? btn("stop", "Stop", "Detener", "btn-primary") : ""}
        ${state === "recorded" ? btn("listen", "Listen", "Escuchar") : ""}
        ${state === "recorded" ? btn("discard", "Delete", "Borrar", "ghost") : ""}
      </div>
      <p class="lp-record__status" role="status" aria-live="polite">${status}</p>
    </div>`,
  );
}

/**
 * wireRecordControl(root, { I, onRecorded(blob), onDiscard, onState(state), maxMs, env })
 * `env` lets tests inject { getUserMedia, MediaRecorder, URL, Audio }; the defaults are the page's own.
 * -> { destroy, state() }. destroy() stops the tracks, revokes the object URL and drops the Blob.
 */
export function wireRecordControl(root, { I, onRecorded, onDiscard, onState, maxMs = MAX_MS_DEFAULT, env = {} } = {}) {
  const win = root.ownerDocument.defaultView;
  const getUserMedia = env.getUserMedia ?? (win.navigator.mediaDevices?.getUserMedia ? (c) => win.navigator.mediaDevices.getUserMedia(c) : null);
  const Recorder = env.MediaRecorder ?? win.MediaRecorder;
  const URLApi = env.URL ?? win.URL;
  const AudioApi = env.Audio ?? win.Audio;
  let state = !getUserMedia || !Recorder ? "unsupported" : "idle";
  let stream = null;
  let recorder = null;
  let blob = null;
  let url = null;
  let player = null;
  let timer = null;

  const paint = () => {
    const keep = root.querySelector("[data-act]:focus")?.dataset.act;
    root.innerHTML = renderRecordControlHTML({ I, state });
    const target = keep && root.querySelector(`[data-act="${keep}"]`);
    if (target) target.focus();
    onState?.(state);
  };
  const go = (event) => {
    state = nextState(state, event);
    paint();
  };
  const release = () => {
    clearTimeout(timer);
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
  };
  const dropAudio = () => {
    player?.pause?.();
    player = null;
    if (url) URLApi.revokeObjectURL(url);
    url = null;
    blob = null;
  };

  async function start() {
    if (!["idle", "recorded", "denied", "error"].includes(state)) return;
    dropAudio();
    go("start");
    try {
      stream = await getUserMedia({ audio: true });
    } catch (err) {
      go(err && (err.name === "NotAllowedError" || err.name === "SecurityError") ? "denied" : "fail");
      return;
    }
    const chunks = [];
    try {
      recorder = new Recorder(stream);
    } catch {
      release();
      go("fail");
      return;
    }
    recorder.ondataavailable = (e) => e.data?.size && chunks.push(e.data);
    recorder.onerror = () => {
      release();
      go("fail");
    };
    recorder.onstop = () => {
      release();
      blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
      go("stop");
      onRecorded?.(blob);
    };
    recorder.start();
    go("granted");
    timer = setTimeout(stop, maxMs);
  }
  function stop() {
    if (state === "recording" && recorder?.state !== "inactive") recorder.stop();
  }
  function listen() {
    if (!blob) return;
    url ??= URLApi.createObjectURL(blob);
    player?.pause?.();
    player = new AudioApi(url);
    player.play?.();
  }
  function discard() {
    dropAudio();
    go("discard");
    onDiscard?.();
  }

  const click = (e) => {
    const b = e.target.closest?.("[data-act]");
    if (!b || !root.contains(b)) return;
    ({ record: start, stop, listen, discard })[b.dataset.act]?.();
  };
  root.addEventListener("click", click);
  if (!root.querySelector(".lp-record")) paint();
  return {
    state: () => state,
    destroy() {
      root.removeEventListener("click", click);
      release();
      dropAudio();
    },
  };
}
