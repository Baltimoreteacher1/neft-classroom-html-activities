// Skywritten — what the kite stand says to help. No DOM, so a test can read every line.
//
// First the method, then one concrete step. Neither line ever holds a value the
// student has to set: each step has spare wordings, and the first one free of
// every accepted answer is used.

import { show } from "./math.js";
import { limit } from "./rules.js";

/** The numbers and rules a student could set that would be right (as plain numbers). */
export function answers(sc) {
  const d = sc.d;
  switch (sc.k) {
    case "post":
    case "call":
    case "solve":
    case "chain":
    case "top":
      return [d.w];
    case "knot":
      return [d.h];
    case "cloud":
      return [];
    case "bar":
      return [d.w, d.h1, d.h2];
    case "list":
      return [d.w2, d.h1];
    case "log":
    case "pair":
      return [d.a];
    case "four":
      return [d.a, d.b];
    case "meet":
      return [d.a, d.c];
    case "shelf":
      return Object.values(sc.kites).map((k) => limit(k, sc.shelf));
    case "under":
      return [d.up];
    case "lantern":
      return [d.p, d.q];
    case "great":
      return [d.r, d.w];
  }
  return [];
}

const numbers = (s) => (s.match(/\d+(?:[.,]\d+)?(?:\/\d+)?/g) || []).map((x) => (x.includes("/") ? x.split("/")[0] / x.split("/")[1] : Number(x.replace(",", "."))));
export const leaks = (line, sc) => numbers(line).some((n) => answers(sc).some((a) => Math.abs(a - n) < 1e-9));

/** say(key, vars) puts a line into words. */
export function hintLines({ sc, lang, say }) {
  const n = (x) => show(x, lang);
  const d = sc.d;
  const step = (...lines) => lines.find((l) => l && !leaks(l, sc)) || say("h2Slow");
  const near = (r, w) => ({ w: n(w), h: n(r * w), a: n(r) });
  switch (sc.k) {
    case "post":
    case "call":
      return [say(sc.k === "call" ? "h1Call" : "h1Post"), step(...[1, 2, 10].map((w) => say("h2Climb", near(d.a, w))))];
    case "knot":
      return [say("h1Knot"), step(...[1, 2, 3].map((w) => say("h2Climb", near(d.a, w))))];
    case "chain":
    case "top":
      return [say("h1Chain"), step(...[1, 2, 10].map((w) => say("h2Chain", { w: n(w), h: n(d.a1 * w), b: n(d.a2) })), say("h2ChainWords"))];
    case "cloud":
      return [say("h1Pair"), say("h2Cloud", { h1: n(d.h1), h2: n(d.h2) })];
    case "bar":
      return [say("h1Bar"), step(...[2, 4].map((w) => say("h2Bar", { w: n(w), h1: n(d.a1 * w), h2: n(d.a2 * w), g: n((d.a1 - d.a2) * w) })))];
    case "list":
      return [say("h1Pair"), step(...[1, 2, 10].map((w) => say("h2Climb", near(d.a, w))))];
    case "log":
      return [say("h1Log"), step(...d.ws.slice(1).map((w) => say("h2Log", near(d.a, w))))];
    case "four":
      return [say("h1Four"), step(...d.pts.map(([w, h]) => say("h2Four", { w: n(w), h: n(h) })))];
    case "pair":
      return [say("h1PairUp"), step(say("h2Four", { w: n(d.w1), h: n(d.h1) }), say("h2Four", { w: n(d.w2), h: n(d.h2) }))];
    case "meet": {
      const [w1, w2, w3] = d.ws;
      const line = (id, w, h) => say("h2Meet", { w1: n(w1), h1: n(d.a * w1), w: n(w), h: n(h), who: say(id) });
      return [say("h1Meet"), step(line(d.times, w2, d.a * w2), line(d.plus, w3, w3 + d.c))];
    }
    case "solve":
      return [say("h1Solve"), step(say("h2Solve", { h: n(d.h), a: n(d.a) }))];
    case "under": {
      const id = d.pick;
      const k = sc.kites[id];
      const at = (w) => (k.a[0] / k.a[1]) * w + k.b[0] / k.b[1];
      return [say("h1Under"), step(...[4, 2, 6].map((w) => say("h2At", { w: n(w), who: say(id), h: n(at(w)) })))];
    }
    case "shelf":
      return [say("h1Shelf"), step(say("h2Shelf", { h: n(d.h), a: n(d.a1), b: n(d.b) }))];
    case "lantern":
      return [say("h1Least"), step(...[2, 3, 1].map((w) => say("h2Climb", near(d.a1, w))))];
    case "great":
      return [say("h1Great"), step(...[1, 2].map((w) => say("h2Great", { w: n(w), h: n(d.a * w), b: n(d.b) })), say("h2ChainWords"))];
  }
  return [];
}
