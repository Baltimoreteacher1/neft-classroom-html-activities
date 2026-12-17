// Tidepool Twins: exhaustive rule test. For every band, round, pair and many seeds it rebuilds the item and checks the
// judge against an independent reading of the creatures (written here, not imported from the rules):
//   - every item has at least one TRUE sentence that tells the creatures apart, and at least one false one;
//   - every sentence judged "wave" (false) really is false;
//   - every sentence judged "same" really is true but fails to tell them apart (equal on that feature, or a tie);
//   - every sentence judged "home" really is true and tells them apart;
//   - look-alike forms ("less legs", "more big") and verb mismatches are "form", never true or false.
import * as L from "../access-practice-lab/src/games/tidepool-twins-logic.js";

const FEAT = {
  bigger: ["size", 1],
  smaller: ["size", -1],
  faster: ["speed", 1],
  slower: ["speed", -1],
  "more-legs": ["legs", 1],
  "fewer-legs": ["legs", -1],
  "more-arms": ["arms", 1],
  "fewer-arms": ["arms", -1],
  "more-colorful": ["colorful", 1],
  "less-colorful": ["colorful", -1],
  biggest: ["size", 1],
  smallest: ["size", -1],
  fastest: ["speed", 1],
  slowest: ["speed", -1],
  "most-legs": ["legs", 1],
  "fewest-legs": ["legs", -1],
  "most-arms": ["arms", 1],
  "fewest-arms": ["arms", -1],
  "most-colorful": ["colorful", 1],
  "least-colorful": ["colorful", -1],
  big: ["size", 1],
  small: ["size", -1],
  fast: ["speed", 1],
  slow: ["speed", -1],
};
const REAL = {
  crab: [10, 0, true],
  snail: [0, 0, true],
  starfish: [0, 5, false],
  fish: [0, 0, false],
  shrimp: [10, 0, true],
  octopus: [0, 8, false],
};
const fail = (msg, extra) => {
  throw new Error(`${msg} ${JSON.stringify(extra)}`);
};
const pairCmp = (A, B, word) => {
  const [f, dir] = FEAT[word];
  if (A[f] === B[f]) return "same";
  return Math.sign(A[f] - B[f]) === dir ? "home" : "wave";
};
function expected(item, cand) {
  const get = (k) => item.creatures.find((c) => c.kind === k);
  const s = cand.slots;
  if (cand.frame === "cmp") return pairCmp(get(s[0]), get(s[2]), s[1]);
  if (cand.frame === "both") {
    const A = get(s[1]),
      B = get(s[3]);
    const shared = s[0] === "shell" ? A.shell && B.shell : A.color === s[0] && B.color === s[0];
    return shared ? pairCmp(A, B, s[2]) : "wave";
  }
  if (cand.frame === "contrast") return pairCmp(get(s[0]), get(s[3]), s[1]);
  if (cand.frame === "shell") return get(s[0]).shell && !get(s[2]).shell ? "home" : "wave";
  if (cand.frame === "sup") {
    const [f, dir] = FEAT[s[1]];
    const vals = item.creatures.map((c) => c[f]);
    const ext = dir > 0 ? Math.max(...vals) : Math.min(...vals);
    if (get(s[0])[f] !== ext) return "wave";
    return vals.filter((v) => v === ext).length > 1 ? "same" : "home";
  }
  return "?";
}

let n = 0,
  sentences = 0;
for (const band of ["K", "1", "2-3", "3-5", "6-8"])
  for (let round = 0; round < L.ROUNDS; round++)
    for (let idx = 0; idx < L.PAIRS_PER_ROUND; idx++)
      for (let seed = 1; seed < 60; seed++) {
        const item = L.makeItem(band, round, idx, seed);
        n++;
        const kinds = item.creatures.map((c) => c.kind);
        if (new Set(kinds).size !== kinds.length) fail("twins must be different kinds", item);
        for (const c of item.creatures) {
          const [legs, arms, shell] = REAL[c.kind];
          if (c.legs !== legs || c.arms !== arms || c.shell !== shell) fail("wrong body facts", c);
        }
        if (band === "K" && item.creatures[0].size === item.creatures[1].size)
          fail("K twins must differ in size", item);
        if (item.n === 2 && band !== "K" && idx === 1 && L.differences(item, band).length !== 1)
          fail("second pair should differ on exactly one feature", item);
        const all = L.candidates(item, band);
        if (!all.some((c) => c.type === "home")) fail("no true telling-apart sentence", item);
        if (!all.some((c) => c.type === "wave")) fail("no false sentence to avoid", item);
        for (const cand of all) {
          sentences++;
          const want = expected(item, cand);
          if (cand.type !== want)
            fail(`judged ${cand.type}, really ${want}: ${L.sentenceText(cand.tokens)}`, item);
          if (cand.type === "same" && cand.frame !== "sup") {
            // a "same" pair sentence is about a feature the two creatures share: it cannot tell them apart
            const at = { cmp: [0, 1, 2], both: [1, 2, 3], contrast: [0, 1, 3] }[cand.frame];
            const [f] = FEAT[cand.slots[at[1]]];
            const A = item.creatures.find((c) => c.kind === cand.slots[at[0]]);
            const B = item.creatures.find((c) => c.kind === cand.slots[at[2]]);
            if (A[f] !== B[f]) fail("a 'same' sentence tells them apart", cand);
          }
        }
        // judging the same words by hand gives the same answer as the frame
        const win = all.find((c) => c.type === "home");
        if (L.judgeSentence(item, win.tokens).type !== "home") fail("tokens do not re-judge", win);
        // look-alike forms are never true or false
        const [a, b] = kinds;
        for (const bad of ["less-legs", "less-arms", "more-big"]) {
          const r = L.judgeSentence({ ...item, forms: ["cmp"] }, [
            a,
            L.TILES[bad].verb,
            bad,
            "than",
            b,
          ]);
          if (r.type !== "form") fail("look-alike form judged as a sentence", { bad, r });
        }
        const r1 = L.judgeSentence({ ...item, forms: ["cmp"] }, [a, "is", "more-legs", "than", b]);
        if (r1.type !== "form" || r1.code !== "verb")
          fail("is + more legs should be a verb form", r1);
        const r2 = L.judgeSentence({ ...item, forms: ["cmp"] }, [a, "bigger", "is", "than", b]);
        if (r2.type !== "form") fail("scrambled order should be a form", r2);
        if (L.judgeSentence(item, []).type !== "empty") fail("empty", item);
        // hints name a family, never a tile
        const h = L.hintFor(item, band, [], 0);
        if (!h.feat || L.TILES[h.feat]) fail("hint must be a feature family", h);
      }
console.log("ok", n, "items,", sentences, "sentences");
