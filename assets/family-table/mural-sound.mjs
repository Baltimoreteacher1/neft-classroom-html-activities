// The Singing Mural: one note per syllable, made on the device. No files and no microphone.
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
/** Four short phrases that climb and come home, so any words make a tune. */
const TUNES = [
  [0, 2, 3, 2, 4, 3, 2, 0],
  [2, 3, 4, 5, 4, 3, 4, 2],
  [3, 4, 5, 4, 3, 2, 3, 4],
  [4, 3, 2, 3, 1, 2, 1, 0],
];
export const noteFor = (line, i) => SCALE[TUNES[line % TUNES.length][i % 8]];

let audio = null;
const context = () => {
  const Kind = window.AudioContext || window.webkitAudioContext;
  if (!Kind) return null;
  audio ??= new Kind();
  if (audio.state === "suspended") audio.resume();
  return audio;
};
/** Call from a tap, so the phone allows sound. */
export const wake = () => void context();

function tone(freq, seconds, type, peak) {
  const a = context();
  if (!a) return;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, a.currentTime);
  gain.gain.exponentialRampToValueAtTime(peak, a.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + seconds);
  osc.connect(gain).connect(a.destination);
  osc.start();
  osc.stop(a.currentTime + seconds + 0.02);
}
export const sing = (freq) => tone(freq, 0.42, "triangle", 0.22);
export const drum = () => tone(96, 0.18, "sine", 0.5);
