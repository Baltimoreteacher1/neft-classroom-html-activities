/** Short original motifs. No recorded music. */

let audioCtx = null;
let muted = false;
let pad = null;

function ctx() {
  if (!audioCtx) audioCtx = new AudioContext();
  return audioCtx;
}

export function setMuted(next) {
  muted = next;
  if (pad) pad.gain.gain.value = next ? 0 : 0.03;
}

export async function unlockAudio() {
  const context = ctx();
  if (context.state === "suspended") await context.resume();
  if (pad || muted) return;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = "triangle";
  osc.frequency.value = 196;
  gain.gain.value = 0.03;
  osc.connect(gain);
  gain.connect(context.destination);
  osc.start();
  pad = { osc, gain };
}

export function tone(freq, length = 0.12, type = "sine") {
  if (muted) return;
  const context = ctx();
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.05, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + length);
  osc.connect(gain);
  gain.connect(context.destination);
  osc.start();
  osc.stop(context.currentTime + length);
}

export function succeed() {
  tone(523, 0.08);
  setTimeout(() => tone(659, 0.1), 80);
  setTimeout(() => tone(784, 0.14), 160);
}

export function miss() {
  tone(196, 0.16, "triangle");
}
