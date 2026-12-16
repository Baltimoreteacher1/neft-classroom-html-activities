// Which saved items belong to a student. The server refuses every other key; the browser clears exactly these when a
// student signs out, so one list decides both.

// Learner work only. Teacher tools, other people's keys, display settings and class keys never leave the browser.
const ALLOW = [
  /^accessPracticeLab:(?:v1:|listenNotes:v1:|evidenceNotebook:v1)/,
  /^lp:(?:done|pos|hl|wl|said|writing|retell|mission|notes):/,
  /^lp:(?:my-level|home-echo|spanishHelp)$/,
  /^ewl-fluency-(?:progress|tutor|settings|lang|sound)/,
  /^(?:tlp-(?:passport|studios)|mystery-files|signal-quest-v1|ewl-reality-lab-v1)/,
];
const REFUSE = /teacher|roster|site-key|passcode|studentName|award:flags/i;
export const isWorkKey = (key) =>
  typeof key === "string" &&
  key.length <= 160 &&
  !/[\p{C}]/u.test(key) &&
  ALLOW.some((re) => re.test(key)) &&
  !REFUSE.test(key);
