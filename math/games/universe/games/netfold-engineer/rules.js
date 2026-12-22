// NetFold Engineer — simulation rules. No DOM. Deterministic.
//
// Player action -> mathematics -> state change -> visible result:
//   finish a net -> it folds on its own hinges, tick by tick -> its faces meet
//   in a closed crate, or two faces land on the same side, or a side stays open.
//   cut 46 square units of paper for a 4 × 3 × 2 box (surface area 52) -> the
//   box is wrapped face by face -> the last 6 square units of the top stay bare.

import { stepBody } from "../../runtime/physics.js";
import { q } from "../../runtime/sim.js";
import { prismSA, prismV, pyramidSA } from "./geo3d.js";
import { FACES, FLOOR, LEVELS, startOf } from "./levels.js";
import { answerOf, foldVerdict, manyAnswers, oneSheet, opposite, orderFor, sheetOf } from "./math.js";

const JOB_TICKS = 150;
/** A miss shows something about the answer, so the customer sends a new order. */
export const REORDER_AFTER = 1;

export { answerOf, leastCardboard, oneSheet } from "./math.js";

export function currentRoom(w) {
  const px = w.p.x + w.p.w / 2;
  let best = w.rooms[0];
  for (const r of w.rooms) if (px >= r.x0) best = r;
  return best;
}

const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const whole = (n) => Number.isInteger(n) && n >= 1;
const inSteps = (n, step) => n > 0 && Math.abs(n / step - Math.round(n / step)) < 1e-9;

/** Can this be built at all? null, or the reason it is refused (never a miss). */
export function refusal(w, r, a) {
  if (r.kind === "net") {
    const c = a.cells || [];
    const [cols, rows] = sheetOf(r);
    const legal =
      c.length === FACES &&
      c.every(
        (p, i) =>
          p.every(Number.isInteger) &&
          p[0] >= 0 &&
          p[0] < cols &&
          p[1] >= 0 &&
          p[1] < rows &&
          !c.slice(0, i).some((s) => same(s, p)),
      ) &&
      startOf(w, r).every((s) => c.some((p) => same(s, p)));
    if (!legal) return "needSix";
    if (c.some((p) => r.holes?.some((h) => same(h, p)))) return "needNoHole";
    if (!oneSheet(c)) return "needJoined";
    // Before the fold the student commits: which square is the lid, and one more facing pair.
    const named = [a.lid, ...(a.pair ?? [])];
    const floor = startOf(w, r)[0];
    const fine =
      named.length === 3 &&
      named.every(
        (p, i) =>
          p &&
          c.some((q) => same(q, p)) &&
          !same(p, floor) &&
          !named.slice(0, i).some((q) => same(q, p)),
      );
    return fine ? null : "needPairs";
  }
  if (r.kind === "design" || r.kind === "paper")
    return a.dims?.length === 3 && a.dims.every(whole) && a.dims.every((n) => n <= 24)
      ? null
      : "needSides";
  if (r.kind === "shelf")
    return a.dims?.length === 3 && a.dims.every((n) => inSteps(n, r.step) && n <= 24)
      ? null
      : r.step === 1
        ? "needSides"
        : "needHalves";
  if (r.kind === "tent") {
    if (!(a.dims?.length === 2 && a.dims.every(whole) && a.dims[0] <= 24 && a.dims[1] <= 40))
      return "needTent";
    return 2 * a.dims[1] > a.dims[0] ? null : "needTip";
  }
  if (r.kind === "wrap" || r.kind === "netarea")
    return a.value > 0 && a.value <= 999 ? null : "needArea";
  if (r.kind === "edge")
    return inSteps(a.value, r.cube) && a.value <= 12 ? null : "needHeight";
  if (r.count && !(whole(a.cubes) && a.cubes <= 999)) return "needCount";
  if (!(a.value > 0 && a.value <= 999)) return "needVolume";
  if (r.count) return null;
  const cubes = a.value / r.cube ** 3;
  return Math.abs(cubes - Math.round(cubes)) < 1e-9 ? null : "needCubes";
}

const near = (a, b) => Math.abs(a - b) < 1e-9;

/** The site's misconception tag for a wrong number, only where the number shows it. */
function slipOf(r, v) {
  if (r.kind === "netarea" || (r.kind === "wrap" && r.solid === "prism")) {
    if (near(v, prismV(r.l, r.w, r.h)) || near(v, r.l * r.w + r.l * r.h + r.w * r.h))
      return "geom-surface-area-as-volume";
  } else if (r.kind === "wrap" && r.solid === "pyramid") {
    if (near(v, r.b * r.b + 4 * r.b * r.s)) return "geom-triangle-area-no-half";
  } else if (r.kind === "wrap" && r.solid === "roof") {
    if (near(v, 4 * r.b * r.s)) return "geom-triangle-area-no-half";
  } else if (r.kind === "wrap" && r.solid === "tri") {
    if (near(v, 2 * r.a * r.b + (r.a + r.b + r.c) * r.len)) return "geom-triangle-area-no-half";
    if (near(v, ((r.a * r.b) / 2) * r.len)) return "geom-surface-area-as-volume";
  } else if (r.kind === "wrap" && r.solid === "open") {
    if (near(v, prismV(r.l, r.w, r.h))) return "geom-surface-area-as-volume";
  } else if (r.kind === "fill" && !r.block && !r.core) {
    if (near(v, prismSA(r.l, r.w, r.h))) return "geom-surface-area-as-volume";
    if (near(v, r.l + r.w + r.h)) return "geom-volume-added-dimensions";
  } else if (r.kind === "edge") {
    if (near(v, r.vol - r.l - r.w)) return "geom-volume-added-dimensions";
  }
  return undefined;
}

/** A net: what the folding does first, then whether the named faces really face each other. */
function judgeNet(w, r, a) {
  const v = foldVerdict(a.cells);
  if (!v.ok) {
    if (v.why === "tear") return { ok: false, why: "tear", key: "netTear" };
    if (v.why === "gap") return { ok: false, why: "gap", key: "netGap" };
    return v.open > 1
      ? { ok: false, why: "overlap", key: "netOverlapMany", open: v.open }
      : { ok: false, why: "overlap", key: "netOverlap", open: 1 };
  }
  if (!opposite(a.cells, v.centre, startOf(w, r)[0], a.lid)) return { ok: false, why: "lid", key: "netLid" };
  if (!opposite(a.cells, v.centre, a.pair[0], a.pair[1])) return { ok: false, why: "pair", key: "netPair" };
  return { ok: true, key: "netOk" };
}

function judge(w, r, a) {
  if (r.kind === "net") return judgeNet(w, r, a);
  if (r.kind === "design" || r.kind === "shelf") {
    const want = r.kind === "design" ? r.cubes : r.vol;
    const holds = prismV(...a.dims);
    if (!near(holds, want)) return { ok: false, key: holds < want ? "designSmall" : "designBig" };
    if (r.kind === "shelf") {
      const ok = a.dims.every((n) => n <= r.max);
      return { ok, key: ok ? "shelfOk" : "shelfTall" };
    }
    const ok = prismSA(...a.dims) === answerOf(r);
    return { ok, key: ok ? "designOk" : "designMore" };
  }
  if (r.kind === "paper" || r.kind === "tent") {
    const area = r.kind === "paper" ? prismSA(...a.dims) : pyramidSA(...a.dims);
    const ok = area === r.area;
    let misconception;
    if (!ok && r.kind === "paper" && prismV(...a.dims) === r.area)
      misconception = "geom-surface-area-as-volume";
    // Paper is fixed here: too big a solid runs out of it, too small leaves a flap.
    return { ok, key: ok ? "paperOk" : area > r.area ? "paperShort" : "paperOver", misconception };
  }
  const right = answerOf(r);
  const v = a.value;
  if (r.count) {
    const cubes = right / r.cube ** 3;
    if (a.cubes !== cubes) return { ok: false, key: a.cubes < cubes ? "fillShort" : "fillOver" };
    return { ok: near(v, right), key: near(v, right) ? "fillOk" : v < right ? "countLow" : "countHigh" };
  }
  const ok = near(v, right);
  const misconception = ok ? undefined : slipOf(r, v);
  if (r.kind === "wrap" || r.kind === "netarea")
    return { ok, key: ok ? "wrapOk" : v < right ? "wrapShort" : "wrapOver", misconception };
  if (r.kind === "edge")
    return { ok, key: ok ? "edgeOk" : v < right ? "edgeShort" : "edgeTall", misconception };
  return { ok, key: ok ? "fillOk" : v < right ? "fillShort" : "fillOver", misconception };
}

export const mechanicOf = (r) =>
  r.kind === "net"
    ? "net-topology"
    : r.kind === "wrap" || r.kind === "netarea"
      ? "surface-area"
      : r.kind === "fill" || r.kind === "edge"
        ? "volume"
        : "optimize-material";

/** Saves from before rooms carried their lesson. */
export const lessonOf = (r) =>
  r.lesson ??
  (r.kind === "net"
    ? "5-6"
    : r.kind === "wrap"
      ? r.solid === "pyramid"
        ? "5-8"
        : "5-7"
      : r.kind === "fill"
        ? r.cube < 1
          ? "5-10"
          : "5-5"
        : "5-7");

/** A solution reduced to what makes it different from another one. */
export function solutionKey(job) {
  if (job.cells) {
    const mx = Math.min(...job.cells.map((c) => c[0]));
    const my = Math.min(...job.cells.map((c) => c[1]));
    return job.cells
      .map((c) => (c[1] - my) * 10 + (c[0] - mx))
      .sort((a, b) => a - b)
      .join(".");
  }
  return job.dims.length === 2 ? job.dims.join(".") : [...job.dims].sort((a, b) => a - b).join(".");
}

function stepJobs(w, ev) {
  for (const r of w.rooms) {
    const j = r.job;
    if (!j || j.t >= JOB_TICKS) continue;
    j.t++;
    j.k = q(Math.min(1, j.t / (JOB_TICKS - 30)));
    if (j.t !== JOB_TICKS) continue;
    const res = j.result;
    ev.push({
      type: "outcome",
      room: r.i,
      ok: res.ok,
      key: res.key,
      // Only what the student already knows: never the answer or how far off.
      vars: r.kind === "design" ? { cubes: r.cubes } : res.open > 1 ? { n: res.open } : {},
      mechanic: mechanicOf(r),
      lesson: lessonOf(r),
      misconception: res.misconception,
      detail: { cells: j.cells, lid: j.lid, pair: j.pair, dims: j.dims, value: j.value, cubes: j.cubes },
    });
    if (!res.ok) {
      r.misses = (r.misses || 0) + 1;
      continue;
    }
    if (manyAnswers(r)) {
      r.found ||= [];
      const key = solutionKey(j);
      if (!r.found.some((f) => f.key === key))
        r.found.push({ key, cells: j.cells, dims: j.dims });
    }
    if (!r.done) {
      r.done = 1;
      w.solids[r.gate].open = 1;
      ev.push({ type: "solved", room: r.i });
    } else ev.push({ type: "another", room: r.i, count: r.found?.length ?? 1 });
  }
}

function step(w, mask, prevMask, ev) {
  stepJobs(w, ev);
  const p = w.p;
  stepBody(p, w.solids, mask, prevMask, ev);
  if (p.x < 0) p.x = 0;
  if (p.x > w.w - p.w) p.x = w.w - p.w;
  for (const c of w.checkpoints)
    if (!c.hit && Math.abs(p.x + p.w / 2 - c.x) < 40) {
      c.hit = 1;
      ev.push({ type: "checkpoint", id: c.id });
    }
  const e = w.exit;
  if (!w.done && w.rooms.every((r) => r.done) && p.x + p.w > e.x && p.x < e.x + e.w) {
    w.done = 1;
    ev.push({ type: "complete" });
  }
}

/** True when a bench's order is used up: it was missed and the work has played out. */
export const canReorder = (r) =>
  !r.done && (r.misses || 0) >= REORDER_AFTER && (!r.job || r.job.t >= JOB_TICKS);

function apply(w, a, ev) {
  const r = a.room !== undefined ? w.rooms[a.room] : null;
  switch (a.type) {
    case "build": {
      if ((r.done && !manyAnswers(r)) || (r.job && r.job.t < JOB_TICKS)) return;
      const no = refusal(w, r, a);
      if (no) {
        ev.push({ type: "refuse", key: no });
        return;
      }
      r.tries++;
      r.job = {
        t: 0,
        k: 0,
        cells: a.cells ?? null,
        lid: a.lid ?? null,
        pair: a.pair ?? null,
        dims: a.dims ?? null,
        value: a.value ?? null,
        cubes: a.cubes ?? null,
        result: judge(w, r, a),
      };
      ev.push({ type: "build", room: r.i, kind: r.kind });
      return;
    }
    case "reorder": {
      // With `n`, the save says how many orders were used; without it, a miss moves on by one.
      const n = a.n ?? (canReorder(r) ? (r.order || 0) + 1 : 0);
      if (r.done || (r.job && r.job.t < JOB_TICKS) || n <= (r.order || 0)) return;
      delete r.h;
      Object.assign(r, orderFor(LEVELS[w.level].rooms, w.level, w.run || 0, r.i, n), {
        job: null,
        misses: 0,
        order: n,
        tries: 0,
      });
      ev.push({ type: "reorder", room: r.i });
      return;
    }
    case "travel":
      w.p.x = a.x - w.p.w / 2;
      w.p.y = FLOOR - w.p.h;
      w.p.vx = w.p.vy = 0;
      return;
  }
}

export const rules = { step, apply };
export { JOB_TICKS };
