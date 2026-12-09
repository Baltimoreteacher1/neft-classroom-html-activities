// Future Language Lab — quiet procedural sound (shared foundation, Wave 0).
//
// Zero dependencies, zero downloads: every cue is synthesized with the Web Audio API from soft sine/triangle voices
// (warm marimba, harp and wood timbres; nothing sharp, nothing above ~1 kHz fundamental). The master gain is capped
// at 0.12. The AudioContext is created lazily on the first cue after a user gesture. Sound is:
//   - off whenever calm motion is on (OS prefers-reduced-motion or the site's Comfort setting), whatever the toggle;
//   - otherwise on/off by the student's toggle, persisted in localStorage["fl:sfx"] ("on" | "off", default "on").
// Sound never carries meaning on its own: every cue doubles something already shown and announced in text.

import { reducedMotion } from "./stage-motion.js";

const KEY = "fl:sfx";
const MASTER = 0.12;
const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0]; // C5 D5 E5 G5 A5

let ctx = null;
let master = null;
let lastSlider = 0;

function readPref() {
  try {
    return globalThis.localStorage?.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

/** True when the student's toggle is on (independent of calm mode). */
export function sfxPreferred() {
  return readPref();
}

/** True when a cue would actually play now. */
export function sfxEnabled() {
  return readPref() && !reducedMotion();
}

/** Set the student's choice and return it. */
export function setSfxEnabled(on) {
  try {
    globalThis.localStorage?.setItem(KEY, on ? "on" : "off");
  } catch {
    /* storage blocked: the choice lasts for this page only */
  }
  if (!on && ctx?.state === "running") ctx.suspend?.().catch(() => {});
  return Boolean(on);
}

function audio() {
  if (!sfxEnabled()) return null;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = MASTER;
      // A gentle low-pass keeps every cue warm.
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2400;
      master.connect(lp).connect(ctx.destination);
    } catch {
      ctx = null;
      return null;
    }
  }
  if (ctx.state === "suspended") ctx.resume?.().catch(() => {});
  return ctx;
}

/** One soft voice: frequency, start offset (s), length (s), peak (0..1 of master), wave type. */
function voice(freq, at = 0, len = 0.35, peak = 0.6, type = "sine") {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + len + 0.05);
}

/** Marimba-like note: fundamental plus a quiet 4th harmonic that decays faster. */
function marimba(freq, at = 0, peak = 0.55) {
  voice(freq, at, 0.42, peak, "sine");
  voice(freq * 4, at, 0.09, peak * 0.12, "sine");
}

/** Wooden knock: a short low triangle thump. */
function wood(freq = 196, at = 0, peak = 0.5) {
  voice(freq, at, 0.12, peak, "triangle");
  voice(freq * 2.7, at, 0.05, peak * 0.15, "sine");
}

export function tilePick() {
  wood(330, 0, 0.3);
}

/** Word tile snaps into blank `stepIndex`: climbs C5 D5 E5 G5 A5 as blanks fill. */
export function tileSnap(stepIndex = 0) {
  marimba(PENTA[Math.max(0, Math.min(PENTA.length - 1, stepIndex))] / 2, 0, 0.5);
}

/** Soft low "sonar" when a world clue is inspected. */
export function clueDiscover() {
  voice(392, 0, 0.6, 0.35, "sine");
  voice(587.33, 0.08, 0.5, 0.18, "sine");
}

/** A goal turns green while writing: gentle ascending harp harmonic. */
export function goalTick(index = 0) {
  const f = PENTA[index % PENTA.length] / 2;
  voice(f, 0, 0.5, 0.35, "triangle");
  voice(f * 1.5, 0.06, 0.45, 0.18, "sine");
}

/** The world changes because of the student's words: a warm layered chord swell. */
export function worldTransform() {
  [261.63, 329.63, 392.0].forEach((f, i) => voice(f, i * 0.05, 0.9, 0.32, "triangle"));
  voice(523.25, 0.18, 0.7, 0.14, "sine");
}

/** The world pushed back (route blocked, sequence jammed): a curious low double knock, never a buzzer. */
export function worldPushback() {
  wood(174.61, 0, 0.45);
  wood(146.83, 0.16, 0.4);
}

/** Slider moved (throttled to one tick per 80 ms): pitch follows the value. */
export function sliderTick(normVal = 0.5) {
  const now = globalThis.performance?.now?.() ?? Date.now();
  if (now - lastSlider < 80) return;
  lastSlider = now;
  voice(220 + Math.max(0, Math.min(1, normVal)) * 220, 0, 0.07, 0.25, "triangle");
}

/** Passport stamp: a paper thump and a bright marimba triad. */
export function stampComplete() {
  wood(110, 0, 0.6);
  [523.25, 659.25, 783.99].forEach((f, i) => marimba(f / 2, 0.12 + i * 0.07, 0.45));
}

/** A new piece of evidence arrives in the Council: a two-note newsroom chime, low and round. */
export function twistAlert() {
  marimba(392.0, 0, 0.45);
  marimba(523.25, 0.14, 0.4);
}
