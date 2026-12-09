// Test audio for WIDA Practice Tests: speaker lines ("Teacher: …") read with a distinct voice per speaker,
// one line at a time, cancellable. Uses the lab's speech engine (device voices or the recorded voice).
import { speak, stop as stopSpeech } from "../speech.js";

let generation = 0;

const VOICE = [
  [/^(narrator|announcer|test)/i, { persona: "narrator", pitch: 1 }],
  [
    /^(woman|ms\.?|mrs\.?|miss|mom|grandma|librarian|principal|nurse|coach)/i,
    { persona: "teacher", pitch: 1.12 },
  ],
  [
    /^(man|mr\.?|dad|grandpa|guide|ranger|professor|dr\.?|advisor|officer|farmer)/i,
    { persona: "teacher", pitch: 0.82 },
  ],
  [/^(teacher|instructor|presenter)/i, { persona: "teacher", pitch: 0.97 }],
  [/^(girl|she\b)/i, { persona: "student", pitch: 1.28 }],
  [/^(boy|he\b)/i, { persona: "student", pitch: 1.06 }],
  [/^(student|model student|classmate|partner)/i, { persona: "student", pitch: 1.16 }],
];

/** Split "Speaker: words" into its parts; a line without a speaker is the narrator's. */
export function parseLine(line) {
  const m = String(line || "").match(/^\s*([A-Z][\w .'-]{0,30}):\s+(.*)$/);
  return m
    ? { speaker: m[1].trim(), text: m[2].trim() }
    : { speaker: "Narrator", text: String(line || "").trim() };
}

export function voiceFor(speaker) {
  for (const [re, v] of VOICE) if (re.test(speaker)) return v;
  // A named speaker (Ana, Mr. Lee is caught above) is a student; alternate pitch by name so two names differ.
  const sum = [...speaker].reduce((a, c) => a + c.charCodeAt(0), 0);
  return { persona: "student", pitch: sum % 2 ? 1.22 : 1.04 };
}

/**
 * Play lines in order. Resolves true when every line finished, false when stopped or replaced.
 * `onLine(index)` fires as each line starts (for a caption highlight or progress bar).
 */
export async function playLines(lines, { rate = 0.9, volume = 1, onLine } = {}) {
  const mine = ++generation;
  const list = (Array.isArray(lines) ? lines : [lines]).map(parseLine).filter((l) => l.text);
  for (let i = 0; i < list.length; i += 1) {
    if (mine !== generation) return false;
    onLine?.(i, list.length);
    const v = voiceFor(list[i].speaker);
    const done = await speak(list[i].text, { rate, volume, persona: v.persona, pitch: v.pitch });
    if (!done || mine !== generation) return false;
    await new Promise((r) => setTimeout(r, 260));
  }
  return mine === generation;
}

export function stopAudio() {
  generation += 1;
  stopSpeech();
}
