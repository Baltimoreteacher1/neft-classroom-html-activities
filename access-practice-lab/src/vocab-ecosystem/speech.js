// Vocabulary ecosystem · pronunciation.
// Reuses the lab's own read-aloud so the learner's saved voice and speed apply,
// and every call has a visible text fallback when no voice exists.
import { speak, spanishVoiceStatus, stop as stopSpeech } from "../speech.js";

export function say(text, { rate = 0.95, lang = "en-US" } = {}) {
  try {
    return speak(String(text || ""), { rate, lang }) !== false;
  } catch {
    return false;
  }
}

export function saySlow(text) {
  return say(text, { rate: 0.68 });
}

export function saySpanish(text) {
  if (!text || spanishVoiceStatus() === "none") return false;
  return say(text, { rate: 0.9, lang: "es-ES" });
}

export { stopSpeech, spanishVoiceStatus };
