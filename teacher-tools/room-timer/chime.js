// Soft chime (teacher-tools/room-timer/chime.js): a short sine tone made with WebAudio, so it works offline.
// unlock() must run inside a click or key press, because browsers block audio until the user acts.
let ctx = null;

export function unlock() {
  try {
    ctx ||= new (globalThis.AudioContext || globalThis.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
  } catch {
    ctx = null;
  }
  return Boolean(ctx);
}

function tone(freq, at, length) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.14, at + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

/** kind "step" is one note; "done" is three rising notes. Silent if audio is unavailable. */
export function chime(kind) {
  if (!ctx && !unlock()) return;
  try {
    const t = ctx.currentTime + 0.02;
    if (kind === "done") [523.25, 659.25, 783.99].forEach((f, i) => tone(f, t + i * 0.28, 1.1));
    else tone(659.25, t, 0.9);
  } catch {
    /* audio failed: the visual change still happens */
  }
}
