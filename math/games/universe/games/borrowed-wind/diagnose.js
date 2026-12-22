// Borrowed Wind — what a miss says. No DOM. Every line is true for the exact value that
// was let go, names the lengths that matter and stops before a number the student needs.
// Tags come from data/misconception-labels.json; where none fits, none is sent.

import { ONE } from "./math.js";
import { lifts, sails } from "./shapes.js";

export const TAG = {
  half: "geom-triangle-area-no-half",
  around: "measure-area-perimeter-swap",
  added: "op-added-instead-of-multiplied",
  times: "op-multiplied-instead-of-added",
};

/** Links a known wrong idea hauls for a crossing: [value, line, tag]. */
export function ideas(a) {
  switch (a.key) {
    case "slant":
    case "pole":
      return [[a.b * a.s, "cSlant"], [2 * (a.b + a.s), "cAround", TAG.around], [(a.b * a.h) / 2, "cHalfPara"], [a.b + a.h, "cAdd", TAG.added], [a.b + a.s, "cAddSlant", TAG.added]];
    case "torn":
      return [[a.b * a.h, "cNoHalf", TAG.half], [a.b + a.h, "cAdd", TAG.added]];
    case "triPole":
      return [[a.b * a.h, "cNoHalf", TAG.half], [(a.b * a.s) / 2, "cSlant"], [a.b * a.s, "cSlant"], [a.b + a.h, "cAdd", TAG.added], [a.b + a.s, "cAddSlant", TAG.added]];
    case "linked":
      return [[((a.p + a.q) * a.h) / 2, "cPair"], [a.p * a.h, "cOneEdge"], [a.q * a.h, "cOneEdge"], [a.p * a.q, "cTimes", TAG.times], [a.p + a.q + a.h, "cAddAll", TAG.added]];
    case "parted":
    case "trapPole": {
      const out = [[(a.p + a.q) * a.h, "cTwin"], [a.p * a.h, "cOneEdge"], [a.q * a.h, "cOneEdge"], [a.p * a.q, "cTimes", TAG.times], [a.p + a.q + a.h, "cAddAll", TAG.added]];
      if (a.s) out.push([(a.p + a.q) * a.s, "cSlantTrap"], [((a.p + a.q) * a.s) / 2, "cSlantTrap"]);
      return out;
    }
    case "house":
      return [[a.w * (a.r + a.t), "cRoof", TAG.half], [a.w * a.r, "cMissing"], [(a.w * a.t) / 2, "cMissing"], [a.w + a.r + a.t, "cAddAll", TAG.added]];
    case "bite":
      return [[a.W * a.H, "cHole"], [a.W * a.H + a.v * a.u, "cHoleAdd"], [2 * (a.W + a.H), "cAround", TAG.around]];
    case "wheelFirst":
    case "wheelLast": {
      const one = (a.s * a.a) / 2;
      return [[a.open * a.s * a.a, "cWheelHalf", TAG.half], [one, "cOnePanel"], [one * 2, "cOnePanel"], [a.n * one, "cRolled"], [a.n * a.s, "cAroundWheel", TAG.around], [one + a.open, "cWheelAdd", TAG.added], [a.open * a.s, "cNoTall"], [a.open * a.a, "cNoSide"]];
    }
  }
  return [];
}
/** The line for `n` links, or null when the number has no story we can be sure of. */
function story(act, n, lift) {
  const hits = ideas(act).filter(([v]) => v === n && Math.abs(v - lift) > 1);
  // Two different ideas with one value: say neither.
  if (!hits.length || new Set(hits.map((h) => h[1])).size > 1) return null;
  return { key: hits[0][1], tag: hits[0][2], vars: { n } };
}

/** The corners as drawn: how long is the way around? */
export function around(act, set) {
  const p = sails(act, set)[0].parts[0].p;
  return p.reduce((n, [x, y], i) => n + Math.hypot(x - p[(i + 1) % p.length][0], y - p[(i + 1) % p.length][1]), 0);
}

function cross(act, set, res) {
  const s = res.sails[0];
  if (act.key === "star") {
    if (s.d > 0 && (act.n * act.s * act.a) / 2 + (set.m * act.s * set.t) / 10 === act.at) return { key: "sHalf", tag: TAG.half };
    return { key: s.d > 0 ? "sHigh" : "sLow" };
  }
  return story(act, s.n, s.lift) || { key: s.d > 0 ? "cHigh" : "cLow" };
}

function climb(act, set, res) {
  const s1 = res.stages[0];
  const v = set;
  const L = lifts(act, set);
  const at = act.at * ONE;
  if (act.key === "trapRoutes" && !s1.ok && v.p * v.q === act.at * 100) return { key: "kTrapTimes", tag: TAG.times };
  if (res.jam) {
    if (res.fits) return { key: "kPinned" };
    if (act.key === "poleRoof") return { key: "kRoofLow" };
    return { key: act.key === "trapRoutes" ? "kSlot" : "kRock" };
  }
  if (!s1.ok) {
    const half = L.whole * 2 === at;
    switch (act.key) {
      case "riseH":
      case "poleRoof":
      case "routes": {
        const [b, h] = [act.b ? act.b * 10 : v.b, v.h];
        if (b + h === act.at * 10) return { key: "kAdd", tag: TAG.added };
        // The pole used as the height: true only if that product is the perch number.
        if (act.s && b * act.s === act.at * 10) return { key: "kPole" };
        // A leaning sail is longer around than a straight one, so the drawn corners decide.
        if (Math.abs(around(act, v) - act.at) < 0.05) return { key: "kAround", tag: TAG.around };
        if (L.whole === at * 2) return { key: "kDouble" };
        break;
      }
      case "triRise":
      case "triRoutes":
      case "triBase":
      case "triFurl":
        if (half) return { key: "kHalf", tag: TAG.half };
        break;
      case "trapOther":
      case "trapLong":
      case "trapRoutes":
      case "trapFurl":
      case "pairCut":
        if (half) return { key: "kTrapHalf" };
        if ((v.p ?? act.p * 10) * v.q === act.at * 100) return { key: "kTrapTimes", tag: TAG.times };
        break;
      case "window":
        if (v.tri && v.w * v.h === (act.W * act.H - act.at) * 100) return { key: "kWinHalf", tag: TAG.half };
        return { key: s1.d > 0 ? "kWinSmall" : "kWinBig" };
      case "sewOn": {
        const need = act.at - act.w * act.r;
        if (v.tri && v.v * v.u === need * 100) return { key: "kPatchHalf", tag: TAG.half };
        return { key: s1.d > 0 ? "kPatchBig" : "kPatchSmall" };
      }
      case "roofHole": {
        const [wall, roof, hole] = [act.W * act.H * 10, act.W * v.t, v.w * act.u];
        if (wall + roof - hole === act.at * 10) return { key: "kRoof", tag: TAG.half };
        if (2 * wall + roof === act.at * 20) return { key: "kHoleSkip" };
        break;
      }
      case "skirt":
        if (s1.d < 0 && (v.k * act.s * act.a * 10 + act.s * v.d) === act.at * 10) return { key: "kSkirtHalf", tag: TAG.half };
        break;
      case "houseFurl":
        if (act.w * (v.r + v.t) === act.at * 10) return { key: "kRoof", tag: TAG.half };
        break;
      case "panels":
        if (v.k * act.s * act.a === act.at) return { key: "kPanelHalf", tag: TAG.half };
        return { key: s1.d > 0 ? "kMany" : "kFew" };
      case "twoWheels":
        return { key: s1.d > 0 ? "kMany" : "kFew" };
    }
    return { key: s1.d > 0 ? "kHigh" : "kLow" };
  }
  const s2 = res.stages[1];
  if (act.key === "panels") {
    if (v.m * act.s * act.a === act.at2) return { key: "kPanelHalf2", tag: TAG.half };
    return { key: s2.d > 0 ? "kMany2" : "kFew2" };
  }
  if (act.key === "triFurl" && v.c * v.h === act.at2 * 100) return { key: "kSeamHalf", tag: TAG.half };
  return { key: s2.d > 0 ? "kSeamHigh" : "kSeamLow" };
}

export function diagnose(act, set, res) {
  return res.sails ? cross(act, set, res) : climb(act, set, res);
}
