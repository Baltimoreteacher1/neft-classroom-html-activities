// The microphone beside a recorder, animated with Rive (rive/voice-mic/, contract rive/voice-mic/contract.json).
//
// voiceMicHTML() renders the static version: the Lab's own microphone icon in a round face. It is decorative;
// the recorder's words (Record / Stop, its status line, level meter and seconds) carry the state either way.
// syncVoiceMics() (called by main.js after every render) upgrades each host to the Rive mic and disposes hosts
// that left the page. The host computes everything: Rive receives `level` (one number, from voice-mic-level.js)
// and booleans, never audio. Recordings stay in recorder.js exactly as before.
// The shared adapter is loaded lazily from its literal site-root path, so the lab bundle never includes it.
import { createLevelMeter } from "./voice-mic-level.js";
import { ICONS, esc } from "./util.js";

let stage = null;
const loadStage = () => (stage ||= import("/assets/rive/rive-stage.js").catch(() => null));

const live = new Map(); // host -> controller proxy
const meters = new Map(); // recorder key -> level meter
const modelOn = new Set(); // model keys whose line is being spoken
const pendingDone = new Set(); // recorder keys whose take just finished, waiting for the re-rendered host

/** Static microphone for the recorder `key`. `model` names the model-voice key that belongs to it. */
export function voiceMicHTML(key, { recording = false, model = key } = {}) {
  return `<div class="voice-mic" data-voice-mic="${esc(key)}" data-voice-mic-model="${esc(model)}" data-recording="${recording ? "true" : "false"}" aria-hidden="true"><span class="voice-mic-face"><svg class="ico voice-mic-ico" aria-hidden="true" focusable="false"><use href="${ICONS}#speaking"></use></svg></span></div>`;
}

const hostsFor = (attr, value) =>
  [...live.keys()].filter((h) => h.isConnected && h.getAttribute(attr) === value);

function hydrate(host) {
  if (live.has(host)) return;
  const key = host.dataset.voiceMic;
  const queued = {};
  const proxy = {
    inner: null,
    disposed: false,
    set(k, v) {
      queued[k] = v;
      this.inner?.set(k, v);
    },
    dispose() {
      this.disposed = true;
      this.inner?.dispose();
    },
  };
  live.set(host, proxy);
  loadStage().then((m) => {
    if (!m || proxy.disposed || !host.isConnected) return pendingDone.delete(key);
    proxy.inner = m.mountRiveAsset(host, "voice-mic", {
      fallback: host.querySelector(".voice-mic-face"),
      values: {
        level: 0,
        recording: host.dataset.recording === "true",
        modelPlaying: modelOn.has(host.dataset.voiceMicModel),
        playing: false,
        ...queued,
      },
    });
    proxy.inner.ready.then((ok) => {
      // A finished take re-renders the recorder, so `done` fires on the new instance once it can show it.
      if (pendingDone.delete(key) && ok && !proxy.disposed && host.dataset.recording !== "true")
        proxy.inner.fire("done");
    });
  });
}

let listening = false;
function listenForPlayback() {
  if (listening) return;
  listening = true;
  const onMedia = (e) => {
    const audio = e.target;
    if (!(audio instanceof HTMLMediaElement)) return;
    const host = audio.closest(".recorder")?.querySelector("[data-voice-mic]");
    const ctl = host && live.get(host);
    if (!ctl) return;
    const any = [...audio.closest(".recorder").querySelectorAll("audio")].some(
      (a) => !a.paused && !a.ended,
    );
    ctl.set("playing", any);
    host.dataset.playing = String(any);
  };
  for (const type of ["play", "pause", "ended"]) document.addEventListener(type, onMedia, true);
}

/** Upgrade every microphone host in the page and dispose the ones that left it. Idempotent. */
export function syncVoiceMics(root = document) {
  for (const [host, ctl] of live) {
    if (!host.isConnected) {
      ctl.dispose();
      live.delete(host);
    }
  }
  const hosts = root.querySelectorAll("[data-voice-mic]");
  if (!hosts.length && !live.size) {
    pendingDone.clear();
    return;
  }
  listenForPlayback();
  for (const host of hosts) hydrate(host);
  const present = new Set(
    [...document.querySelectorAll("[data-voice-mic]")].map((h) => h.dataset.voiceMic),
  );
  for (const key of pendingDone) if (!present.has(key)) pendingDone.delete(key);
}

/** The recorder's analyser bytes for `key`, once per frame: smoothed into `level` (bytes never leave this tab). */
export function voiceMicLevel(key, samples) {
  if (!samples) return 0;
  let meter = meters.get(key);
  if (!meter) meters.set(key, (meter = createLevelMeter()));
  const v = meter.push(samples);
  for (const host of hostsFor("data-voice-mic", key)) {
    live.get(host)?.set("level", v);
    host.style.setProperty("--lvl", v.toFixed(2));
  }
  return v;
}

/** The take on `key` finished: level back to 0, and `done` waits for the re-rendered host. */
export function voiceMicStopped(key) {
  meters.get(key)?.reset();
  meters.delete(key);
  for (const host of hostsFor("data-voice-mic", key)) {
    live.get(host)?.set("level", 0);
    host.style.setProperty("--lvl", "0");
  }
  pendingDone.add(key);
}

/** The model voice for `modelKey` started (true) or stopped (false) speaking. */
export function voiceMicModel(modelKey, on) {
  if (on) modelOn.add(modelKey);
  else modelOn.delete(modelKey);
  for (const host of hostsFor("data-voice-mic-model", modelKey)) {
    live.get(host)?.set("modelPlaying", Boolean(on));
    host.dataset.modelPlaying = String(Boolean(on));
  }
}
