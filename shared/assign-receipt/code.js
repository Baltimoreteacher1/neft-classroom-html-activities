// Completion receipt codes for the no-login assignment loop (docs/language-page/assignment-loop.md).
//
// A student finishes a shared set and gets a short code. It carries the set id, which activities were finished, a
// coarse result band per activity, and an optional teacher-assigned tag of up to three characters. The teacher pastes
// the codes into Class data. Nothing is stored on a server and no name is ever in a code.
//
// THIS IS A TYPO-CHECKED RECEIPT, NOT A TAMPER-PROOF SEAL. The check characters catch every single mistyped character
// and every swapped neighbouring pair. Anyone who reads this file can build a valid code by hand. Treat a code as
// "this student says they finished", the same as a slip of paper.
//
// Alphabet: Crockford base32 (0-9 and A-Z without I, L, O, U). Lowercase is accepted, O reads as 0, I and L read as 1.
//
// Bit layout, most significant bit first (version 1):
//   4 bits  version (1)
//   25 bits set id (hash of the activity ids, see set-link.js)
//   4 bits  activity count minus one (1..12 activities)
//   2 bits  tag length (0..3 characters)
//   5 bits  per tag character (Crockford value)
//   3 bits  per activity: 0 not finished, 1 finished, 2 getting started, 3 almost there, 4 strong
//   zero padding to a multiple of 5 bits
// Then two check characters: the data characters read as a base-32 number, modulo the prime 1021, written as two
// characters. A prime modulus makes every single-character error change the check, and a swap of two neighbours
// changes it too, because 32 and 31 are invertible modulo 1021.

export const CODE_VERSION = 1;
export const MAX_ACTIVITIES = 12;
export const MAX_TAG = 3;
export const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const MODULUS = 1021;
const SET_BITS = 25;

/** What a per-activity value means. 0 is "not finished". Bands are classroom practice bands, never WIDA levels. */
export const RESULT = Object.freeze({
  NOT_FINISHED: 0,
  FINISHED: 1,
  GETTING_STARTED: 2,
  ALMOST_THERE: 3,
  STRONG: 4,
});
export const RESULT_LABEL = Object.freeze({
  0: { en: "Not finished", es: "Sin terminar" },
  1: { en: "Finished", es: "Terminada" },
  2: { en: "Getting started", es: "Empezando" },
  3: { en: "Almost there", es: "Casi lo logra" },
  4: { en: "Strong practice", es: "Práctica sólida" },
});

/** Normalize what a person typed: case, look-alike letters, and any spaces or dashes. "" when nothing usable is left. */
export function normalizeCode(text) {
  return String(text ?? "")
    .toUpperCase()
    .replace(/[\s\-_.·,]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
}

/** Normalize a teacher tag. Returns "" when it is empty or not 1..3 Crockford characters. */
export function normalizeTag(text) {
  const tag = normalizeCode(text);
  return tag.length <= MAX_TAG && [...tag].every((c) => ALPHABET.includes(c)) ? tag : "";
}

const valueOf = (ch) => ALPHABET.indexOf(ch);

function check(chars) {
  let acc = 0;
  for (const ch of chars) acc = (acc * 32 + valueOf(ch)) % MODULUS;
  return ALPHABET[acc >> 5] + ALPHABET[acc & 31];
}

function pushBits(bits, value, width) {
  for (let i = width - 1; i >= 0; i--) bits.push((value >> i) & 1);
}
const readBits = (bits, at, width) => {
  let v = 0;
  for (let i = 0; i < width; i++) v = v * 2 + bits[at + i];
  return v;
};

/** "ABCD-EFGH-IJKL": groups of four, for reading aloud and copying by eye. */
export const groupCode = (chars) => chars.replace(/(.{4})(?=.)/g, "$1-");

/**
 * @param {{ setId: number, results: number[], tag?: string }} receipt
 * @returns {string} the grouped code, for example "1A2B-3C4D-5E6F"
 */
export function encodeReceipt({ setId, results, tag = "" }) {
  if (!Number.isInteger(setId) || setId < 0 || setId >= 2 ** SET_BITS)
    throw new RangeError("setId must fit in 25 bits");
  if (!Array.isArray(results) || results.length < 1 || results.length > MAX_ACTIVITIES)
    throw new RangeError(`1 to ${MAX_ACTIVITIES} activities`);
  if (results.some((r) => !Number.isInteger(r) || r < 0 || r > 4))
    throw new RangeError("results must be 0..4");
  const cleanTag = tag === "" ? "" : normalizeTag(tag);
  if (tag !== "" && !cleanTag) throw new RangeError("tag must be 1 to 3 letters or digits");
  const bits = [];
  pushBits(bits, CODE_VERSION, 4);
  pushBits(bits, setId, SET_BITS);
  pushBits(bits, results.length - 1, 4);
  pushBits(bits, cleanTag.length, 2);
  for (const ch of cleanTag) pushBits(bits, valueOf(ch), 5);
  for (const r of results) pushBits(bits, r, 3);
  while (bits.length % 5) bits.push(0);
  let chars = "";
  for (let i = 0; i < bits.length; i += 5) chars += ALPHABET[readBits(bits, i, 5)];
  return groupCode(chars + check(chars));
}

const fail = (reason, message) => ({ ok: false, reason, message });

/**
 * Read one code. Never throws.
 * @returns {{ ok: true, version: number, setId: number, tag: string, results: number[], code: string }
 *   | { ok: false, reason: string, message: string }}
 * reasons: empty, characters, short, checksum, version, malformed
 */
export function parseReceipt(text) {
  const chars = normalizeCode(text);
  if (!chars) return fail("empty", "There is no code on this line.");
  const bad = [...chars].find((c) => !ALPHABET.includes(c));
  if (bad)
    return fail(
      "characters",
      `"${bad}" is not used in these codes. Codes use the digits 0-9 and the letters A-Z, without I, L, O or U.`,
    );
  if (chars.length < 9)
    return fail("short", "This code is too short. Check that the whole code was copied.");
  const data = chars.slice(0, -2);
  if (check(data) !== chars.slice(-2))
    return fail(
      "checksum",
      "The check characters do not match, so a character was probably mistyped. Ask the student to read it again.",
    );
  const bits = [];
  for (const c of data) pushBits(bits, valueOf(c), 5);
  const version = readBits(bits, 0, 4);
  if (version !== CODE_VERSION)
    return fail(
      "version",
      `This code is version ${version}. This page reads version ${CODE_VERSION} codes only.`,
    );
  const setId = readBits(bits, 4, SET_BITS);
  const count = readBits(bits, 4 + SET_BITS, 4) + 1;
  const tagLen = readBits(bits, 4 + SET_BITS + 4, 2);
  if (count > MAX_ACTIVITIES || tagLen > MAX_TAG)
    return fail("malformed", "This code does not describe a valid set.");
  let at = 4 + SET_BITS + 4 + 2;
  const used = at + tagLen * 5 + count * 3;
  if (data.length !== Math.ceil(used / 5))
    return fail("malformed", "This code is the wrong length for the set it describes.");
  let tag = "";
  for (let i = 0; i < tagLen; i++, at += 5) tag += ALPHABET[readBits(bits, at, 5)];
  const results = [];
  for (let i = 0; i < count; i++, at += 3) results.push(readBits(bits, at, 3));
  if (results.some((r) => r > 4) || bits.slice(used).some(Boolean))
    return fail("malformed", "This code does not describe a valid set.");
  return { ok: true, version, setId, tag, results, code: groupCode(chars) };
}

/** Map a saved lab result's band text to a RESULT value. A result without a recognized band counts as finished. */
export function resultFromBand(band) {
  const text = String(band ?? "").toLowerCase();
  if (text.startsWith("strong")) return RESULT.STRONG;
  if (text.startsWith("almost")) return RESULT.ALMOST_THERE;
  if (
    text.startsWith("keep practicing") ||
    text.startsWith("getting started") ||
    text === "not yet"
  )
    return RESULT.GETTING_STARTED;
  return RESULT.FINISHED;
}
