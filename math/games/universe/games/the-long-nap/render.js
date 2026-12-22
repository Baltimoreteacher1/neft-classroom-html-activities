// The Long Nap — the picture. It reads the world and never writes it.
//
// Stage keeps what is only seen: how far a brood has climbed, how wide a shell gapes,
// how fast the years rush by. The simulation runs the same with or without it.

import { glow, pool } from "../../runtime/light.js";
import { motion } from "../../runtime/cast.js";
import { clamp01, ease, lerp, outBack, span, Spring } from "../../runtime/feel.js";
import { Baker, put, putAt, rr, setLevelView, slab } from "../../runtime/materials.js";
import { crowd, crystals, FACE, feast, flower, husk, notes, owl, pod, pots, queenIn, queenUp, rehearse, relic, seed, toad } from "./folk.js";
import { Forest } from "./forest.js";
import { drawNest, nestNumbers, toneOf } from "./nest.js";
import { LEVELS } from "./levels.js";
import { boughY, boughYears, cutOf, nestR, POD, roomHalf, rooms, roomX, treeSpots, YEAR, yearX } from "./place.js";
import { awakeAt, counts, eaten, FROST, nestOf, openShells, sleepsOf, task } from "./rules.js";

export { FACE };
const TAU = Math.PI * 2;
const FONT = '"Atkinson Hyperlegible", system-ui, sans-serif';
const LEAVES = ["#e2a34a", "#b9572f", "#d9854a", "#9c5a2a"];

export class Stage {
  constructor() {
    this.forest = new Forest();
    this.up = [0, 0, 0];
    this.gap = [[], []];
    this.crack = [[], []];
    this.pulse = [[], []];
    this.queen = [0, 0];
    this.bloom = [0, 0];
    this.wheel = new Spring(210, 11);
    this.sel = 0;
    this.warm = 0;
    this.last = 0;
    this.pods = [];
    this.ghost = { x: 0, y: 0 };
    this.clear();
  }
  clear() {
    this.up.fill(0);
    this.queen.fill(0);
    this.bloom.fill(0);
    for (const list of [this.gap, this.crack, this.pulse]) for (const a of list) a.length = 0;
    this.owl = 0;
    this.guests = 0;
    this.flow = 0;
    this.lastYear = 0;
    this.frostAt = -9;
    this.holdsAt = -9;
    this.judgedAt = -9;
    this.gladAt = -9;
    this.finaleAt = -9;
    this.spillAt = -9;
    this.spill = null;
    this.back_ = -9;
    this.faded = 0;
    this.ok = 0;
  }
  resized() {
    this.warm = 0;
    this.pods.length = 0;
  }
  reset(_w, _t) {
    signs.clear();
    WIDTHS.clear();
    this.warm = 0;
    this.clear();
    this.pods.length = 0;
    this.sel = 0;
  }
  rattle() {
    this.wheel.kick(26);
  }
  bed() {
    this.wheel.kick(10);
  }
  frost(t) {
    this.frostAt = t;
  }
  holds(t) {
    this.holdsAt = t;
    for (const p of this.pulse) for (let i = 0; i < 9; i++) p[i] = 1;
  }
  nested(into) {
    if (into >= 0) this.pulse[into][0] = 1.6;
  }
  glad(t) {
    this.gladAt = t;
    this.ok = 1;
  }
  back(_w, t) {
    this.back_ = t;
    this.judgedAt = this.frostAt = this.holdsAt = -9;
    this.guests = 0;
    this.ok = 0;
  }
  judged(e, _w, t) {
    this.judgedAt = t;
    this.ok = e.ok ? 1 : 0;
  }
  year(e) {
    // A shell that opened gives the one inside it a push.
    if (e.shells) for (let i = 0; i <= e.shells; i++) this.pulse[0][i] = 1;
    e.nests.forEach((n, k) => {
      if (n) for (let i = 0; i <= n; i++) this.pulse[k][i] = 1;
    });
  }
  split(e, w, t) {
    if (e.ok) {
      // The new pods start where the old one hung.
      const s = this.pods[e.tree]?.[e.node];
      if (s) for (const k of w.trees[e.tree][e.node].kids) this.pods[e.tree][k] = { x: s.x, y: s.y, vx: 0, vy: 0 };
      return;
    }
    const s = this.pods[e.tree]?.[e.node];
    if (!s) return;
    this.spillAt = t;
    this.spill = { x: s.x, y: s.y, n: e.how === "dust" ? 0 : Math.min(24, Math.abs(e.left)), dust: e.how === "dust", over: e.left > 0, tree: e.tree, node: e.node };
  }
}

/** A small sign: dark wood, light words. Always at least 14 px on the screen. */
function sign(ctx, text, x, y, size, edge = "#e0b45a") {
  // Text is the dearest thing to draw, and a sign seldom changes: each one is painted once.
  const key = `${text}|${size.toFixed(1)}|${edge}|${document.fonts?.status}`;
  let wide = WIDTHS.get(key);
  if (!wide) {
    ctx.font = `700 ${size}px ${FONT}`;
    wide = ctx.measureText(text).width + size * 0.9;
    WIDTHS.set(key, wide);
  }
  const h = size * 1.42;
  const s = signs.get(key, wide + 4, h + 4, (g) => {
    g.font = `700 ${size}px ${FONT}`;
    g.fillStyle = "rgba(12,30,26,.9)";
    rr(g, 2, 2, wide, h, h * 0.36);
    g.fill();
    g.strokeStyle = edge;
    g.lineWidth = 1.6;
    g.stroke();
    g.fillStyle = "#fff3d2";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 2 + wide / 2, 2 + h / 2 + size * 0.05);
  });
  put(ctx, s, x - wide / 2 - 2, y - h / 2 - 2);
}
const signs = new Baker();
const WIDTHS = new Map();

const LOOK = { x: 0, y: 0 };

/** Ease everything toward what the world says. dt is 0 under reduced motion's still pages. */
function follow(s, w, l, v, dt) {
  const k = task(w);
  const calm = motion.calm;
  const near = calm ? 1 : ease(9, dt);
  const slow = calm ? 1 : ease(5, dt);
  const here = w.turn < 0.4 && w.year > 0;
  const list = sleepsOf(w);
  for (let i = 0; i < 3; i++) {
    const on = i < list.length && here && awakeAt(k, list[i], w.year);
    // Caught by the owl, they are down again before the feathers land.
    const caught = on && w.phase === "judged" && !w.ok && k.kind === "hide" && v.t - s.judgedAt > 0.8;
    s.up[i] += ((on && !caught ? 1 : 0) - s.up[i]) * near;
  }
  const owlHere = k.owl && (w.phase === "set" ? 1 : here && w.year % k.owl === 0 ? 1 : 0);
  s.owl += ((owlHere ? 1 : 0) - s.owl) * (calm ? 1 : ease(6, dt));
  if (k.years) k.years.forEach((y, i) => (s.bloom[i] += ((here && w.year === y ? 1 : 0) - s.bloom[i]) * slow));
  const due = w.phase === "judged" && (k.kind === "feast" || k.kind === "open");
  s.guests += ((due ? 1 : 0) - s.guests) * slow;
  for (let n = 0; n < w.nests.length; n++) {
    const vals = nestOf(w, n);
    const open = w.phase === "wheel" || w.phase === "judged" ? openShells(vals, w.year) : 0;
    for (let i = 0; i < vals.length; i++) {
      const want = here && i < open ? 1 : 0;
      s.gap[n][i] = lerp(s.gap[n][i] || 0, want, near);
      const src = w.nests[n][i];
      const hit = src.tree !== undefined && w.trees[src.tree][src.node].crack;
      s.crack[n][i] = lerp(s.crack[n][i] || 0, hit ? 1 : 0, calm ? 1 : ease(14, dt));
      s.pulse[n][i] = (s.pulse[n][i] || 0) * (1 - near * 0.6);
      if (s.pulse[n][i] < 0.01) s.pulse[n][i] = 0;
    }
    // Two nests before winter: each queen who is out stays out and waits for the other.
    const long = k.kind === "share" ? vals.reduce((a, b) => a * b, 1) : 0;
    const out = vals.length && (long ? w.year >= long : open === vals.length && here);
    s.queen[n] = calm ? (out ? 1 : 0) : clamp01(s.queen[n] + (out ? dt * 0.95 : -dt * 3.2));
  }
  const speed = dt > 0 ? Math.abs(w.year + w.turn - s.lastYear) / dt : 0;
  s.flow += (Math.min(20, speed) - s.flow) * ease(4, dt || 0.016);
  s.lastYear = w.year + w.turn;
  s.faded = lerp(s.faded, w.trees.length && w.phase !== "set" && w.phase !== "frost" ? 1 : 0, slow);
  s.wheel.step(0, dt);
  const last = w.level === LEVELS.length - 1 && w.phase === "judged" && w.ok;
  if (!last) s.finaleAt = -9;
  else if (s.finaleAt < 0) s.finaleAt = v.t;
}

// ---------- the last night ----------
/** How far the closing scene has come, in seconds; under reduced motion it is simply there. */
const closing = (s, t) => (s.finaleAt < 0 ? 0 : motion.calm ? 9 : Math.max(0, t - s.finaleAt - 2));
/** The wood grows darker, so that what lights up can be seen. */
function dusk(ctx, l, s, t) {
  const u = clamp01(closing(s, t) / 1.2);
  if (!u) return;
  const g = ctx.createLinearGradient(0, 0, 0, l.ground + 40);
  g.addColorStop(0, `rgba(4,24,30,${0.5 * u})`);
  g.addColorStop(0.75, `rgba(4,24,30,${0.38 * u})`);
  g.addColorStop(1, "rgba(4,24,30,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, l.W, l.ground + 40);
}
/** Moonflowers open along the whole bough, the third group joins in, and lights rise from the grass. */
function finale(ctx, l, s, t) {
  const at = closing(s, t);
  if (!at) return;
  const n = l.wide ? 7 : 5;
  for (let i = 0; i < n; i++) {
    const a = clamp01((at - 0.4 - i * 0.42) / 0.7);
    if (!a) continue;
    const x = lerp(l.x0 + 34, l.x1 - 6, i / (n - 1));
    flower(ctx, x, boughY(l, x) + 10, a, t, (0.62 + (i % 2) * 0.16) * outBack(a, 1.2));
  }
  const b = clamp01((at - 1.6) / 0.8);
  if (b > 0.03) {
    const x = l.x0 + (l.wide ? 66 : 48);
    const y = lerp(l.ground + 26, l.ground + 8, b);
    if (!motion.low) glow(ctx, x, y - 26, 70, "rgba(255,222,140,.6)", 0.5 * b);
    crowd(ctx, 2, x, y, l.wide ? 5 : 4, b, t, true, l.wide ? 0.9 : 0.86);
    notes(ctx, 2, x, y, t, b);
  }
  if (motion.low) return;
  const many = l.wide ? 16 : 11;
  for (let i = 0; i < many; i++) {
    const q = motion.calm ? ((i * 0.37) % 1) * 0.8 + 0.1 : (at * 0.09 + i * 0.373) % 1;
    const k = Math.sin(q * Math.PI) * clamp01(at - 1);
    glow(ctx, l.x0 + ((i * 83) % (l.x1 - l.x0)) + Math.sin(q * 9 + i) * 16, lerp(l.ground - 4, l.bough + 30, q), 8 + (i % 3) * 3, "rgba(255,236,150,.95)", k);
  }
}

// ---------- the bough and its years ----------
function years(ctx, w, l, s, t, fs) {
  const k = task(w);
  const list = sleepsOf(w);
  const n = Math.min(w.far, w.year);
  const total = boughYears(w);
  const gap = (l.x1 - l.x0) / total;
  ctx.lineCap = "round";
  if (w.phase !== "set" && w.phase !== "frost") {
    // One path for each kind of notch, however long the bough.
    for (const ten of [false, true]) {
      ctx.strokeStyle = ten ? "#fff1c4" : "rgba(255,240,200,.75)";
      ctx.lineWidth = ten ? 3 : 1.7;
      ctx.beginPath();
      for (let y = 1; y <= n; y++) {
        const five = y % 5 === 0;
        if ((y % 10 === 0) !== ten || (gap < 4 && !five) || (gap < 1 && y % 50)) continue;
        const x = yearX(l, w, y);
        const by = boughY(l, x) + 4;
        const h = ten ? 5 : five ? 4 : 2.5;
        ctx.moveTo(x, by - h);
        ctx.lineTo(x, by + h);
      }
      ctx.stroke();
    }
    const shells = w.nests.length && k.kind !== "queen" && k.kind !== "share" ? nestOf(w) : null;
    const size = Math.max(0.45, Math.min(1, gap / 11));
    const row = (i, x, sprite) => {
      const by = boughY(l, x);
      const r = relic(sprite);
      ctx.drawImage(r.img, x - 7.5 * size, by + 15 + i * 19, 15 * size, 19 * size);
    };
    list.forEach((sl, i) => {
      for (let y = sl; sl > 0 && y <= n; y += sl) if (awakeAt(k, sl, y)) row(i, yearX(l, w, y), i);
    });
    if (k.owl)
      for (let y = k.owl; y <= n; y += k.owl) {
        // A feather for every visit.
        const x = yearX(l, w, y);
        const by = boughY(l, x) + 44;
        ctx.strokeStyle = "#f0dcae";
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(x - 3, by - 6);
        ctx.quadraticCurveTo(x + 4, by, x + 2, by + 8);
        ctx.stroke();
      }
    if (shells)
      for (let y = shells[0]; y <= n; y += shells[0]) {
        const open = openShells(shells, y);
        const x = yearX(l, w, y);
        for (let i = 0; i < Math.min(open, 5); i++) {
          ctx.fillStyle = "#14231f";
          ctx.beginPath();
          ctx.arc(x, boughY(l, x) + 24 + i * 16, 7.6 * size, 0, TAU);
          ctx.fill();
          ctx.fillStyle = toneOf(shells[i]);
          ctx.beginPath();
          ctx.arc(x, boughY(l, x) + 24 + i * 16, 6 * size, 0, TAU);
          ctx.fill();
        }
      }
  }
  const at = w.year + w.turn;
  if (at > 0 && w.phase !== "set" && !motion.low) {
    const x = yearX(l, w, Math.min(at, total));
    pool(ctx, x, boughY(l, x) + 6, 46, "rgba(255,240,190,.7)", 0.6, 0.55);
  }
  void t;
  void fs;
}

// ---------- factor trees ----------
function trees(ctx, w, l, s, v, dt, t) {
  const spots = treeSpots(w, l, v.spots);
  const f = s.faded;
  const drag = v.drag?.what === "pod" && v.drag.moved ? v.drag : null;
  ctx.save();
  if (f > 0.01) {
    // Once the nest is shut the tree steps back: smaller, paler, part of the wood.
    ctx.globalAlpha = 1 - 0.9 * f;
    ctx.translate(l.mid, l.ground);
    ctx.scale(1 - 0.12 * f, 1 - 0.12 * f);
    ctx.translate(-l.mid, -l.ground);
  }
  if (f < 0.97)
    for (let ti = 0; ti < w.trees.length; ti++) {
      const tree = w.trees[ti];
      const pods = (s.pods[ti] ||= []);
      const k = motion.calm || dt === 0 ? 1 : ease(10, dt);
      for (let i = 0; i < tree.length; i++) {
        const spot = spots[ti][i];
        const p = (pods[i] ||= { x: spot.x, y: spot.y, vx: 0, vy: 0 });
        p.x += (spot.x - p.x) * k;
        p.y += (spot.y - p.y) * k;
      }
      // Stems first, then what hangs on them.
      const top = pods[0];
      ctx.lineCap = "round";
      for (const [tone, wide] of [["#22301f", 6.4], ["#7d9a56", 3.6]]) {
        ctx.strokeStyle = tone;
        ctx.lineWidth = wide;
        ctx.beginPath();
        ctx.moveTo(top.x, boughY(l, top.x) + 6);
        ctx.lineTo(top.x, top.y);
        for (let i = 0; i < tree.length; i++) {
          if (!tree[i].kids) continue;
          for (const c of tree[i].kids) {
            const [a, b] = [pods[i], pods[c]];
            ctx.moveTo(a.x, a.y + 8);
            ctx.bezierCurveTo(a.x, a.y + 30, b.x, a.y + 14, b.x, b.y - 14);
          }
        }
        ctx.stroke();
      }
      const spill = t - s.spillAt < 0.7 && s.spill?.tree === ti ? s.spill.node : -1;
      for (let i = 0; i < tree.length; i++) {
        const p = tree[i];
        const { x, y } = pods[i];
        if (p.kids) {
          pod(ctx, x, y, String(p.v), { old: true, scale: 0.78, px: v.px });
          continue;
        }
        if (p.nest >= 0) {
          // An empty stem where the pod hung.
          ctx.fillStyle = "#7d9a56";
          ctx.beginPath();
          ctx.arc(x, y - 12, 4, 0, TAU);
          ctx.fill();
          continue;
        }
        if (drag && drag.tree === ti && drag.node === i) continue;
        const on = w.phase === "set" && v.picked?.tree === ti && v.picked.node === i;
        const sway = motion.calm ? 0 : Math.sin(t * 1.3 + i * 1.7 + ti) * 0.05;
        const shake = spill === i && !motion.calm ? Math.sin(t * 60) * 0.2 * (1 - (t - s.spillAt) / 0.7) : 0;
        pod(ctx, x, y, String(p.v), { on, ring: v.ring && v.ring.tree === ti && v.ring.node === i, rot: sway + shake, px: v.px });
      }
      if (task(w).kind === "queen") crowd(ctx, ti, pods[0].x - 44, pods[0].y + 14, 1, 1, t, false, 0.8);
    }
  ctx.restore();
  // What a false split leaves on the ground.
  const a = t - s.spillAt;
  if (s.spill && a < 3.4) {
    const q = s.spill;
    if (q.dust) {
      if (!motion.low) for (let i = 0; i < 9; i++) glow(ctx, q.x + Math.sin(i * 2.1) * 20 * Math.min(1, a), q.y + a * 40 + (i % 3) * 7, 9, "rgba(240,232,200,.8)", Math.max(0, 0.7 - a * 0.4));
    } else
      for (let i = 0; i < q.n; i++) {
        const u = motion.calm ? 1 : clamp01((a - i * 0.02) / 0.75);
        const fall = u * u;
        const hop = u >= 1 ? 0 : 0;
        const x = q.x + (i - (q.n - 1) / 2) * 9 * Math.min(1, a * 1.6);
        ctx.globalAlpha = Math.min(1, (3.4 - a) * 2);
        putAt(ctx, seed(), x, lerp(q.y + 12, l.ground - 5 - (i % 2) * 5, fall) - hop, 1, 1, u * (i % 2 ? 2 : -2));
      }
    ctx.globalAlpha = 1;
  }
}

// ---------- underground ----------
function burrow(ctx, w, l, s, v, t, fs) {
  const k = task(w);
  const n = rooms(w);
  if (w.nests.length) {
    const frost = w.phase === "frost" ? clamp01(w.t / (FROST * 0.55)) : t - s.holdsAt < 1.4 ? 1 - (t - s.holdsAt) / 1.4 : w.phase === "judged" && w.last?.key === "noSeam" ? 1 - 0.72 * clamp01((t - s.judgedAt - 0.3) / 0.8) : 0;
    for (let i = 0; i < w.nests.length; i++) {
      const x = roomX(l, n, i);
      const vals = nestOf(w, i);
      const on = w.phase === "wheel" || w.phase === "judged";
      const shake = w.phase === "judged" && !w.ok && t - s.judgedAt < 0.5 && !motion.calm ? Math.sin(t * 70) * 3 * (1 - (t - s.judgedAt) / 0.5) : 0;
      const up = s.queen[i];
      const cracked = s.crack[i].some((c) => c > 0.4);
      if (vals.length) {
        const c = on ? counts(vals, w.year) : EMPTY;
        s.view ||= { crack: null, pulse: null };
        s.view.crack = s.crack[i];
        s.view.pulse = s.pulse[i];
        drawNest(ctx, l, x + shake, l.burrow, vals, c, s.gap[i], s.view);
      } else {
        ctx.strokeStyle = "rgba(255,226,160,.6)";
        ctx.lineWidth = 2.4;
        ctx.setLineDash([9, 7]);
        ctx.beginPath();
        ctx.arc(x, l.burrow, nestR(l) * 0.74, 0, TAU);
        ctx.stroke();
        ctx.setLineDash(SOLID);
      }
      if (up < 0.12) queenIn(ctx, x + shake, l.burrow, l.core - 2, t, cracked ? "glare" : w.phase === "judged" && !w.ok ? "glare" : "sleep");
      if (vals.length) nestNumbers(ctx, l, x + shake, l.burrow, vals, Math.max(fs * 0.98, 15));
      if (k.kind === "share") sign(ctx, v.limit(k.limit), x, l.ground - fs * 0.1, fs);
      if (frost > 0) {
        // Frost creeps in from the rim and tries every seam.
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, l.burrow, nestR(l) + 12, 0, TAU);
        if (w.phase === "frost") ctx.arc(x, l.burrow, Math.max(0.1, (nestR(l) + 12) * (1 - frost)), 0, TAU, true);
        ctx.clip("evenodd");
        ctx.globalAlpha = 0.85 * (w.phase === "frost" ? 1 : frost);
        const size = (nestR(l) + 12) / 62;
        for (let q = 0; q < 3; q++) putAt(ctx, crystals(q), x + Math.cos(q * 2.1 + 0.4) * 34 * size, l.burrow + Math.sin(q * 2.1 + 0.4) * 30 * size, size * 0.82, size * 0.82, q);
        ctx.restore();
      }
    }
    return;
  }
  if (k.kind === "short") return stacks(ctx, w, l, s, v, t, fs);
  const list = sleepsOf(w);
  const own = v.own;
  const hw = Math.min(roomHalf(l, n) * 0.66, 78);
  const first = k.kind === "partner" ? 1 : 0;
  for (let i = 0; i < n; i++) {
    const mine = k.kind !== "feast" && i >= first;
    const typed = mine && w.phase === "set" ? Number(own[i - first]) || 0 : 0;
    const years = mine && w.phase === "set" ? typed : list[i] || 0;
    const x = roomX(l, n, i);
    const y = l.burrow - (k.pots ? 17 : 8);
    const on = mine && w.phase === "set" && s.sel === i - first && v.mode === "play";
    if (on) {
      ctx.strokeStyle = "rgba(255,236,178,.85)";
      ctx.lineWidth = 2.4;
      ctx.setLineDash([10, 7]);
      rr(ctx, x - roomHalf(l, n) + 7, l.burrow - l.half + 6, roomHalf(l, n) * 2 - 14, l.half * 2 - 12, 26);
      ctx.stroke();
      ctx.setLineDash(SOLID);
    }
    husk(ctx, i, x - hw * 0.14, y, hw, Math.min(l.half * 0.42, 36), years, s.up[i], t, { size: l.wide ? 1 : 0.95, chosen: w.phase !== "set" || !mine });
    if (k.pots) pots(ctx, x, l.burrow + l.half - 13, k.pots, years ? eaten(k, years, w.year) : 0, roomHalf(l, n) * 1.8);
    else sign(ctx, years ? `${years} ${v.words.years}` : "?", x, l.burrow + l.half - fs * 1.5, fs, ["#e07a55", "#4fc6bd", "#f2c15b"][i]);
    if (k.pots && years) sign(ctx, `${years} ${v.words.years}`, x + roomHalf(l, n) * 0.4, l.burrow - l.half + fs, fs, "#e07a55");
  }
}
const EMPTY = [];
const SOLID = [];

/** Equal shells slid together: one stack for each prime, and the small number the student writes. */
function stacks(ctx, w, l, s, v, t, fs) {
  const k = task(w);
  const n = k.want.length;
  const wide = Math.min(94, roomHalf(l, n) * 1.7 - 72);
  const tall = Math.max(v.px + 4, Math.min(19, (l.half * 1.7) / 6));
  const base = l.burrow + l.half - 22;
  const done = w.phase === "judged";
  for (let i = 0; i < n; i++) {
    const [p, e] = k.want[i];
    const x = roomX(l, n, i) - (l.wide ? 28 : 26);
    const typed = done ? w.v[i] : 0;
    const rows = Math.max(e, Math.min(typed, 7));
    for (let j = 0; j < rows; j++) {
      const y = base - j * tall;
      const real = j < e;
      const spare = done && j >= typed;
      rr(ctx, x - wide / 2, y - tall + 3, wide, tall - 3, tall * 0.42);
      if (real) {
        ctx.fillStyle = toneOf(p);
        ctx.fill();
        ctx.strokeStyle = spare ? "#fff" : "rgba(20,30,20,.7)";
        ctx.lineWidth = spare ? 3 : 1.6;
        ctx.stroke();
        ctx.fillStyle = "rgba(255,252,232,.5)";
        rr(ctx, x - wide / 2 + 6, y - tall + 5, wide - 12, 2.6, 1.3);
        ctx.fill();
        ctx.fillStyle = "#1c1408";
        ctx.font = `800 ${Math.max(v.px, Math.min(tall * 0.86, 17))}px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(p), x, y - tall / 2 + 2);
      } else {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = "#ffc39f";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash(SOLID);
      }
    }
    const text = v.own[i] || (done ? String(w.v[i]) : "");
    const big = l.wide ? 34 : 38;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = done && w.ok ? "#ffe9a8" : "#fff3d2";
    ctx.font = `800 ${big}px ${FONT}`;
    ctx.fillText(String(p), x + wide / 2 + 10, base);
    rr(ctx, x + wide / 2 + 10 + big * 0.62, base - big * 1.12, big * 0.66, big * 0.66, 6);
    ctx.fillStyle = "rgba(12,30,26,.8)";
    ctx.fill();
    ctx.strokeStyle = s.sel === i && !done ? "#ffe9b0" : "rgba(255,226,160,.55)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#ffe9a8";
    ctx.font = `800 ${big * 0.56}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(text, x + wide / 2 + 10 + big * 0.95, base - big * 0.6);
  }
  void t;
  void fs;
}

// ---------- the wheel ----------
function wheel(ctx, w, l, s, v, fs) {
  const y = s.forest.year(l);
  const at = w.year + w.turn;
  const step = YEAR / l.R;
  const slack = (s.wheel.x / 1000) * 3;
  const cy = l.rim + l.R;
  const reach = Math.min(0.95, Math.asin(Math.min(0.96, (l.wide ? l.W * 0.62 : l.W * 0.56) / l.R)));
  const from = Math.ceil(at - reach / step - 1);
  const to = Math.floor(at + reach / step);
  setLevelView(false);
  for (let i = from; i <= to; i++) {
    // The bright year notch under the pointer is the year that is now.
    const a = (i - at) * step + slack;
    if (Math.cos(a) * l.R < l.R - (l.H - l.rim) - 4) continue;
    ctx.save();
    ctx.translate(l.mid, cy);
    ctx.rotate(a);
    ctx.drawImage(y.img, -1.5, -l.R - 2, y.w, y.h);
    ctx.restore();
  }
  // The pointer and the year.
  const big = l.wide ? 25 : 27;
  const text = `${v.words.year} ${w.year}`;
  ctx.font = `800 ${big}px ${FONT}`;
  const wide = Math.max(118, ctx.measureText(text).width + 34);
  const top = l.rim + (l.wide ? 35 : 39);
  ctx.fillStyle = "#f0c566";
  ctx.strokeStyle = "#3a2509";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(l.mid - 11, l.rim - 13);
  ctx.lineTo(l.mid + 11, l.rim - 13);
  ctx.lineTo(l.mid, l.rim + 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#132e29";
  rr(ctx, l.mid - wide / 2, top, wide, big * 1.36, 10);
  ctx.fill();
  ctx.strokeStyle = "#e0b45a";
  ctx.stroke();
  ctx.fillStyle = "#fff3d2";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, l.mid, top + big * 0.72);
  if (w.phase === "wheel" && w.hold === 0 && w.year < w.end) {
    // Which way the years go.
    const nudge = motion.calm ? 0 : Math.sin(v.t * 3.4) * 5;
    ctx.fillStyle = "#ffe9a8";
    for (const d of [0, 15]) {
      ctx.beginPath();
      ctx.moveTo(l.mid + wide / 2 + 16 + d + nudge, top + 7);
      ctx.lineTo(l.mid + wide / 2 + 27 + d + nudge, top + big * 0.68);
      ctx.lineTo(l.mid + wide / 2 + 16 + d + nudge, top + big * 1.36 - 7);
      ctx.fill();
    }
  }
  void fs;
}

// ---------- the seasons ----------
const near1 = (u, at, wide) => Math.max(0, 1 - Math.abs(u - at) / wide);
function seasons(ctx, w, l, s, v, t) {
  const f = s.forest;
  // While the student thinks, paint the seasons to come, one a frame, so the first turn is smooth.
  if (w.phase === "set" && s.warm < 25) {
    if (s.warm < 3) f.crown(l, s.warm);
    else if (s.warm < 4) f.snow(l);
    else rehearse(s.warm - 4);
    s.warm++;
  }
  // At rest it is always the summer of the year; years that rush by blur into one mild season.
  const k = motion.calm ? 0 : clamp01(1.15 - s.flow / 5);
  const u = w.turn;
  const fall = near1(u, 0.3, 0.24) * k;
  const cold = near1(u, 0.55, 0.2) * k;
  const spring = near1(u, 0.8, 0.2) * k;
  const green = 1 - clamp01(fall + cold * 1.2 + spring);
  if (green > 0.02) {
    ctx.globalAlpha = green;
    slab(ctx, f.crown(l, 0), 0, 0);
  }
  if (fall > 0.02) {
    ctx.globalAlpha = Math.min(1, fall * 1.6);
    slab(ctx, f.crown(l, 1), 0, 0);
  }
  if (spring > 0.02) {
    ctx.globalAlpha = Math.min(1, spring * 1.6);
    slab(ctx, f.crown(l, 2), 0, 0);
  }
  const frost = w.phase === "frost" ? clamp01(w.t / 60) : 0;
  const white = Math.max(cold, frost);
  if (white > 0.02) {
    ctx.globalAlpha = Math.min(1, white * 1.3);
    slab(ctx, f.snow(l), 0, 0);
  }
  ctx.globalAlpha = 1;
  if (motion.low || motion.calm) return;
  if (fall > 0.05)
    for (let i = 0; i < 12; i++) {
      const q = (u * 3.2 + i * 0.137) % 1;
      ctx.globalAlpha = fall;
      putAt(ctx, f.leaf(LEAVES[i % 4]), l.x0 + ((i * 97) % (l.x1 - l.x0)) + Math.sin(q * 7 + i) * 26, lerp(l.bough - 40, l.ground, q), 1, 1, q * 6 + i);
    }
  if (white > 0.05) {
    ctx.fillStyle = "#f4f8ec";
    for (let i = 0; i < 26; i++) {
      const q = (t * 0.22 + u * 2 + i * 0.079) % 1;
      ctx.globalAlpha = white * 0.9;
      ctx.beginPath();
      ctx.arc(((i * 137) % l.scene) + Math.sin(q * 6 + i) * 14, q * l.ground, 1.6 + (i % 3) * 0.6, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  void v;
}

/** After a miss the leaves fly back up onto the branches. */
function rewound(ctx, l, s, t) {
  const a = (t - s.back_) / 0.9;
  if (a < 0 || a > 1 || motion.calm || motion.low) return;
  for (let i = 0; i < 16; i++) {
    const q = clamp01(a * 1.4 - (i % 5) * 0.08);
    ctx.globalAlpha = Math.sin(q * Math.PI);
    putAt(ctx, s.forest.leaf(LEAVES[i % 4]), l.x0 + ((i * 131) % (l.x1 - l.x0)) + Math.sin(q * 5 + i) * 30, lerp(l.ground, l.bough - 30, q), 1, 1, -q * 8 + i);
  }
  ctx.globalAlpha = 1;
}

/** @param {CanvasRenderingContext2D} ctx */
export function drawScene(ctx, w, t, l, v) {
  const s = v.stage;
  const k = task(w);
  const dt = Math.max(0, Math.min(0.05, t - s.last));
  s.last = t;
  v.t = t;
  v.own = v.draft;
  v.px = 14.2 / v.scale;
  const fs = Math.max(l.wide ? 15 : 18, 14.4 / v.scale);
  follow(s, w, l, v, dt);
  const n = rooms(w);

  slab(ctx, s.forest.scene(l, n, v.trees), 0, 0);
  seasons(ctx, w, l, s, v, t);
  dusk(ctx, l, s, t);
  if (w.phase !== "set" || !w.trees.length) years(ctx, w, l, s, t, fs);

  const list = sleepsOf(w);
  const endX = yearX(l, w, w.end || boughYears(w) / 1.06);
  const nowX = yearX(l, w, Math.min(Math.max(w.year, 0), boughYears(w)));
  // What waits for the year: flowers on the bough, a table under it.
  if (k.years)
    k.years.forEach((y, i) => {
      const x = yearX(l, w, y);
      const by = boughY(l, x) + 12;
      const drop = (l.wide ? 1 : 1.1) * (0.8 + s.bloom[i] * 0.55);
      flower(ctx, x, by + (w.phase === "set" ? 0 : list.length * 17), s.bloom[i], t, drop);
      sign(ctx, String(y), x, by + 78 + (w.phase === "set" ? 0 : list.length * 17), fs);
    });
  if (k.kind === "partner") sign(ctx, `${v.words.year} ${k.duet}`, yearX(l, w, k.duet) - 14, l.ground - 74, fs);
  const mood = w.phase === "judged" ? (w.ok ? "glad" : t - s.judgedAt > 1.6 ? "eat" : "sad") : "wait";
  const fed = k.kind === "feast" || k.kind === "open" || k.kind === "partner";
  const tx = l.wide ? l.x1 - 22 : l.x1 - 40;
  // On a phone the flowers need the end of the bough, so he waits beside the trunk.
  const tox = fed ? tx + (l.wide ? 72 : 60) : l.wide ? l.x1 + 32 : k.years ? l.x0 + 52 : l.x1 + 8;
  LOOK.x = s.owl > 0.3 && k.owl ? nowX : w.year ? nowX : l.mid;
  LOOK.y = w.year ? l.bough : l.burrow;
  if (fed) feast(ctx, tx, l.ground + 6, t, s.guests, mood === "glad" ? "glad" : "sad", w.last?.key === "noFeastLate" || w.last?.key === "noOpenLate", LOOK);
  toad(ctx, tox, l.ground + 7, t, mood, LOOK, l.wide ? 0.92 : 0.86);

  if (w.trees.length) trees(ctx, w, l, s, v, dt, t);
  burrow(ctx, w, l, s, v, t, fs);

  // Whoever is up climbs out of the ground and sits on the bough at this year.
  let up = 0;
  for (let i = 0; i < 3; i++) if (s.up[i] > 0.03) up++;
  let seat = 0;
  const each = l.wide ? 5 : 4;
  const size = l.wide ? 0.98 : 0.96;
  for (let i = 0; i < 3; i++) {
    const a = s.up[i];
    if (a <= 0.03) continue;
    const half = each * 11;
    const gx = Math.max(l.x0 + half * up, Math.min(l.x1 + 18 - half * up, nowX)) + (seat - (up - 1) / 2) * half * 2.06;
    seat++;
    const from = w.trees.length ? gx : roomX(l, n, Math.min(i, n - 1));
    const x = lerp(from, gx, clamp01(a * 1.25));
    const y = lerp(l.ground + 8, boughY(l, gx) - 2, motion.calm ? 1 : outBack(clamp01(a * 1.05), 0.9));
    const sing = a > 0.7 && !(w.phase === "judged" && k.kind === "hide" && !w.ok);
    if (!motion.low && sing) glow(ctx, x, y - 24, 56, "rgba(255,222,140,.7)", 0.6 * a);
    crowd(ctx, i, x, y, each, a, t, sing, size);
    if (sing && (w.phase === "judged" || s.flow < 4)) notes(ctx, i, x, y, t, a);
  }
  if (k.owl) {
    const set = w.phase === "set";
    const x = set ? l.x1 - 26 : Math.min(l.x1 - 6, nowX + 34);
    const swoop = w.phase === "judged" && !w.ok ? Math.sin(span(t, s.judgedAt + 0.2, s.judgedAt + 0.9) * Math.PI) * 40 : 0;
    LOOK.x = set ? roomX(l, 1, 0) : nowX - 30;
    LOOK.y = set ? l.burrow : l.bough;
    owl(ctx, x - swoop, boughY(l, x) + 4 + swoop * 0.3, s.owl, t, LOOK, l.wide ? 1 : 1.05);
    if (set) sign(ctx, v.owl(k.owl), x - 10, boughY(l, x) + 30, fs);
  }

  for (let i = 0; i < w.nests.length; i++) {
    const one = w.nests.length === 1;
    const top = one ? (l.bough + l.ground) / 2 - 2 : l.ground - 52;
    queenUp(ctx, roomX(l, n, i), l.burrow, top, s.queen[i], t, one ? (l.wide ? 0.82 : 0.86) : l.wide ? 0.6 : 0.5);
  }
  finale(ctx, l, s, t);
  rewound(ctx, l, s, t);
  wheel(ctx, w, l, s, v, fs);
  setLevelView(true);
  if (!motion.low) slab(ctx, s.forest.near(l), -26, l.H - (l.wide ? 206 : 150));
  if (v.drag?.what === "pod" && v.drag.moved) {
    const p = w.trees[v.drag.tree]?.[v.drag.node];
    if (p) pod(ctx, v.drag.x, v.drag.y - (l.wide ? 0 : 26), String(p.v), { on: true, scale: 1.18 });
  }
}
export { cutOf, POD };
