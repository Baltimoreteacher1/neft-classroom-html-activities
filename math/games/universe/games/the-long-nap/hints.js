// The Long Nap — help after a miss. No DOM, so a test can read every line.
//
// First the method, then one concrete step about the student's own try. A line never
// holds a number that would be accepted.

import { gcd, isPrime } from "./math.js";
import { leaves, sleepsOf, task } from "./rules.js";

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
       const how = say(k.c ? "hFeast3" : "hFeast");
      if (key === "noFeastLate") return [how, say("hEarlier", { y })];
      return [how, say("hAwake", { s: sleepsOf(w).find((x) => y % x) || k.a, y })];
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

/** The one thing to do now, as a string key. */
export function doNow(w) {
  const k = task(w);
  if (w.phase === "wheel") return "doWheel";
  if (w.phase === "frost") return "objFrost";
  if (k.kind === "sleeps") return k.broods > 1 ? "doTrio" : "doFlowers";
  if (k.kind === "open") return k.power ? "doStack" : "doOpen";
  return { feast: "doFeast", partner: "doPartner", hide: "doHide", short: "doShort" }[k.kind] || (k.kind === "share" ? "doTwoNests" : "doNest");
}
/**
 * What Toad says when a task comes on stage. After a reload it is never "new": he says
 * what is true there, which is the last result, or the thing to do now.
 */
export function greeting(w, { resumed = false, touch = false }, say) {
  const k = task(w);
  if (resumed) {
    if (w.phase !== "judged") return `${say("back")} ${say(doNow(w))}`;
    return w.last ? say(w.last.key, w.last.vars) : say("freeDone");
  }
  if (!w.at) return say(`hello${w.level}${w.level === 6 && touch ? "Touch" : ""}`);
  switch (k.kind) {
    case "sleeps":
      return say(k.fussy ? "helloFussy" : w.slots[w.at] === "sameFlowers" ? "hello1" : "helloAgain");
    case "feast":
      return say(k.c ? "helloThree" : "helloAgain");
    case "hide":
      return say(w.at > 1 ? "helloOwl2" : "helloOwl");
    case "open":
      return say(k.power ? "helloStack" : "helloNest");
    case "short":
      return say("helloShort");
    default:
      return say(k.kind === "tree" ? "helloTree" : "helloAgain");
  }
}
