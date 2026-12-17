// Rate Works — sound. Every sound is synthesised here with the Web Audio API
// (original, no sample files). Three separate channels, each off by default and
// each with its own switch: effects, music, and narration (the browser's own
// speech voice reading Inés's lines). Every sound has a visual twin on screen.

let ctx = null;
let master = null;
let musicGain = null;
let musicNodes = [];
const on = { sfx: false, music: false, voice: false };

function ensure() {
  if (ctx) return ctx;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

export function setChannel(name, value) {
  on[name] = !!value;
  if (name === "music") (value ? startMusic : stopMusic)();
  if (name === "voice" && !value) globalThis.speechSynthesis?.cancel();
}

export function unlock() {
  const c = ensure();
  if (c && c.state === "suspended") c.resume().catch(() => {});
  if (on.music && !musicNodes.length) startMusic();
}

function tone({ f = 440, f2 = null, t = 0.15, type = "sine", g = 0.25, delay = 0 }) {
  const c = ensure();
  if (!c || !on.sfx) return;
  const now = c.currentTime + delay;
  const o = c.createOscillator();
  const v = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, now);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + t);
  v.gain.setValueAtTime(0.0001, now);
  v.gain.exponentialRampToValueAtTime(g, now + 0.012);
  v.gain.exponentialRampToValueAtTime(0.0001, now + t);
  o.connect(v).connect(master);
  o.start(now);
  o.stop(now + t + 0.02);
}

export const sfx = {
  tap: () => tone({ f: 660, t: 0.06, type: "triangle", g: 0.12 }),
  place: () => tone({ f: 330, f2: 520, t: 0.09, type: "triangle", g: 0.15 }),
  crank: (i = 0) => tone({ f: 180 + (i % 4) * 30, t: 0.05, type: "square", g: 0.05 }),
  item: (i = 0) => tone({ f: 520 + (i % 6) * 40, t: 0.07, type: "sine", g: 0.08 }),
  good: () => {
    tone({ f: 523, t: 0.18, g: 0.18 });
    tone({ f: 659, t: 0.18, g: 0.16, delay: 0.09 });
    tone({ f: 784, t: 0.32, g: 0.16, delay: 0.18 });
  },
  jam: () => {
    tone({ f: 140, f2: 70, t: 0.35, type: "sawtooth", g: 0.12 });
    tone({ f: 95, t: 0.25, type: "square", g: 0.06, delay: 0.05 });
  },
  powerOut: () => tone({ f: 300, f2: 60, t: 0.7, type: "triangle", g: 0.18 }),
  level: () => [523, 659, 784, 1047].forEach((f, i) => tone({ f, t: 0.3, g: 0.14, delay: i * 0.11 })),
};

function startMusic() {
  const c = ensure();
  if (!c || !on.music || musicNodes.length) return;
  musicGain = c.createGain();
  musicGain.gain.value = 0.0001;
  musicGain.connect(master);
  musicGain.gain.exponentialRampToValueAtTime(0.05, c.currentTime + 2);
  // A slow, warm pad: three detuned triangle voices on an F-major-7 chord.
  for (const f of [174.61, 220, 261.63, 329.63]) {
    const o = c.createOscillator();
    o.type = "triangle";
    o.frequency.value = f;
    const lfo = c.createOscillator();
    const lg = c.createGain();
    lfo.frequency.value = 0.07 + f / 10000;
    lg.gain.value = 1.5;
    lfo.connect(lg).connect(o.detune);
    o.connect(musicGain);
    o.start();
    lfo.start();
    musicNodes.push(o, lfo);
  }
}

function stopMusic() {
  for (const n of musicNodes) {
    try {
      n.stop();
    } catch {}
  }
  musicNodes = [];
  if (musicGain) musicGain.disconnect();
  musicGain = null;
}

export function say(text) {
  if (!on.voice || !globalThis.speechSynthesis) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    u.lang = "en-US";
    speechSynthesis.speak(u);
  } catch {}
}

export function shutdown() {
  stopMusic();
  globalThis.speechSynthesis?.cancel();
  if (ctx) ctx.close().catch(() => {});
  ctx = null;
}
