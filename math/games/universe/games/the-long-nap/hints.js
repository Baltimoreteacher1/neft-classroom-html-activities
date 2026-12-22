// The Long Nap — help after a miss. No DOM, so a test can read every line.
//
// First the method, then one concrete step about the student's own try. A line never
// holds a number that would be accepted.

import { gcd, isPrime } from "./math.js";
import { leaves, task } from "./rules.js";

/** The pod to ring for "one pod still splits", or null. */
export const unfinished = (w) => leaves(w).find((l) => !isPrime(l.v)) || null;

/**
 * @param {any} w the world after a miss, before or after the years go back
 * @param {{key: string, vars: any}} last what happened to the last try
 * @param {(key: string, vars?: any) => string} say
 */
export function hintLines(w, last, say) {
  const k = task(w);
  const { key = "", vars = {} } = last || {};
  switch (k.kind) {
    case "sleeps": {
      if (k.broods > 1) {
        const off = vars.tried?.find((s) => k.years[0] % s);
        return [say("hTrio", { y: k.years[0] }), off ? say("hCount", { s: off, y: k.years[0] }) : say("hTrioPairs", { y: k.years[0] })];
      }
      const s = vars.s || 0;
      const [a, b] = k.years;
      return [say("hFlowers"), key === "noFlowersHoney" ? say("hHoney", { s }) : say("hCountBoth", { s, a, b })];
    }
    case "feast": {
      const y = vars.y || 0;
      if (key === "noFeastLate") return [say("hFeast"), say("hEarlier", { y })];
      return [say("hFeast"), say("hAwake", { s: y % k.b ? k.b : k.a, y })];
    }
    case "partner":
      return [say("hPartner", { y: k.duet }), key === "noPartnerSoon" ? say("hShareLess", { s: vars.s, a: k.a }) : say("hCount", { s: vars.s, y: k.duet })];
    case "hide":
      return [say("hHide", { o: k.owl }), say("hOwl", { s: vars.s, o: k.owl, g: gcd(vars.s || 1, k.owl) })];
    case "open":
      return [say("hOpen"), k.power ? say("hStack", { b: k.shells[0] }) : say("hOpenStep", { a: k.shells[0] })];
    case "share":
      if (key === "noSeam") return [say("hSeam"), say("hRing")];
      return [say("hShare", { l: k.limit }), say("hShareStep")];
    case "short":
      return [say("hShort"), say("hShortStep", { p: k.want.find((x) => x[1] > 1)?.[0] })];
    case "queen":
      if (key === "noSeam") return [say("hSeam"), say("hRing")];
      if (key === "noQueenSeam") return [say("hSeam"), say("hUnsplit", { v: vars.v })];
      if (key === "noQueenSoon") return [say("hQueen"), say("hMissing", { s: vars.s })];
      return [say("hQueen"), say("hLarger")];
    default:
      return [say("hSeam"), say("hRing")];
  }
}
/** Does the second line point at a pod? */
export const pointsAtPod = (w, last) => task(w).kind !== "short" && last?.key === "noSeam" && !!unfinished(w);
