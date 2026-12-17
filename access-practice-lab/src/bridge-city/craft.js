// Bridge City craft polish and the switches for G5 (festivals, growing characters, polish).
//   View Transitions: main.js navigate() starts one between city, district and episode when <html data-bc-vt="on">, the browser
//   has the API and motion is not reduced or calm. Sound motifs: one short WebAudio phrase per district, played only when the
//   learner has turned the remembered sound switch on (city.sound, off by default). Loading art: loading.js.
import { pilotCode } from "../engage/flags.js";
import { audioContext } from "../audio-session.js";
import { CRAFT_FLAGS } from "./festivals.js";
import { loadCity } from "./state.js";

const NONE = Object.freeze(Object.fromEntries(CRAFT_FLAGS.map((k) => [k, false])));
let cached = null; // { code, on }
/** { memorable_festivals, memorable_growing_characters, memorable_polish }: on for everyone or through a pilot link. All false when the registry cannot load. */
export async function craftFlags(search) {
  const code = pilotCode(search);
  if (cached?.code === code) return cached.on;
  try {
    const { isEnabled } = await import("../../../shared/flags/index.js");
    const ctx = { env: "production", trustedIds: false, demo: code || undefined };
    cached = { code, on: Object.fromEntries(CRAFT_FLAGS.map((k) => [k, isEnabled(k, ctx)])) };
    return cached.on;
  } catch {
    return NONE;
  }
}

// ── one sound motif per district: [frequency Hz, start s, length s], soft and short ────────────────
export const MOTIFS = Object.freeze({
  Listening: { wave: "sine", notes: [[880, 0, 0.5], [1175, 0.18, 0.6]] }, // a bell
  Reading: { wave: "triangle", notes: [[523, 0, 0.3], [659, 0.22, 0.4]] }, // a turned page
  Speaking: { wave: "triangle", notes: [[196, 0, 0.22], [196, 0.2, 0.22], [247, 0.4, 0.4]] }, // a soft drum
  Writing: { wave: "sine", notes: [[660, 0, 0.1], [784, 0.12, 0.1], [988, 0.24, 0.2]] }, // quick pencil notes
});
/** Pure: what a district plays when sound is on, and nothing when it is off. */
export const motifFor = (domain, soundOn) => (soundOn === true && MOTIFS[domain] ? MOTIFS[domain] : null);
/** Plays the motif of a district. Does nothing, and creates no audio context, unless the remembered sound switch is on. */
export function playMotif(domain, soundOn = loadCity().sound) {
  const m = motifFor(domain, soundOn);
  const ctx = m && audioContext();
  if (!ctx) return false;
  const t0 = ctx.currentTime;
  for (const [hz, at, len] of m.notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = m.wave;
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.0001, t0 + at);
    gain.gain.exponentialRampToValueAtTime(0.07, t0 + at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0 + at);
    osc.stop(t0 + at + len + 0.05);
  }
  return true;
}

/** Turns the polish on for this page: the View Transition marker, and the district motifs on the doors. Returns an undo. */
export function mountPolish(root) {
  document.documentElement.dataset.bcVt = "on";
  const door = (e) => {
    const li = e.target.closest?.(".bc-doors li");
    const domain = li && ["Listening", "Reading", "Speaking", "Writing"].find((d) => li.classList.contains(`d-${d.toLowerCase()}`));
    if (domain) playMotif(domain);
  };
  root.addEventListener("click", door);
  return () => root.removeEventListener("click", door);
}
