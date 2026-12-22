// Fathom — the simulation and the judging. No DOM, deterministic (sim.js).
//
// On deck the student sets every fitting. The lever only shows what was set: the bell
// goes exactly as far as the cable that was wound, weighs what was hung and breathes
// what was filled. A miss raises the salt, so the next deal has new numbers.

import { IN, q } from "../../runtime/sim.js";
import { BLOCK_KG, BLOCKS, DISC_MAX, deal, HOOKS, LEVELS, PAIRS, pounds } from "./levels.js";
import { add, cmp, div, factor, fairRounding, mul, of, parse, same, target, UNITS, val } from "./math.js";

export const LEDGE = 900;
export const SPEED = 4.6; // world units a tick while paying out
export const LINKS = 5;
export const TAKES = 3;

const blank = (f) =>
  f.kind === "rack" ? { g: 0, q: 0 } : f.kind === "reel" ? { pick: null } : f.kind === "raft" ? { pick: [] } : f.kind === "chain" ? { links: [] } : f.kind === "trim" ? { blocks: 0, text: "", joint: "" } : { text: "", joint: "" };

export function createWorld(level, seed, salts) {
  const lv = LEVELS[level];
  const w = {
    level, seed, salts: lv.dives.map((_, i) => salts?.[i] || 0), dive: 0, d: null, set: {}, phase: "deck", go: 0, stop: 0, bell: 0, lampGo: 0, carried: 0, result: null, took: [], launched: 0,
    p: { x: 0, y: 0, w: 0, h: 0, face: 1, vx: 0 }, lean: 0, rng: seed >>> 0 || 1,
  };
  lay(w);
  return w;
}
/** Put this dive's numbers on deck, with every fitting empty. */
export function lay(w) {
  w.d = deal(w.level, w.dive, w.salts[w.dive], w.seed);
  w.set = Object.fromEntries(w.d.fits.map((f) => [f.id, blank(f)]));
  w.phase = "deck";
  w.go = w.stop = w.bell = w.lampGo = w.carried = w.lean = 0;
  w.result = null;
}
export const fitting = (w, id) => w.d.fits.find((f) => f.id === id);

// ---------- the chain ----------
/** The unit each link of the chain carries on, and whether the units cancel down to the drum's. */
export function chainState(w) {
  const f = w.d.fits.find((x) => x.kind === "chain");
  if (!f) return null;
  const to = fitting(w, f.to);
  let carry = to.tag.u;
  const links = w.set.chain.links.map((l) => {
    const [a, b] = f.plates[l.id];
    const [top, bottom] = l.flip ? [b, a] : [a, b];
    const holds = carry !== null && bottom === carry;
    carry = holds ? top : null;
    return { top, bottom, holds, t: parse(l.top), b: parse(l.bot) };
  });
  const closed = links.length > 0 && carry === to.unit;
  const numbered = links.every((l) => l.t?.[0] && l.b?.[0]);
  let product = of(1);
  if (closed && numbered) for (const l of links) product = mul(product, div(l.t, l.b));
  /** A link is true when its two numbers name the same length. */
  for (const l of links) l.true = !!(l.t?.[0] && l.b?.[0]) && same(mul(l.t, UNITS[l.top].size), mul(l.b, UNITS[l.bottom].size));
  return { f, to, links, closed, numbered, lamp: closed && numbered ? mul(to.tag.v, product) : null };
}

// ---------- what is still to do ----------
/** The string key of what one fitting still needs, or "". */
export function missing(w, f) {
  const s = w.set[f.id];
  switch (f.kind) {
    case "rack":
      return s.g + s.q ? "" : "needRack";
    case "raft":
      return s.pick.length === 2 ? "" : "needRaft";
    case "reel":
      return s.pick === null ? "needReel" : "";
    case "chain": {
      const c = chainState(w);
      if (!s.links.length) return "needLink";
      return c.numbered ? "" : "needNumbers";
    }
    case "trim":
      return !parse(s.text)?.[0] ? "needDiscs" : !s.joint ? "needJoint" : "";
    default:
      return !parse(s.text)?.[0] ? "needAmount" : f.joint && !s.joint ? "needJoint" : "";
  }
}
export const unready = (w) => w.d.fits.find((f) => missing(w, f)) || null;

/** A pin will not seat on a joint cut from a rounded plate. */
export const pinSeats = (f) => f.kind !== "trim" && target(f.tag.v, f.tag.u, f.unit).exact;

/** Lamps carried: flask slots or hooks left empty. */
export function lamps(w) {
  let n = 0;
  for (const f of w.d.fits) {
    if (f.kind === "rack") n += Math.min(3, f.slots - w.set.rack.g - w.set.rack.q);
    if (f.kind === "trim") {
      const discs = parse(w.set.trim.text);
      n += Math.max(0, HOOKS - w.set.trim.blocks - (discs?.[0] ? 1 : 0));
    }
  }
  return Math.min(3, n);
}

// ---------- judging ----------
const under = (v, lo) => cmp(v, lo) < 0;
const ratioOf = (v, need) => val(v) / val(need);

/** Which well-known wrong road leads to this amount, if any. */
export function slip(v, f) {
  const [from, to, x] = [f.tag.u, f.unit, f.tag.v];
  const t = target(x, from, to);
  const k = factor(from, to);
  const cross = UNITS[from].system !== UNITS[to].system;
  if (same(v, x)) return "ratio-compared-without-common-basis";
  const near = (m) => Math.abs(val(v) - val(m)) <= val(m) * 0.02;
  const bigger = val(t.need) > val(x);
  const wrong = bigger ? div(x, div(t.need, x)) : mul(x, div(x, t.need));
  if (cross ? near(wrong) : same(v, wrong)) return bigger ? "op-divided-instead-of-multiplied" : "op-multiplied-instead-of-divided";
  if (!cross && (same(v, add(x, k)) || (val(k) < 1 && same(v, add(x, div(of(1), k)))))) return "op-added-instead-of-multiplied";
  if (same(v, mul(t.need, of(10))) || same(v, div(t.need, of(10)))) return "decimal-place-value";
  return undefined;
}

/** One value fitting: { ok, ratio, weeps?, tag? }. ratio is loaded ÷ needed, for the picture. */
export function judgeValue(f, s) {
  const v = parse(s.text);
  const t = target(f.tag.v, f.tag.u, f.unit);
  if (t.exact) {
    const hit = same(v, t.need);
    if (hit) return { ok: true, ratio: 1, ...(s.joint === "spring" ? { weeps: true } : {}) };
    // By the exact inch plate, a fair rounding holds with a spring; a pin takes nothing else.
    if (t.cross && s.joint === "spring" && fairRounding(v, t.need)) return { ok: true, ratio: 1 };
    return { ok: false, ratio: ratioOf(v, t.need), tag: slip(v, f) };
  }
  if (!under(v, t.lo) && cmp(v, t.hi) <= 0) return { ok: true, ratio: 1 };
  return { ok: false, ratio: ratioOf(v, under(v, t.lo) ? t.lo : t.hi), tag: slip(v, f) };
}

function judgeTrim(f, s) {
  const rest = val(f.tag.v) - s.blocks * BLOCK_KG;
  const discs = parse(s.text);
  // The discs on starboard have to make up what the blocks leave of the port load.
  if (rest <= 0) return { ok: false, ratio: (s.blocks * BLOCK_KG + val(discs) * 0.4536) / val(f.tag.v), tall: false };
  const t = target(of(rest), "kg", "lb");
  if (val(discs) > DISC_MAX) return { ok: false, ratio: val(discs) / val(t.need), tall: true };
  if (!under(discs, t.lo) && cmp(discs, t.hi) <= 0) return { ok: true, ratio: 1, narrow: s.blocks === BLOCKS };
  const total = s.blocks * BLOCK_KG + val(discs) * 0.45359;
  return {
    ok: false, ratio: total / val(f.tag.v),
    tag: same(discs, of(rest)) || same(discs, of(val(f.tag.v))) ? "ratio-compared-without-common-basis" : undefined,
  };
}

/** A reel's length in the unit the ledge is given in. */
export const reelLength = (f, i) => mul(f.reels[i].v, factor(f.reels[i].u, f.tag.u));
/** The shortest reel that reaches. */
export function reelFor(f) {
  const reach = f.reels.map((_, i) => i).filter((i) => cmp(reelLength(f, i), f.tag.v) >= 0);
  return reach.sort((a, b) => cmp(reelLength(f, a), reelLength(f, b)))[0];
}

const loadOf = (f, pick) => pick.reduce((s, i) => s + pounds(f.chests[i]), 0);

function judgeChain(w) {
  const c = chainState(w);
  const to = c.to;
  const need = target(to.tag.v, to.tag.u, to.unit).need;
  const lampOk = c.closed && same(c.lamp, need) && c.links.every((l) => l.true);
  const drumR = judgeValue(to, w.set[to.id]);
  const v = parse(w.set[to.id].text);
  const lampRatio = c.lamp ? ratioOf(c.lamp, need) : null;
  const inverted = c.links.some((l) => !l.true && l.t && l.b && same(mul(l.b, UNITS[l.top].size), mul(l.t, UNITS[l.bottom].size)));
  // A chain whose wrong links happen to cancel is still wrong.
  const ok = drumR.ok && lampOk;
  let key = "";
  if (!ok) {
    const together = !!c.lamp && same(v, c.lamp);
    key = !c.closed ? "missOpen" : lampOk ? (to.kind === "hook" ? "missHookArith" : "missArith") : same(c.lamp, need) ? "missLinks" : drumR.ok ? "missChainOnly" : together ? "missRatio" : "missBoth";
  }
  return { ok, key, loaded: drumR.ok, ratio: drumR.ratio, lamp: lampRatio, lampOk, weeps: drumR.weeps, tag: ok ? undefined : inverted ? "ratio-inverted" : drumR.tag };
}

/** How much too much: the words and the picture match the size. */
const airMore = (ratio) => (ratio <= 1.25 ? "missAirBit" : "missAirMore");

/** What the dive will show, from the deck alone. Pure: the tests recompute it. */
export function judge(w) {
  const out = { ok: true, key: "", tag: undefined, ratio: 1, lamp: null, weeps: false, narrow: false, tilt: 0, air: 1, fail: "", stuck: false };
  const miss = (kind, key, tag, extra) => {
    if (out.ok) Object.assign(out, { ok: false, fail: kind, key, tag }, extra);
  };
  const chainFit = w.d.fits.find((f) => f.kind === "chain");
  // Ballast is felt first (it leaves the deck), then air, then how far the cable goes.
  const order = { reel: -1, hook: 0, trim: 0, raft: 1, rack: 2, flask: 2, chain: 3, drum: 3, glass: 3 };
  for (const f of [...w.d.fits].sort((a, b) => order[a.kind] - order[b.kind])) {
    const s = w.set[f.id];
    if (chainFit && f.id === chainFit.to) continue;
    if (f.kind === "chain") {
      const r = judgeChain(w);
      out.lamp = r.lamp;
      out.weeps ||= !!r.weeps;
      const hook = chainFit.to === "hook";
      // A wrongly loaded cradle never leaves the deck.
      if (hook) out.stuck = !r.loaded;
      else out.ratio = r.ratio;
      if (!r.ok) miss(hook ? "load" : "chain", r.key, r.tag);
    } else if (f.kind === "rack") {
      const q4 = s.g * 4 + s.q;
      out.air = q4 / f.need;
      if (q4 !== f.need) miss("air", q4 < f.need ? "missAirLess" : airMore(out.air), s.q === f.need || s.g === f.need ? "ratio-compared-without-common-basis" : undefined);
    } else if (f.kind === "reel") {
      if (s.pick !== reelFor(f)) {
        const have = reelLength(f, s.pick);
        const short = cmp(have, f.tag.v) < 0;
        // A short reel simply runs out; a needlessly long one is too heavy to lift.
        if (short) out.reach = ratioOf(have, f.tag.v);
        else out.stuck = true;
        const bare = short && cmp(f.reels[s.pick].v, f.tag.v) >= 0;
        miss("reel", short ? "missReelShort" : "missReelLong", bare ? "ratio-compared-without-common-basis" : undefined);
      }
    } else if (f.kind === "raft") {
      const load = loadOf(f, s.pick);
      if (load > f.cap) {
        const bare = s.pick.reduce((t, i) => t + val(f.chests[i].v), 0);
        miss("raft", "missRaft", bare <= f.cap ? "ratio-compared-without-common-basis" : undefined);
      } else if (PAIRS.some((p) => loadOf(f, p) <= f.cap && loadOf(f, p) > load + 0.01)) miss("raft", "missRaftLight");
    } else if (f.kind === "trim") {
      const r = judgeTrim(f, s);
      out.narrow = !!r.narrow;
      if (!r.ok) {
        out.tilt = r.tall ? 0 : r.ratio > 1 ? 1 : -1;
        out.stuck = r.tall;
        miss("load", r.tall ? "missTall" : r.ratio > 1 ? "missStarMore" : "missStarLess", r.tag);
      }
    } else {
      const r = judgeValue(f, s);
      out.weeps ||= !!r.weeps;
      if (f.kind === "drum") {
        out.ratio = r.ratio;
        if (!r.ok) miss("cable", r.ratio < 1 ? "missShort" : "missLong", r.tag);
      } else if (f.kind === "glass") {
        if (!r.ok) miss("glass", r.ratio < 1 ? "missGlassSmall" : "missGlassBig", r.tag);
      } else if (f.kind === "flask") {
        out.air = r.ratio;
        if (!r.ok) miss("air", r.ratio < 1 ? "missAirLess" : airMore(r.ratio), r.tag);
      } else {
        const side = f.side || "one";
        // Positive rolls to starboard. Too much on the side being loaded drops that side.
        if (!r.ok && (side === "star" || side === "port")) out.tilt = (r.ratio > 1 ? 1 : -1) * (side === "star" ? 1 : -1);
        if (!r.ok && side === "one") out.stuck = true;
        if (!r.ok) miss(side === "lift" ? "lift" : "load", `miss_${side}_${r.ratio < 1 ? "less" : "more"}`, r.tag);
      }
    }
  }
  if (out.reach !== undefined) out.ratio = Math.min(out.ratio, out.reach);
  return out;
}

/** How deep the bell goes, in ledge depths. */
export function depthOf(r) {
  if (r.fail === "lift") return 1; // the bell waits at the chest; the chest does not move
  if (r.fail === "air") return r.air < 1 ? 0.07 : 0.05;
  if (r.fail === "raft" || r.fail === "glass") return 1;
  if (r.stuck) return 0.03;
  return Math.max(0.015, Math.min(3.1, r.ratio));
}

// ---------- the rules ----------
function arrive(w, events) {
  const r = w.result;
  w.go = w.stop;
  w.phase = r.ok ? "ledge" : "miss";
  if (!r.ok) w.salts[w.dive]++;
  events.push({ type: "outcome", ok: r.ok, key: r.ok ? (r.weeps ? "okWeeps" : "ok") : r.key, misconception: r.tag, vars: {} });
}

const edit = {
  text(w, a) {
    const s = w.set[a.id];
    if (s && "text" in s) s.text = String(a.text).slice(0, 12);
  },
  joint(w, a, events) {
    const f = fitting(w, a.id);
    if (a.joint === "pin" && !pinSeats(f)) return events.push({ type: "grind", id: a.id });
    w.set[a.id].joint = a.joint;
    events.push({ type: "seat", id: a.id, joint: a.joint });
  },
  rack(w, a) {
    const f = fitting(w, "rack");
    const s = w.set.rack;
    const n = s[a.k] + a.by;
    if (n >= 0 && s.g + s.q + a.by <= f.slots) s[a.k] = n;
  },
  blocks(w, a) {
    const s = w.set.trim;
    s.blocks = Math.max(0, Math.min(BLOCKS, s.blocks + a.by));
  },
  reel(w, a) {
    if (fitting(w, "reel")?.reels[a.i]) w.set.reel.pick = a.i;
  },
  chest(w, a) {
    const s = w.set.raft;
    if (s.pick.includes(a.i)) s.pick = s.pick.filter((i) => i !== a.i);
    else s.pick = [...s.pick, a.i].slice(-2);
  },
  link(w, a) {
    const s = w.set.chain;
    const f = w.d.fits.find((x) => x.kind === "chain");
    if (s.links.length < LINKS && f.plates[a.plate]) s.links.push({ id: a.plate, flip: !!a.flip, top: "", bot: "" });
  },
  flip(w, a) {
    const l = w.set.chain.links[a.i];
    if (!l) return;
    l.flip = !l.flip;
    // The plates stay with their units.
    [l.top, l.bot] = [l.bot, l.top];
  },
  unlink(w, a) {
    w.set.chain.links.splice(a.i, 1);
  },
  number(w, a) {
    const l = w.set.chain.links[a.i];
    if (l && (a.half === "top" || a.half === "bot")) l[a.half] = String(a.text).slice(0, 8);
  },
};

export const rules = {
  step(w, mask, _prev, events) {
    if (w.phase === "deck") {
      // Teo paces the deck.
      const d = (mask & IN.RIGHT ? 1 : 0) - (mask & IN.LEFT ? 1 : 0);
      if (d) {
        w.p.x = q(Math.max(-60, Math.min(60, w.p.x + d * 1.6)));
        w.p.face = d;
      }
      w.p.vx = d;
    } else if (w.phase === "down") {
      const d = (mask & IN.RIGHT ? 1 : 0) - (mask & IN.LEFT ? 1 : 0);
      w.lean = q(Math.max(-150, Math.min(150, w.lean + d * 3.4)));
      if (mask & IN.DOWN) {
        // A runaway pays out faster: the drum is running away with it.
        w.go = q(Math.min(w.stop, w.go + Math.max(SPEED, w.stop / 280)));
        if (w.go >= w.stop) arrive(w, events);
      }
      w.p.y = Math.min(w.go, w.bell);
    }
  },
  apply(w, a, events) {
    if (edit[a.type]) {
      if (w.phase === "deck") edit[a.type](w, a, events);
      return;
    }
    switch (a.type) {
      case "lever": {
        if (w.phase !== "deck") return;
        const f = unready(w);
        if (f) return events.push({ type: "unready", id: f.id, key: missing(w, f) });
        w.result = judge(w);
        w.bell = q(depthOf(w.result) * LEDGE);
        const chain = chainState(w);
        w.lampGo = chain?.lamp ? q(Math.min(3.1, val(chain.lamp) / val(target(chain.to.tag.v, chain.to.tag.u, chain.to.unit).need)) * LEDGE) : 0;
        w.stop = Math.max(w.bell, w.lampGo);
        w.carried = lamps(w);
        w.go = 0;
        w.phase = "down";
        w.launched++;
        events.push({ type: "launch" });
        break;
      }
      case "travel":
        if (w.phase === "down") {
          w.go = w.stop;
          w.p.y = w.bell;
          arrive(w, events);
        }
        break;
      case "windup":
        if (w.phase !== "miss") return;
        lay(w);
        w.p.y = 0;
        events.push({ type: "deck", again: true });
        break;
      case "take": {
        if (w.phase !== "ledge") return;
        w.took.push(a.i);
        w.p.y = 0;
        if (w.dive + 1 >= LEVELS[w.level].dives.length) {
          w.phase = "done";
          events.push({ type: "complete" });
        } else {
          w.dive++;
          lay(w);
          events.push({ type: "checkpoint", id: `dive${w.dive}` });
          events.push({ type: "deck" });
        }
        break;
      }
      case "salt": {
        // Numbers already seen are never dealt again (reload, restart, rewind).
        const here = w.salts[w.dive];
        w.salts = w.salts.map((s, i) => Math.max(s, a.salts[i] || 0));
        if (w.salts[w.dive] !== here) {
          lay(w);
          w.p.y = 0;
          events.push({ type: "deck", again: true });
        }
        break;
      }
    }
  },
};
