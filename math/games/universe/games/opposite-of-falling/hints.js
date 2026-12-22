// The Opposite of Falling — help: a method first, then one step. No DOM, so a test can
// read every line. A hint never carries a number the student has to set.

const LINES = {
  catch: ["h1Far", "h2Count"],
  own: ["h1Turns", "h2Turns"],
  two: ["h1Far", "h2Each"],
  pull: ["h1Far", "h2CountTejo"],
  zero: ["h1Still", "h2Still"],
  hoop: ["h1Far", "h2Hoop"],
  trap: ["h1Both", "h2Trap"],
  pullTo: ["h1Between", "h2Bottom"],
  call: ["h1Between", "h2Bottom"],
  all: ["h1Fit", "h2Fit"],
  target: ["h1Rope", "h2Rope"],
  bells: ["h1Rope", "h2Bells"],
  glass: ["h1Rope", "h2Bells"],
  lamps: ["h1Lamps", "h2Lamps"],
  before: ["h1Two", "h2Before"],
  after: ["h1Two", "h2After"],
  outside: ["h1Two", "h2Net"],
  between: ["h1Left", "h2Between"],
  tight: ["h1Tight", "h2Tight"],
  cue: ["h1Left", "h2Cue"],
  plan: ["h1Turn", "h2Plan"],
  middle: ["h1Turn", "h2Middle"],
};

/** The two lines for an act: [string key, string key]. Decimals get the step for tenths. */
export function hintKeys(act) {
  const [a, b] = LINES[act.key];
  if (b === "h2Bottom" && act.flyers[0].start.as === "d") return [a, "h2Tenths"];
  return [a, b];
}
export const hintLines = (act, say) => hintKeys(act).map((k) => say(k));
