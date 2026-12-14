// Test audio for WIDA Practice Tests. Each line is spoken in its speaker's cast voice (voices.js): a
// recorded clip (Amazon Polly, one steady voice per role, child voices for students) when it exists, else
// the device voice with a natural pitch. Measured pace and real pauses between speakers, like a recorded
// test. Cancellable: a new play or stopAudio() ends the current one.
import { playClipAsync, stopRecorded } from "../../../assets/tts/clip-player.js";
import { speak, stop as stopSpeech } from "../speech.js";
import { castLines } from "./voices.js";

export { parseLine } from "./voices.js";

let generation = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Play lines in order. Resolves true when every line finished, false when stopped or replaced.
 * `context` = every line that shares the cast (a folder's script plus its item audio); `fixed` pins voices.
 * `onLine(index, total)` fires as each line starts.
 */
export async function playLines(lines, { rate = 0.9, volume = 1, onLine, context, fixed } = {}) {
  const mine = ++generation;
  const list = castLines(lines, { context: context || lines, fixed });
  let last = "";
  for (let i = 0; i < list.length; i += 1) {
    if (mine !== generation) return false;
    const line = list[i];
    if (i > 0) await wait(line.speaker === last ? 450 : 800);
    if (mine !== generation) return false;
    last = line.speaker;
    onLine?.(i, list.length);
    const outcome = await playClipAsync(line.text, {
      lang: "en-US",
      voice: line.voice,
      recorded: true,
      rate: Math.max(0.8, rate + 0.05),
      volume,
    });
    if (mine !== generation || outcome === "stopped") return false;
    if (outcome === "missing") {
      const done = await speak(line.text, {
        rate,
        volume,
        persona: line.device.persona,
        pitch: line.device.pitch,
      });
      if (!done || mine !== generation) return false;
    }
  }
  return mine === generation;
}

export function stopAudio() {
  generation += 1;
  stopRecorded();
  stopSpeech();
}
