// Short interface cues, synthesized on demand. Off until the visitor turns sound on.
let ctx = null;
let on = false;
const CUES = {
  tick: [[620, 0, 0.05, 0.05]], place: [[392, 0, 0.09, 0.09]], right: [[523, 0, 0.14, 0.1], [784, 0.09, 0.22, 0.1]], miss: [[262, 0, 0.16, 0.06]],
  lift: [[196, 0, 0.5, 0.05], [294, 0.2, 0.5, 0.05]], power: [[262, 0, 0.5, 0.08], [392, 0.14, 0.5, 0.08], [523, 0.28, 0.7, 0.09], [659, 0.42, 0.9, 0.08]],
};
export const setSound = (v) => {
  on = v;
};
export function cue(name) {
  const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!on || !Ctx) return;
  ctx ??= new Ctx();
  ctx.resume?.();
  for (const [f, at, len, gain] of CUES[name]) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const t = ctx.currentTime + at;
    o.type = "triangle";
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + len + 0.05);
  }
}
