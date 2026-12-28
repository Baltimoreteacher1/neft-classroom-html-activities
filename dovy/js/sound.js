import { state } from "./store.js";

let ctx;

/** Soft tones, only when the reader has turned sound on. notes: [[hz, seconds]] */
export function play(notes) {
  if (!state().sound) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  ctx ||= new AudioCtx();
  let t = ctx.currentTime + 0.02;
  for (const [hz, len] of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + len + 0.02);
    t += len + 0.07;
  }
}

export const chime = () => play([[523, 0.16], [659, 0.16], [784, 0.3]]);

export function readAloud(text) {
  const synth = window.speechSynthesis;
  if (!synth) return;
  if (synth.speaking) return synth.cancel();
  const words = new SpeechSynthesisUtterance(text);
  words.rate = 0.9;
  synth.speak(words);
}

export const stopReading = () => window.speechSynthesis?.cancel();
