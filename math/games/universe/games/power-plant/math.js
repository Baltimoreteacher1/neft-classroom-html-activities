// Power Plant — the arithmetic of light. Whole numbers only, no DOM.
//
// A rail is a list of cells: a number 5, a power "4^2", a raised number "^2" (it belongs
// to whatever stands before it), an operation "+", "−", "×" or "÷", or null for a gap.
// A ring [a, b] is a pair of cell indexes: everything from a to b goes first.

export const OPS = ["+", "−", "×", "÷"];
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const sup = (n) => String(n).replace(/\d/g, (d) => SUP[+d]);

export const kindOf = (c) => (typeof c === "number" ? "n" : c === null ? "" : OPS.includes(c) ? "o" : c[0] === "^" ? "e" : "p");
/** What a cell reads as: 5, ×, 4². */
export function face(c) {
  const k = kindOf(c);
  if (k === "") return "";
  if (k === "e") return sup(c.slice(1));
  if (k !== "p") return String(c);
  const [b, e] = c.split("^");
  return b + sup(e);
}
export const power = (b, e) => {
  let v = 1;
  for (let i = 0; i < e; i++) v *= b;
  return v;
};
export const product = (list) => list.reduce((a, b) => a * b, 1);

/** Can the rail run at all? Numbers and operations take turns and nothing is missing. */
export function wellFormed(cells) {
  let want = "n";
  for (const c of cells) {
    const k = kindOf(c);
    if (k === "e" ? want !== "o" : k === "o" ? want !== "o" : k === "n" || k === "p" ? want !== "n" : true) return false;
    if (k === "o") want = "n";
    else want = "o";
  }
  return want === "o";
}

/** Cells where a ring may open, and where it may close. */
export const opens = (cells) => cells.flatMap((c, i) => (["n", "p"].includes(kindOf(c)) ? [i] : []));
export const closes = (cells) => cells.flatMap((c, i) => (["n", "p", "e"].includes(kindOf(c)) ? [i] : []));
export function ringFits(cells, ring) {
  if (!ring) return true;
  const [a, b] = ring;
  return opens(cells).includes(a) && closes(cells).includes(b) && cells.slice(a, b + 1).some((c) => kindOf(c) === "o");
}

const num = (v, chain) => ({ k: "n", v, chain });

function parse(cells, ring) {
  const out = [];
  cells.forEach((c, i) => {
    if (ring && i === ring[0]) out.push({ k: "(" });
    const k = kindOf(c);
    if (k === "p") {
      const [b, e] = c.split("^").map(Number);
      out.push(num(b, null), { k: "e", v: e });
    } else if (k === "e") out.push({ k, v: Number(c.slice(1)) });
    else if (k === "n") out.push(num(c, null));
    else out.push({ k, v: c });
    if (ring && i === ring[1]) out.push({ k: ")" });
  });
  return out;
}
/** Tokens as text, for the rail and for the line that shows the steps. */
export function read(toks) {
  let s = "";
  for (const t of toks) s += t.k === "o" ? ` ${t.v} ` : t.k === "e" ? sup(t.v) : t.k === "n" ? t.v : t.k;
  return s;
}
export const show = (cells, ring = null) => read(parse(cells, ring));

const lamp = (n) => ({ op: "lamp", n, c: n });
/** The light after one operation, as the parts it passes through. `c`: beams after each part. */
function pass(a, o, b) {
  const own = (t) => t.chain || [lamp(t.v)];
  const add = (chain, op, n, c) => [...chain, { op, n, c }];
  if (o === "×") return b.chain && !a.chain ? add(own(b), "copy", a.v, a.v * b.v) : add(own(a), "copy", b.v, a.v * b.v);
  if (o === "+") return b.chain && !a.chain ? add(own(b), "join", a.v, a.v + b.v) : add(own(a), "join", b.v, a.v + b.v);
  if (o === "−") return add(own(a), "shade", b.v, a.v - b.v);
  return add(own(a), "share", b.v, a.v / b.v);
}

/**
 * Run a rail in the true order: the ring, powers, × and ÷ as they come, + and − as they come.
 * @returns {{ v: number | null, err: string, steps: { before: string, hot: string, pos: number, after: string, chain: any[], fresh: number }[], light: number }}
 *   light: how many beams leave the station, also when the rail cannot finish.
 */
export function run(cells, ring = null) {
  const toks = parse(cells, ring);
  const steps = [];
  let err = "";
  let light = 0;
  const reduce = (lo, hi) => {
    while (hi - lo > 1 && !err) {
      let i = -1;
      for (const test of [(t) => t.k === "e", (t) => t.v === "×" || t.v === "÷", (t) => t.v === "+" || t.v === "−"]) {
        for (let j = lo; j < hi && i < 0; j++) if (toks[j].k !== "n" && test(toks[j])) i = j;
        if (i >= 0) break;
      }
      const before = read(toks);
      const o = toks[i];
      const at = i - 1;
      const size = o.k === "e" ? 2 : 3;
      const hot = read(toks.slice(at, at + size));
      const pos = read(toks.slice(0, at)).length;
      let r;
      if (o.k === "e") {
        const b = toks[at].v;
        const chain = [lamp(1)];
        for (let n = 1; n <= o.v; n++) chain.push({ op: "split", n: b, c: power(b, n) });
        r = num(power(b, o.v), chain);
        r.fresh = chain.length;
      } else {
        const [a, b] = [toks[at], toks[i + 1]];
        const chain = pass(a, o.v, b);
        r = num(chain.at(-1).c, chain);
        r.fresh = a.chain || b.chain ? 1 : 2;
        if (r.v < 0) {
          err = "under";
          chain.at(-1).c = 0;
        } else if (!Number.isInteger(r.v)) {
          err = "uneven";
          chain.at(-1).c = Math.floor(r.v);
        }
      }
      light = r.chain.at(-1).c;
      toks.splice(at, size, r);
      hi -= size - 1;
      steps.push({ before, hot, pos, after: err ? "" : read(toks), chain: r.chain, fresh: r.fresh });
    }
    return hi;
  };
  if (ring) {
    const lo = toks.findIndex((t) => t.k === "(");
    reduce(lo + 1, toks.findIndex((t) => t.k === ")"));
    if (!err) {
      // The ring closes around its own light: from now on it is one number.
      toks.splice(lo + 2, 1);
      toks.splice(lo, 1);
      steps.at(-1).after = read(toks);
    }
  }
  if (!err) reduce(0, toks.length);
  return { v: err ? null : toks[0].v, err, steps, light };
}

/** Prisms standing in a row, whatever their kinds. */
export function runRow(row) {
  const chain = [lamp(1)];
  for (const n of row) chain.push({ op: "split", n, c: chain.at(-1).c * n });
  const v = product(row);
  return { v, err: "", light: v, steps: [{ before: "", hot: "", pos: 0, after: "", chain, fresh: chain.length }] };
}

/** The same rail read strictly from left to right (a power stays with its own number). */
export function leftToRight(cells) {
  let v = null;
  let o = "";
  for (const c of cells) {
    const k = kindOf(c);
    if (k === "o") o = c;
    else if (k === "e") v = power(v, Number(c.slice(1)));
    else {
      const n = k === "p" ? power(...c.split("^").map(Number)) : c;
      v = v === null ? n : o === "+" ? v + n : o === "−" ? v - n : o === "×" ? v * n : v / n;
    }
  }
  return v;
}
/** The rail's value if base × exponent is used in place of each power. */
export function powersAsTimes(cells, ring = null) {
  const out = [];
  let r = ring && [...ring];
  cells.forEach((c, i) => {
    const k = kindOf(c);
    const grow = k === "p" ? 2 : k === "e" ? 1 : 0;
    if (k === "p") {
      const [b, e] = c.split("^").map(Number);
      out.push(b * e);
    } else if (k === "e") {
      // A raised number right after a ring multiplies the whole ring.
      if (ring && ring[1] === i - 1) out.push("×", Number(c.slice(1)));
      else out.push(out.pop() * Number(c.slice(1)));
    } else out.push(c);
    if (grow === 1 && ring && r && !(ring[1] === i - 1)) r = [ring[0] >= i ? r[0] - 1 : r[0], ring[1] >= i ? r[1] - 1 : r[1]];
  });
  if (r && r[0] >= r[1]) r = null;
  return run(out, r).v;
}

export const parseWhole = (s, lo = 1, hi = 999) => {
  const t = String(s ?? "").trim();
  return /^\d{1,3}$/.test(t) && +t >= lo && +t <= hi ? +t : 0;
};
