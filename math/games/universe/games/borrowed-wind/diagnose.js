// Borrowed Wind — what a miss says. No DOM. Every line is true for the exact value that
// was let go, names the lengths that matter and stops before a number the student needs.
// Tags come from data/misconception-labels.json; where none fits, none is sent.

import { ONE } from "./math.js";
import { lifts } from "./shapes.js";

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
    case "boats":
      return [[a.b * a.s, "cSlant"], [2 * (a.b + a.s), "cAround", TAG.around], ...(a.key === "boats" ? [[2 * (a.b + a.h), "cAround", TAG.around]] : []), [(a.b * a.h) / 2, "cHalfPara"], [a.b + a.h, "cAdd", TAG.added], [a.b + a.s, "cAddSlant", TAG.added]];
    case "torn":
      return [[a.b * a.h, "cNoHalf", TAG.half], [a.b + a.h, "cAdd", TAG.added]];
    case "triPole":
      return [[a.b * a.h, "cNoHalf", TAG.half], [(a.b * a.s) / 2, "cSlant"], [a.b * a.s, "cSlant"], [a.b + a.h, "cAdd", TAG.added], [a.b + a.s, "cAddSlant", TAG.added]];
    case "linked":
      return [[((a.p + a.q) * a.h) / 2, "cPair"], [a.p * a.h, "cOneEdge"], [a.q * a.h, "cOneEdge"], [a.p * a.q, "cTimes", TAG.times], [a.p + a.q + a.h, "cAddAll", TAG.added]];
    case "parted":
    case "trapCross":
    case "trapPole": {
      const out = [[(a.p + a.q) * a.h, "cTwin"], [a.p * a.h, "cOneEdge"], [a.q * a.h, "cOneEdge"], [a.p * a.q, "cTimes", TAG.times], [a.p + a.q + a.h, "cAddAll", TAG.added]];
      if (a.s) out.push([(a.p + a.q) * a.s, "cSlantTrap"], [((a.p + a.q) * a.s) / 2, "cSlantTrap"]);
      return out;
    }
    case "house":
      return [[a.w * (a.r + a.t), "cRoof", TAG.half], [a.w * a.r, "cMissing"], [(a.w * a.t) / 2, "cMissing"], [a.w + a.r + a.t, "cAddAll", TAG.added]];
    case "ell":
      return [[a.w * (a.r + a.u), "cCorner"], [a.w * a.r, "cMissing"], [a.v * a.u, "cMissing"], [a.v * (a.r + a.u), "cMissing"], [2 * (a.w + a.r + a.u), "cAround", TAG.around]];
    case "bite":
      return [[a.W * a.H, "cHole"], [a.W * a.H + a.v * a.u, "cHoleAdd"], [2 * (a.W + a.H), "cAround", TAG.around]];
    case "patch": {
      const [r, t, h] = [a.W * a.H, (a.W * a.t) / 2, a.v * a.u];
      return [[r + t + h, "cHoleAdd"], [r + t, "cHole"], [r + 2 * t - h, "cRoof", TAG.half], [r + 2 * t, "cHoleRoof", TAG.half], [r - h, "cMissing"], [r, "cHoleRoofless"]];
    }
    case "wheelFirst":
    case "wheel":
    case "wheelLast": {
      const one = (a.s * a.a) / 2;
      return [[a.open * a.s * a.a, "cWheelHalf", TAG.half], [one, "cOnePanel"], [one * 2, "cOnePanel"], [a.n * one, "cRolled"], [a.n * a.s, "cAroundWheel", TAG.around], [one + a.open, "cWheelAdd", TAG.added], [a.open * a.s, "cNoTall"], [a.open * a.a, "cNoSide"]];
    }
    case "star": {
      const [hub, tips] = [(a.n * a.s * a.a) / 2, (a.n * a.s * a.t) / 2];
      return [[2 * (hub + tips), "cStarHalf", TAG.half], [hub, "cMissing"], [tips, "cMissing"], [(a.s * a.a) / 2, "cOnePanel"], [(a.s * a.t) / 2, "cOnePanel"], [(a.s * (a.a + a.t)) / 2, "cOnePoint"], [a.n * a.s, "cAroundWheel", TAG.around]];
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

function cross(act, set, res) {
  const wrong = res.sails.find((s) => s.d);
  if (act.key === "boats") {
    const told = res.sails.filter((s) => s.d).map((s) => story(act, s.n, s.lift)).find(Boolean);
    if (told) return told;
    if (set.n !== set.m) return { key: "cBoats" };
  }
  return story(act, wrong.n, wrong.lift) || { key: wrong.d > 0 ? "cHigh" : "cLow" };
}

function climb(act, set, res) {
  const s1 = res.stages[0];
  const v = set;
  const L = lifts(act, set);
  const at = act.at * ONE;
  if (act.key === "trapRoutes" && !s1.ok && v.p * v.q === act.at * 100) return { key: "kTrapTimes", tag: TAG.times };
  if (res.jam) {
    if (res.fits) return { key: "kPinned" };
    return { key: act.key === "trapRoutes" ? "kSlot" : "kRock" };
  }
  if (!s1.ok) {
    const half = L.whole * 2 === at;
    switch (act.key) {
      case "riseH":
      case "routes": {
        const [b, h] = [act.b ? act.b * 10 : v.b, v.h];
        if (b + h === act.at * 10) return { key: "kAdd", tag: TAG.added };
        if (2 * (b + h) === act.at * 10) return { key: "kAround", tag: TAG.around };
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
        if (half) return { key: "kTrapHalf" };
        if ((v.p ?? act.p * 10) * v.q === act.at * 100) return { key: "kTrapTimes", tag: TAG.times };
        break;
      case "window":
        if (v.tri && v.w * v.h === (act.W * act.H - act.at) * 100) return { key: "kWinHalf", tag: TAG.half };
        return { key: s1.d > 0 ? "kWinSmall" : "kWinBig" };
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
