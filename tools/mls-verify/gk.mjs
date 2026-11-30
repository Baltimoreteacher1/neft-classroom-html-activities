// Independent solvers for the Kindergarten families (access-practice-lab/src/mls/families/gk.js). Each reads ONLY `spec` (never the
// generator or the kit) and returns the canonical answer string. Counting is exact rational arithmetic; words come from tables here.
import { Rat } from "../../scripts/lib/rational.mjs";

const R = (x) => Rat.from(x);
const int = (r) => {
  if (r === null || !r.isInt()) throw new Error(`not a whole number: ${r}`);
  return r.toString();
};
const cmp = (a, b) => {
  const d = R(a).sub(R(b));
  return d.n < 0n ? -1 : d.n > 0n ? 1 : 0;
};
/** Index of the single extreme value; throws on a tie (a tie would make two right answers). */
function extreme(values, want) {
  let best = 0;
  for (let i = 1; i < values.length; i++)
    if (cmp(values[i], values[best]) === (want === "max" ? 1 : -1)) best = i;
  if (values.filter((v) => cmp(v, values[best]) === 0).length !== 1)
    throw new Error(`tie for the ${want}`);
  return best;
}
const tally = (items, key) => {
  const t = new Map();
  for (const it of items) t.set(key(it), (t.get(key(it)) || 0) + 1);
  return t;
};

const SIDES = { triangle: 3, square: 4, rectangle: 4, hexagon: 6 };
const SOLIDS = new Set(["cube", "cone", "cylinder", "sphere"]);
const FLATS = new Set(["circle", "square", "triangle", "rectangle", "hexagon"]);
const POSITION = new Set(["above", "below", "next to", "beside", "in front of", "behind"]);
const RELATION = {
  length: ["longer", "shorter", "the same length"],
  height: ["taller", "shorter", "the same height"],
  weight: ["heavier", "lighter", "the same weight"],
};

export const SOLVERS = {
  kcompare(s) {
    if (s.mode === "groups") return s.names[extreme(s.counts, s.ask === "most" ? "max" : "min")];
    if (s.mode === "numerals")
      return String(s.nums[extreme(s.nums, s.ask === "greatest" ? "max" : "min")]);
    throw new Error(`kcompare: unknown mode ${s.mode}`);
  },

  kteens(s) {
    if (s.mode === "ones") {
      if (s.n < 11 || s.n > 19) throw new Error("not a teen number");
      return int(R(s.n).sub(R(10)));
    }
    if (s.mode === "total") return int(R(10).add(R(s.ones)));
    throw new Error(`kteens: unknown mode ${s.mode}`);
  },

  kaddsub(s) {
    if (s.kind === "join" || s.kind === "together") return int(R(s.a).add(R(s.b)));
    if (s.kind === "separate") return int(R(s.a).sub(R(s.b)));
    if (s.kind === "apart") {
      if (cmp(R(s.a).add(R(s.b)), s.whole) !== 0)
        throw new Error("the parts do not make the whole");
      return `${s.a} and ${s.b}`;
    }
    throw new Error(`kaddsub: unknown kind ${s.kind}`);
  },

  kshapes(s) {
    if (s.mode === "name") {
      if (!FLATS.has(s.shape)) throw new Error(`not a Kindergarten flat shape: ${s.shape}`);
      return s.shape;
    }
    if (s.mode === "solid") {
      if (!SOLIDS.has(s.name)) throw new Error(`not a Kindergarten solid: ${s.name}`);
      return s.name;
    }
    if (s.mode === "count") {
      if (!(s.shape in SIDES)) throw new Error(`no sides for ${s.shape}`);
      return String(SIDES[s.shape]); // a polygon has as many corners as sides
    }
    throw new Error(`kshapes: unknown mode ${s.mode}`);
  },

  kposition(s) {
    for (const it of s.items)
      if (!POSITION.has(it.where)) throw new Error(`unknown position ${it.where}`);
    if (s.mode === "where") {
      const hit = s.items.filter((i) => i.obj === s.obj);
      if (hit.length !== 1) throw new Error("the object must appear once");
      return hit[0].where;
    }
    if (s.mode === "what") {
      const same = (w) => (w === "beside" ? "next to" : w);
      const hit = s.items.filter((i) => same(i.where) === same(s.where));
      if (hit.length !== 1) throw new Error("exactly one object must be in that place");
      return hit[0].obj;
    }
    throw new Error(`kposition: unknown mode ${s.mode}`);
  },

  ksort(s) {
    const key =
      s.by === "size"
        ? (t) => `${t.split("-")[0]} ones`
        : (t) => `${t.replace(/^(big|small)-/, "")}s`;
    const t = tally(s.items, key);
    if (s.mode === "count")
      return String(t.get(key(s.by === "size" ? `${s.which}-x` : s.which)) || 0);
    if (s.mode === "most") {
      const cats = [...t.keys()];
      return cats[
        extreme(
          cats.map((c) => t.get(c)),
          "max",
        )
      ];
    }
    throw new Error(`ksort: unknown mode ${s.mode}`);
  },

  kmeasure(s) {
    const words = RELATION[s.attr];
    if (!words) throw new Error(`unknown attribute ${s.attr}`);
    const c = cmp(s.a.size, s.b.size);
    return c > 0 ? words[0] : c < 0 ? words[1] : words[2];
  },

  kpattern(s) {
    if (s.mode === "unit") {
      // the shortest block that repeats through the whole sequence
      for (let k = 1; k <= s.seq.length / 2; k++) {
        if (s.seq.length % k) continue;
        if (s.seq.every((x, i) => x === s.seq[i % k])) return s.seq.slice(0, k).join(", ");
      }
      throw new Error("no repeating unit");
    }
    if (s.mode === "next" || s.mode === "missing") return s.unit[s.blank % s.unit.length];
    throw new Error(`kpattern: unknown mode ${s.mode}`);
  },
};
