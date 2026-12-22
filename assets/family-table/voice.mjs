// Narration: one recorded file per lesson and language, with the start and end of every line, fetched the first time a
// family taps Listen. A line with no recording is spoken by the device's own voice.
import { button, h, icon, langMode, t } from "./kit.mjs";
import common from "./common-data.mjs";

const BASE = "/assets/family-table/audio/";
const player = typeof Audio === "function" ? new Audio() : null;
let cues = null;
let table = null;
let token = 0;
let active = null;

const load = () => {
  cues ??= fetch(`${BASE}cues.json`)
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))
    .then((loaded) => {
      table = loaded;
      return loaded;
    });
  return cues;
};
/** Fetch the index as soon as the table opens, so a later tap can start sound at once. */
export const preload = () => void load();

function finish() {
  active?.removeAttribute("data-playing");
  active = null;
}
export function hush() {
  token++;
  player?.pause();
  window.speechSynthesis?.cancel();
  finish();
}

const deviceVoice = (text, lang) =>
  new Promise((done) => {
    const synth = window.speechSynthesis;
    if (!synth) return done();
    const line = new SpeechSynthesisUtterance(text);
    line.lang = lang === "es" ? "es-US" : "en-US";
    line.rate = 0.95;
    line.onend = line.onerror = done;
    synth.speak(line);
  });

function recorded(file, [from, to], mine) {
  return new Promise((done, fail) => {
    const src = `${BASE}${file}`;
    const watch = () => {
      if (mine !== token) return stop(done);
      if (player.currentTime >= to || player.ended) {
        player.pause();
        stop(done);
      }
    };
    const timer = setInterval(watch, 40);
    const stop = (then) => {
      clearInterval(timer);
      then();
    };
    const begin = () => {
      player.currentTime = from;
      player.play().catch(() => stop(fail));
    };
    if (player.src.split("#")[0].endsWith(src) && player.readyState >= 1) begin();
    else {
      // play() runs inside the family's tap; phones refuse it after a wait.
      player.src = `${src}#t=${from}`;
      player.addEventListener("loadedmetadata", () => {
        player.currentTime = from;
      }, { once: true });
      player.addEventListener("error", () => stop(fail), { once: true });
      player.play().catch(() => stop(fail));
    }
  });
}

async function utter(pair, mine) {
  const mode = langMode();
  const found = table ?? (await load());
  for (const l of mode === "bilingual" ? ["en", "es"] : [mode === "es" ? "es" : "en"]) {
    if (mine !== token) return;
    const text = (l === "es" ? pair.spokenEs : pair.spoken) || pair[l];
    const cue = found[l]?.[text];
    try {
      if (!cue || !player) throw new Error("no recording");
      await recorded(cue[0], [cue[1], cue[2]], mine);
    } catch {
      if (mine === token) await deviceVoice(text, l);
    }
  }
}

async function speak(pair, btn) {
  const again = active === btn;
  hush();
  if (again) return;
  const mine = token;
  active = btn;
  btn.setAttribute("data-playing", "");
  await utter(pair, mine);
  if (mine === token) finish();
}

/** Say one line now (the mural's song). Ends early if another line or screen takes over. */
export async function say(pair) {
  hush();
  await utter(pair, token);
}

/** A Listen button for one line. */
export function listen(pair, cls = "") {
  const btn = button(
    [icon("speaker"), h("span", {}, t(common.nav.listen))],
    () => speak(pair, btn),
    `ft-listen ${cls}`,
  );
  return btn;
}
