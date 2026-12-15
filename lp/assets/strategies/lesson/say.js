// Reads a student's sentence (English or Spanish) as an action the model can perform. Deterministic word rules, no AI:
// the same sentence always does the same thing, and when the rules cannot act on a sentence they say so and name what is
// missing. It reads mathematical actions only. It does not judge grammar, spelling, accent or language level.

const NUMBERS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  uno: 1, una: 1, un: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12,
};
const N = "(\\d+(?:[.,]\\d+)?)";

/** Lower case, no accents, number words as digits. Same length is not kept: use only for matching. */
export function normalize(text) {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’`]/g, "'")
    .replace(/×|✕/g, " times ")
    .replace(/(\d)\s*\*\s*(?=\d)/g, "$1 times ")
    .replace(/\b(?:los|las) (?:dos|2)\b|\bambos\b|\bambas\b/g, "both")
    .replace(/\bcada un[oa]\b/g, "each")
    .replace(/\b[a-z]+\b/g, (w) => (w in NUMBERS ? String(NUMBERS[w]) : w))
    .replace(/\s+/g, " ")
    .trim();
}
const num = (s) => Number(String(s).replace(",", "."));

// A clause that tells you not to do something is advice, not the action: "don't add 2, multiply both by 2".
const NOT = /\b(do not|don't|dont|not|never|instead of|cannot|can't|no se|no|nunca|en vez de|en lugar de)\b/;

const MULTIPLY = [
  [new RegExp(`\\b(?:multipl\\w*|times)\\b[^.;\\d]*?${N}`), (m) => num(m[1])],
  [new RegExp(`${N} (?:times|veces)\\b`), (m) => num(m[1])],
  [/\b(?:doubl\w*|twice|el doble|duplic\w*|doble)\b/, () => 2],
  [/\b(?:tripl\w*|el triple)\b/, () => 3],
  [/\b(?:quadrupl\w*|cuadrupl\w*)\b/, () => 4],
  [new RegExp(`${N} (?:equal )?(?:groups|batches|copies|sets|recipes|grupos|tandas|recetas|copias)\\b`), (m) => num(m[1])],
];
const DIVIDE = [
  [new RegExp(`\\b(?:divid\\w*)\\b[^.;\\d]*?${N}`), (m) => num(m[1])],
  [/\b(?:half|halve|cut in half|la mitad|mitad)\b/, () => 2],
];
const ADD = [
  [new RegExp(`\\b(?:add\\w*|plus|agreg\\w*|anad\\w*|sum\\w*|increase\\w*|aument\\w*)\\b[^.;\\d]*?${N}`), (m) => num(m[1])],
  [new RegExp(`${N} (?:more|mas|extra)\\b`), (m) => num(m[1])],
  [new RegExp(`\\+ ?${N}`), (m) => num(m[1])],
];
const SUBTRACT = [
  [new RegExp(`\\b(?:subtract\\w*|minus|take away|remov\\w*|rest\\w*|quit\\w*)\\b[^.;\\d]*?${N}`), (m) => num(m[1])],
  [new RegExp(`${N} (?:less|fewer|menos)\\b`), (m) => num(m[1])],
];
const OPS = [["multiply", MULTIPLY], ["divide", DIVIDE], ["subtract", SUBTRACT], ["add", ADD]];

const DIFFERENT =
  /\b(not (?:the )?same|isn't (?:the )?same|no longer (?:the )?same|chang\w*|different\w*|stronger|weaker|not equivalent|not equal|no (?:es|sabe|son|queda)\w* (?:lo mismo|igual\w*)|cambi\w*|diferent\w*|distint\w*|mas fuerte|mas suave)\b/;
const SAME = /\b(same|equal|equivalent\w*|stays?|mism\w*|igual\w*|equivale\w*)\b/;

/** The word forms that can name a quantity: "concentrate", "cups of concentrate", and its Spanish name. */
const namesOf = (part) =>
  [part?.name?.en ?? part?.name, part?.name?.es]
    .filter(Boolean)
    .map(normalize)
    .flatMap((n) => [n, n.replace(/s$/, "")]);

/** Two amounts named with the two quantities, whichever comes first: "for every 2 cups of concentrate, 3 cups of water". */
function namedPair(s, world) {
  const find = (part) => {
    for (const name of namesOf(part)) {
      const at = s.indexOf(name);
      if (at < 0 || !name) continue;
      const before = [...s.slice(0, at).matchAll(/\d+(?:[.,]\d+)?/g)].pop();
      if (before && at - before.index < 30) return num(before[0]);
    }
    return null;
  };
  const a = find(world.a);
  const b = find(world.b);
  return a != null && b != null ? [a, b] : null;
}

/**
 * @returns {{ok: true, claim: {op, n:[number,number]}, says: "same"|"different"|null, refused: string[]}
 *   | {ok: false, missing: "empty"|"number"|"action"|"both", says, refused}}
 * `refused`: actions the sentence says NOT to do, so "don't add 2" is never acted out as adding.
 */
export function readClaim(text, world) {
  const s = normalize(text);
  if (!s) return { ok: false, missing: "empty", says: null, refused: [] };
  const says = DIFFERENT.test(s) ? "different" : SAME.test(s) ? "same" : null;
  const refused = [];
  const found = [];
  for (const clause of s.split(/[.;,!?]|\b(?:but|so|because|pero|porque|entonces|instead)\b/)) {
    for (const [op, rules] of OPS) {
      const hit = rules.map(([re, get]) => [re.exec(clause), get]).find(([m]) => m);
      if (!hit) continue;
      const [m, get] = hit;
      // "It is not the same when you add 1" denies the sameness, not the adding.
      const lead = clause.slice(0, m.index + 1).replace(DIFFERENT, " ");
      if (NOT.test(lead) || NOT.test(m[0])) refused.push(op);
      else found.push({ op, n: get(m), clause });
      break;
    }
  }
  if (found.length) {
    const { op, n, clause } = found[0];
    if (!(n > 0)) return { ok: false, missing: "number", says, refused };
    // Two different amounts in one action: "add 2 concentrate and 3 water" does what it says to each part.
    const each = op === "add" || op === "subtract" ? namedPair(clause, world) : null;
    return { ok: true, claim: { op, n: each || [n, n] }, says, refused };
  }
  const pair = namedPair(s, world);
  if (pair) return { ok: true, claim: { op: "pair", n: pair }, says, refused };
  return { ok: false, missing: /\d/.test(s) ? "action" : "number", says, refused };
}

/** What a student's words show about their reasoning. "add" only when they expect adding to keep the ratio. */
export function signalOf(read, result) {
  if (!read.ok || !result) return "unclear";
  if (read.claim.op === "pair") return result.same ? "multiply" : "other";
  if (result.same) return read.says === "different" ? "unclear" : "multiply";
  if (read.says === "different") return "noticed"; // "If I add 2, the taste changes": true, and worth building on
  return read.claim.op === "add" || read.claim.op === "subtract" ? "add" : "other";
}
