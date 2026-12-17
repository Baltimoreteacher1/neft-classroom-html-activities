// Words a class wall never shows. A short list on purpose: it stops the common ones, and the teacher can hide anything
// else. Stored as ROT13 so nobody reads them by accident while working on the code.
const ROT = (s) =>
  s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 84) % 26) + 97));
const WORDS = new Set(
  ROT(
    "shpx shpxre shpxvat shpxrq fuvg fuvggl ohyyfuvg ovgpu ovgpurf nff nffubyr nffrf qvpx qvpxf pbpx chffl phag juber fyhg onfgneq cvff cravf intvan obbof gvgf frk cbea ergneq snt snttbg avttre avttn avttnf xvxr fcvp puvax encr uvgyre anmv pnoeba pnoeban cvawr cvawn chgn chgb zvreqn zreqn pbab cbyyn iretn chgnznqer uvwbchgn znevpba wbgb pbwbar pbwbarf cvapur phyreb cnawrb",
  ).split(" "),
);
const LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s", "!": "i" };

const plain = (word) =>
  word
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[013457@$!]/g, (c) => LEET[c])
    .replace(/[^a-z]/g, "");

/** True when one word is on the list. Letters swapped for digits and stretched letters count. */
export function blockedWord(word) {
  const w = plain(String(word));
  return WORDS.has(w) || WORDS.has(w.replace(/(.)\1+/g, "$1"));
}

/** True when any word of a short text is on the list, or the whole text is once spaces and marks are taken out. */
export const blockedText = (text) =>
  String(text)
    .split(/[\s\-_.,;:]+/)
    .some(blockedWord) || blockedWord(String(text));
