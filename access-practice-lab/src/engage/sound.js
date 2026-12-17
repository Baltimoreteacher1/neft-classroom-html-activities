// Sound effects for the engagement layer: OFF until the person turns them on, remembered on this device. Every cue is
// synthesized from the notes in tokens.js (no download) and doubles something already shown and announced.
import { forPlayback } from "../audio-session.js";
import { storage } from "../util.js";
import { TOKENS } from "./tokens.js";

const KEY = "accessPracticeLab:v1:engageSound";
let audio = null;
let out = null;

export const soundOn = () => storage.get(KEY) === "on";

export function setSound(on) {
  storage.set(KEY, on ? "on" : "off");
  if (on) playSound("tile");
  return on;
}

export function playSound(name) {
  const notes = TOKENS.sound[name];
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!notes || !Ctx || !soundOn()) return false;
  try {
    if (!audio) {
      audio = new Ctx();
      out = audio.createGain();
      out.gain.value = TOKENS.soundLevel;
      out.connect(audio.destination);
    }
    forPlayback();
    if (audio.state === "suspended") audio.resume();
    for (const [hz, at, len, peak] of notes) {
      const t = audio.currentTime + at;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "triangle";
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(peak, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
      osc.connect(gain).connect(out);
      osc.start(t);
      osc.stop(t + len + 0.05);
    }
    return true;
  } catch {
    return false; // sound is an extra: a blocked audio context changes nothing else
  }
}

/** The toggle. `I` is the page's i18n. Wire with a click on [data-eg-sound]. */
export const soundLabel = (I, on = soundOn()) => (on ? I.S("Sound effects: on", "Efectos de sonido: activados") : I.S("Sound effects: off", "Efectos de sonido: desactivados"));
