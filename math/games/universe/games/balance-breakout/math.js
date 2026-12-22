// Balance Breakout — the mathematics. Pure functions, no DOM, no game state.
// Lessons 8-1 (equations and their solutions), 8-2 (solve with addition and
// subtraction), 8-3 (solve with multiplication and division).
//
// A pan holds items:
//   { k: "x" }            one mystery crate (weight x)
//   { k: "half" }         a mystery crate in a half-frame (weight x / 2)
//   { k: "w", v }         a known block of weight v
//   { k: "b", v }         a lift balloon pulling up v (weight −v)
// A side's value is a linear expression a·x + c, kept as exact integers in
// halves: { a2, c } means (a2 / 2)·x + c.

/** The side as { a2, c }: twice the coefficient of x, and the constant. */
export function side(items) {
  let a2 = 0;
  let c = 0;
  for (const it of items) {
    if (it.k === "x") a2 += 2;
    else if (it.k === "half") a2 += 1;
    else if (it.k === "w") c += it.v;
    else if (it.k === "b") c -= it.v;
  }
  return { a2, c };
}

/** Weight of a side for a given x (what the beam actually feels). */
export function weight(items, x) {
  const s = side(items);
  return (s.a2 * x) / 2 + s.c;
}

/** True when the two sides weigh the same for this x (the beam is level). */
export function balanced(left, right, x) {
  return weight(left, x) * 2 === weight(right, x) * 2;
}

/**
 * Text for one side, block by block: "3x + 2", "x/2", "x − 2", "3 + 10". The
 * blocks are never added up here: the total is the student's to find.
 */
export function sideText(items) {
  const { a2 } = side(items);
  let out = "";
  if (a2 % 2) out = a2 === 1 ? "x/2" : `${a2}x/2`;
  else if (a2) out = a2 === 2 ? "x" : `${a2 / 2}x`;
  for (const it of items) {
    if (it.k === "w") out += out ? ` + ${it.v}` : String(it.v);
    if (it.k === "b") out += out ? ` − ${it.v}` : `−${it.v}`;
  }
  return out || "0";
}

export function equationText(left, right) {
  return `${sideText(left)} = ${sideText(right)}`;
}

/** x is isolated: one side is exactly one crate, the other has no crate. */
export function isolated(left, right) {
  const l = side(left);
  const r = side(right);
  return (
    (l.a2 === 2 && l.c === 0 && left.length === 1 && r.a2 === 0) ||
    (r.a2 === 2 && r.c === 0 && right.length === 1 && l.a2 === 0)
  );
}

/** Solve a·x + c = d·x + e exactly (as a number), or null when it has no single solution. */
export function solve(left, right) {
  const l = side(left);
  const r = side(right);
  const da = l.a2 - r.a2;
  if (!da) return null;
  return ((r.c - l.c) * 2) / da;
}

/** Items for (a2 / 2)·x + c: whole crates, a half-crate if one is left, one block or balloon. */
export function build(a2, c) {
  const out = Array.from({ length: Math.floor(a2 / 2) }, () => ({ k: "x" }));
  if (a2 % 2) out.push({ k: "half" });
  if (c > 0) out.push({ k: "w", v: c });
  if (c < 0) out.push({ k: "b", v: -c });
  return out;
}

/**
 * Why a side cannot be sorted into k equal groups with the vault's pieces, or
 * null when it can. Crates may be cut in half (when `halves`), never smaller;
 * blocks are whole.
 */
export function groupProblem(items, k, halves) {
  const { a2, c } = side(items);
  if (a2 % k || (!halves && (a2 / k) % 2 && a2 % 2 === 0)) return "crates";
  return c % k ? "blocks" : null;
}

/** One of k equal groups of a side (assumes no groupProblem). */
export function oneGroup(items, k) {
  const { a2, c } = side(items);
  return build(a2 / k, c / k);
}

/** k copies of a side, with its blocks fused into one. */
export function copies(items, k) {
  const { a2, c } = side(items);
  return build(a2 * k, c * k);
}

/** The next useful move toward x alone, as a hint key with its numbers (never a result). */
export function nextMove(left, right) {
  const items = side(left).a2 ? left : right;
  const { a2 } = side(items);
  const find = (k) => items.find((it) => it.k === k);
  if (a2 % 2) return { key: "stepHalf" };
  if (find("b")) return { key: "stepBalloon", vars: { v: find("b").v } };
  if (find("w")) return { key: "stepBlock", vars: { v: find("w").v } };
  if (a2 > 2) return { key: "stepGroups", vars: { n: a2 / 2 } };
  return { key: "stepDoor" };
}

/** A known block and a balloon of the same size cancel (a zero pair). */
export function cancelPairs(items) {
  const out = items.slice();
  for (let i = 0; i < out.length; i++) {
    if (out[i]?.k !== "b") continue;
    const j = out.findIndex((it) => it.k === "w" && it.v === out[i].v);
    if (j >= 0) {
      const a = Math.max(i, j);
      const b = Math.min(i, j);
      out.splice(a, 1);
      out.splice(b, 1);
      i = -1;
    }
  }
  return out;
}
