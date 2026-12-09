// Who is talking in a listening script, and which listening/reading strategy answers a wrong choice.
// Both are derived from the authored data, so nothing new has to be written per set.

// Student first names used in the listening scripts, by the voice that suits them. A name not listed still gets its
// own voice; only the pitch/voice hint is unknown ("x").
const KID_VOICE = {
  f: [
    "Aiyana",
    "Amara",
    "Fatima",
    "Hana",
    "Lina",
    "Lucia",
    "Priya",
    "Sofia",
    "Maya",
    "Ana",
    "Zara",
  ],
  m: ["Dev", "Kenji", "Kwame", "Leo", "Mateo", "Omar", "Rafael", "Sami", "Ali", "Diego", "Malik"],
};
const ADULT = /^(Mr|Mrs|Ms|Dr)\.?\s+(\S+)/;

/** The cast in order of first line: { n, name, role: "adult"|"kid", voice: "f"|"m"|"x", initial }. */
export function castOf(lines) {
  const out = [];
  for (const l of lines) {
    if (out.some((c) => c.name === l.speaker)) continue;
    const adult = ADULT.exec(l.speaker);
    const voice = adult
      ? adult[1] === "Mr"
        ? "m"
        : adult[1] === "Dr"
          ? "x"
          : "f"
      : KID_VOICE.f.includes(l.speaker)
        ? "f"
        : KID_VOICE.m.includes(l.speaker)
          ? "m"
          : "x";
    out.push({
      n: out.length,
      name: l.speaker,
      role: adult ? "adult" : "kid",
      voice,
      initial: (adult ? adult[2] : l.speaker).charAt(0).toUpperCase(),
    });
  }
  return out;
}

// A wrong choice's misconception -> the strategy that fixes it (text lives in tools/lp/data/i18n.json as strat.<code>).
// First match wins, so the specific patterns come before the general ones.
const STRATEGIES = [
  ["cause", /cause and effect/i],
  [
    "figurative",
    /figurative|meaning of the word|different meaning|nearby idea|one word and misses/i,
  ],
  ["purpose", /purpose|informing or narrating|persuading/i],
  [
    "story",
    /theme|lesson|character's (change|message)|the ending|setting|problem|solution|plot event/i,
  ],
  [
    "order",
    /order|sequence|skips a step|later event|last event instead|result with a step|final answer/i,
  ],
  ["narrow", /too narrow|main idea|main claim|one time period|surprising detail/i],
  ["overgen", /over-?generaliz|over-interprets|beyond the text|false rule/i],
  ["proof", /evidence|claim|counterargument|does not prove|already answered|unrelated/i],
  ["answer", /does not answer|different (question|situation|idea|quantity|kind)/i],
  ["science", /variable|fair|testing|tests one|measur|prediction|conclusion/i],
  [
    "math",
    /operation|adds when|difference|total|unit rate|middle value|most and fewest|whole|number|value|amount|groups|money|profit|greatest|cents|packs/i,
  ],
  [
    "reverse",
    /revers|contradict|opposite|goes against|warmest with coolest|instead of weakening|bigger/i,
  ],
  [
    "notsaid",
    /not in the text|not said|was not said|not named|not described|outside knowledge|opinion that is not|reason that was not|invents|guesses|did not connect|does not connect|not connected/i,
  ],
  [
    "wrongpart",
    /wrong|mixes up|different sentence|another character|one character's|one speaker's|time periods|matches|misremembers|one part|combines/i,
  ],
  [
    "precise",
    /confuses|misreads|misses|misunderstands|ignores|keeps|chooses a related|picks a (related|close)|focuses|links|narrows|connects/i,
  ],
];
export const STRATEGY_CODES = [...STRATEGIES.map(([c]) => c), "general"];

export function strategyFor(misconception) {
  const hit = STRATEGIES.find(([, re]) => re.test(misconception || ""));
  return hit ? hit[0] : "general";
}
