// Read-aloud with the device's own voices. Math symbols are spoken as words, so "−3/4" is not read as a date.
import { getLang, text } from "./i18n/i18n.mjs";

const synth = globalThis.speechSynthesis;
export const canSpeak = () => !!synth && typeof SpeechSynthesisUtterance !== "undefined";

export function spoken(line, lang = getLang()) {
  const es = lang === "es";
  return line
    .replace(/\|([^|]{1,12})\|/g, es ? "el valor absoluto de $1" : "the absolute value of $1")
    .replace(/\(([^(),]+), ([^(),]+)\)/g, es ? "el punto $1, $2" : "the point $1, $2")
    .replace(/(\d+) (\d+)\/(\d+)/g, es ? "$1 y $2 sobre $3" : "$1 and $2 over $3")
    .replace(/(\d+)\/(\d+)/g, es ? "$1 sobre $2" : "$1 over $2")
    .replace(/ − /g, es ? " menos " : " minus ")
    .replace(/−/g, es ? "menos " : "negative ")
    .replace(/</g, es ? " es menor que " : " is less than ")
    .replace(/>/g, es ? " es mayor que " : " is greater than ")
    .replace(/→/g, es ? " pasa a " : " goes to ")
    .replace(/×/g, es ? " por " : " times ");
}
export function speak(...messages) {
  if (!canSpeak()) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(spoken(messages.map((x) => text(x)).join(". ")));
  u.lang = getLang() === "es" ? "es-US" : "en-US";
  u.rate = 0.92;
  synth.speak(u);
}
export const hush = () => synth?.cancel();
