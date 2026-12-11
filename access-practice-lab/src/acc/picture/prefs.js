// Picture layer switches. The layer is ON by default; ?pictures=off turns it off for this browser (remembered), and
// ?pictures=on turns it back on. Off means the simulator draws exactly as it did before the picture layer existed.
// Sound: one soft two-note chime after a correct check in learning mode, on by default, switchable in Tools.
const FLAG = "acc.pictures";
const SOUND = "acc.sound";

const store = (env) => {
  try {
    return env.localStorage;
  } catch {
    return null;
  }
};

export function picturesEnabled(env = globalThis) {
  const ls = store(env);
  const q = new URLSearchParams(env.location?.search || "").get("pictures");
  if (q === "off" || q === "on") ls?.setItem(FLAG, q);
  return (ls?.getItem(FLAG) || "on") !== "off";
}

export const soundOn = (env = globalThis) => (store(env)?.getItem(SOUND) || "on") === "on";
export const setSound = (on, env = globalThis) => store(env)?.setItem(SOUND, on ? "on" : "off");

let ctx = null;
/** A quiet rising third (C5 then E5), ~0.35 s. Silent when sound is off or audio is unavailable. */
export function chime(env = globalThis) {
  if (!soundOn(env)) return;
  try {
    const AC = env.AudioContext || env.webkitAudioContext;
    if (!AC) return;
    ctx ||= new AC();
    const t = ctx.currentTime;
    for (const [i, freq] of [523.25, 659.25].entries()) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.05, t + i * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.12);
      osc.stop(t + i * 0.12 + 0.32);
    }
  } catch {}
}
