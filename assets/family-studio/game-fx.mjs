/**
 * Tonight's Game: sound, buzz and confetti. Extras only: every one of them repeats something already in words, the game
 * plays the same with all of them off, and nothing here scores or stores anything about the players. Sounds are made on
 * the spot (no files); the mute choice is remembered on this device.
 */
const KEY = "fs_game_sound_v1";
/* note = [start seconds, frequency, length, wave, loudness, frequency to glide to] */
const SOUNDS = {
  right: [[0, 523, 0.12], [0.09, 659, 0.12], [0.18, 784, 0.22]],
  oops: [[0, 330, 0.16, "triangle"], [0.14, 262, 0.26, "triangle"]],
  pop: [[0, 420, 0.09, "square", 0.05, 90]],
  nope: [[0, 196, 0.14, "triangle"]],
  open: [[0, 392, 0.1], [0.1, 523, 0.1], [0.2, 659, 0.1], [0.3, 1047, 0.45]],
  win: [[0, 523, 0.14], [0.13, 659, 0.14], [0.26, 784, 0.14], [0.39, 1047, 0.5], [0.39, 784, 0.5]],
  flip: [[0, 600, 0.08, "sine", 0.1, 900]],
};
const BUZZ = { right: 30, pop: 15, open: [20, 40, 20], win: [30, 50, 30, 50, 60] };

let audio = null;
let muted = null;
export function soundOn() {
  if (muted === null) {
    try {
      muted = localStorage.getItem(KEY) === "off";
    } catch {
      muted = false;
    }
  }
  return !muted;
}
export function setSound(on) {
  muted = !on;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* private mode: the choice lasts while the page is open */
  }
}

export function sfx(name) {
  if (!soundOn()) return;
  // Browsers only allow sound and buzz after a tap; a game opened by a link stays quiet until then.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try {
    if (BUZZ[name]) navigator.vibrate?.(BUZZ[name]);
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context || !SOUNDS[name]) return;
    audio ??= new Context();
    audio.resume?.().catch(() => {});
    for (const [at, freq, length, wave = "sine", loud = 0.12, to] of SOUNDS[name]) {
      const start = audio.currentTime + at;
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.type = wave;
      tone.frequency.setValueAtTime(freq, start);
      if (to) tone.frequency.exponentialRampToValueAtTime(to, start + length);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(loud, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + length + 0.02);
    }
  } catch {
    /* no audio on this device: the words are all there */
  }
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const COLORS = ["var(--fm-highlight)", "var(--fm-accent)", "var(--unit-3-accent)", "var(--unit-7-tint)", "var(--fm-raised)"];

/** A burst of small pieces inside `host`, which then cleans itself up. `from` is where they fly from. */
function burst(host, { count, spread, fall, cls }) {
  if (calm()) return;
  const box = document.createElement("span");
  box.className = `fg-burst ${cls}`;
  box.setAttribute("aria-hidden", "true");
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("i");
    const angle = (i / count) * Math.PI * 2 + Math.random();
    const far = spread * (0.35 + Math.random() * 0.65);
    bit.style.cssText = `--x:${Math.round(Math.cos(angle) * far)}px;--y:${Math.round(Math.sin(angle) * far * 0.7)}px;--fall:${fall}px;--turn:${Math.round(Math.random() * 720 - 360)}deg;--d:${Math.round(Math.random() * 120)}ms;background:${COLORS[i % COLORS.length]}`;
    box.append(bit);
  }
  host.append(box);
  setTimeout(() => box.remove(), 2400);
}
export const confetti = (screen) => burst(screen, { count: 70, spread: 260, fall: 260, cls: "fg-burst--big" });
export const popBits = (balloon) => burst(balloon, { count: 10, spread: 70, fall: 30, cls: "fg-burst--pop" });

/** The sound a new screen makes, read from what is on it. */
export function screenFx(page, cheer) {
  if (cheer) {
    sfx("win");
    confetti(page);
  } else if (page.querySelector(".fg-cubo--happy")) sfx("right");
  else if (page.querySelector(".fg-cubo--wow")) sfx("oops");
}
