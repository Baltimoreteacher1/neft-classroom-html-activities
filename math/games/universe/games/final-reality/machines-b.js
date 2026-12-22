// The Final Reality — the machines of units 6 to 9: two trains of x, a star plate that folds,
// a beam with sealed jars, and a rail over a grid. Same four answers as machines-a.js.

import { C, disc, hollow, INK, knob, line, part, rr, sign, solid, words } from "./kit.js";
import { answer, folded, mine, num, rows, train, X_HIGH } from "./math.js";

const spot = (out, i, x, y, s = 46) => {
  const o = (out[i] ||= { id: "", x: 0, y: 0, w: 0, h: 0 });
  o.x = x - s / 2;
  o.y = y - s / 2;
  o.w = o.h = s;
  return out;
};
const lerp = (a, b, u) => a + (b - a) * u;

// ---------- unit 6: two trains ----------
const TX = 122;
const TW = 464;
const RY = 272;
const BY = 356;
const ROD = 47;
const BEAD = 17.6;
/** The cars of the train that is there, as [rods, beads, sack?]. */
const cars = { k: null, list: [] };
function carsOf(k) {
  if (cars.k !== k) {
    cars.k = k;
    cars.list = k.kind === "packs" ? Array.from({ length: k.k }, () => [1, k.c, 1]) : k.kind === "split" ? [[k.A, k.B, 0]] : k.parts.map(([a, b]) => [a, b, 0]);
  }
  return cars.list;
}
function rod(ctx, x, y, w, h, label) {
  solid(ctx, x + 0.8, y, Math.max(3, w - 1.6), h, 6, "#e6805f", "rgba(255,238,214,.75)", 2);
  if (label && w > 15) words(ctx, "x", x + w / 2, y + h / 2 + 1, Math.min(25, w * 0.8), "#4d1a0c", "center", null);
}
function car(ctx, x, y, a, b, xl, sc, sack) {
  const w = (a * xl + b) * sc;
  if (sack && w) solid(ctx, x + 0.5, y - 9, w - 1, 62, 9, "#f6dca4", null, 2.4);
  let at = x;
  for (let i = 0; i < a; i++, at += xl * sc) rod(ctx, at, y, xl * sc, 44, true);
  for (let i = 0; i < b; i++, at += sc) solid(ctx, at + 0.6, y + 10, sc - 1.2, 24, Math.min(5, sc / 3), "#46b3a6", null, sc > 9 ? 1.8 : 1.1);
  return w;
}
export const trains = {
  spots(_k, v, out) {
    spot(out, 0, TX + 26 + v[0] * ROD, RY + 26);
    return spot(out, 1, TX + 26 + v[1] * BEAD, BY + 12);
  },
  pull: (_k, _v, i, x) => (x - TX - 26) / (i ? BEAD : ROD),
  labels: (k, say) => ({ here: say(k.kind === "packs" ? "lPacks" : "lTrain", { n: k.k }), each: k.kind === "split" ? say("lEach", { n: k.k }) : say("lYours") }),
  draw(ctx, k, v, p, L) {
    const [A, B] = train(k);
    const [a, b] = mine(k, v);
    // x grows from 1 to 5 while we watch. A true match keeps breathing and stays together;
    // a miss stops at the x where it shows most.
    const grow = part(p, 0.95, 1.6);
    const xl = p.set ? 2.4 : lerp(1, p.j.ok ? X_HIGH : p.j.vars.x, grow) - (p.calm || p.t < 2.4 || !p.j.ok ? 0 : (1 - Math.cos((p.t - 2.4) * 1.2)) * 2);
    const sc = p.set ? Math.min(24, TW / (A * 2.4 + B)) : Math.min(30, TW / Math.max(A * X_HIGH + B, a * X_HIGH + b));
    const y1 = 86;
    const y2 = 176;
    solid(ctx, TX - 10, y1 + 46, TW + 20, 9, 3, C.wood);
    solid(ctx, TX - 10, y2 + 46, TW + 20, 9, 3, C.wood);
    words(ctx, L.here, TX, y1 - 34, 20, INK, "left");
    let at = TX;
    for (const [r, n, sack] of carsOf(k)) at += car(ctx, at, y1, r, n, xl, sc, sack);
    const end1 = at;
    if (p.set) {
      hollow(ctx, TX, y2, TW - 4, 44, "rgba(22,50,74,.45)");
      words(ctx, L.each, TX + TW / 2, y2 + 23, 21);
      // Two racks to load from.
      for (let i = 0; i < 2; i++) {
        const y = i ? BY : RY;
        solid(ctx, TX - 10, y + (i ? 28 : 50), TW + 20, 11, 4, C.gold, C.goldLt);
      }
      for (let i = 0; i < v[0]; i++) rod(ctx, TX + i * ROD + 3, RY, ROD - 9, 50, true);
      for (let i = 0; i < v[1]; i++) solid(ctx, TX + i * BEAD + 1, BY + 2, BEAD - 2.4, 26, 5, "#46b3a6", "rgba(236,255,248,.6)", 1.8);
      sign(ctx, `${v[0]} x`, Math.min(TX + TW - 20, TX + 80 + v[0] * ROD), RY + 24, 23, C.goldLt);
      sign(ctx, String(v[1]), Math.min(TX + TW - 10, TX + 72 + v[1] * BEAD), BY + 12, 23, C.goldLt);
      knob(ctx, TX + 26 + v[0] * ROD, RY + 26, "x", p, 0);
      knob(ctx, TX + 26 + v[1] * BEAD, BY + 12, "x", p, 1);
      return;
    }
    at = TX;
    if (k.kind === "split") for (let i = 0; i < k.k; i++) at += car(ctx, at, y2, v[0], v[1], xl, sc, 1);
    else at += car(ctx, at, y2, a, b, xl, sc, 0);
    // Where each train ends.
    const good = p.j.ok;
    line(ctx, end1, y1 - 18, end1, y2 + 62, good ? C.ok : INK, 3);
    if (Math.abs(at - end1) > 1) {
      line(ctx, at, y2 - 14, at, y2 + 62, C.bad, 3);
      line(ctx, end1, y2 + 66, at, y2 + 66, C.bad, 6);
    }
    solid(ctx, 246, 290, 216, 78, 14, C.cream);
    words(ctx, `x = ${Math.round(xl * 10) / 10}`, 354, 330, 36, INK, "center", null);
  },
};

// ---------- unit 7: the star plate ----------
const G = 26;
const OX = 344;
const OY = 214;
const R7 = 6.7 * G;
/** One quarter of the plate, so a half can be lifted and turned over. */
function sheet(ctx, x0, y0, x1, y1, back) {
  ctx.fillStyle = back ? "#cfe3c6" : "#fff4da";
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.strokeStyle = back ? "rgba(85,122,92,.6)" : "rgba(31,140,140,.42)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = -6; i <= 6; i++) {
    const g = i * G;
    if (g >= x0 && g <= x1) {
      ctx.moveTo(g, y0);
      ctx.lineTo(g, y1);
    }
    if (g >= y0 && g <= y1) {
      ctx.moveTo(x0, g);
      ctx.lineTo(x1, g);
    }
  }
  ctx.stroke();
}
function star(ctx, x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? r * 0.5 : r;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = "round";
  ctx.stroke();
}
function axes(ctx) {
  line(ctx, -R7, 0, R7, 0, INK, 3.4);
  line(ctx, 0, -R7, 0, R7, INK, 3.4);
  for (let i = -6; i <= 6; i += 2) {
    if (!i) continue;
    words(ctx, num(i), i * G, 15, 18);
    words(ctx, num(i), -15, -i * G, 18);
  }
}
function hinge(ctx, upright) {
  for (let q = -1; q <= 1; q += 2) solid(ctx, upright ? -9 : q * R7 - 16, upright ? q * R7 - 16 : -9, upright ? 18 : 32, upright ? 32 : 18, 5, C.gold, C.goldLt);
}
function board(ctx) {
  ctx.translate(OX, OY);
  solid(ctx, -R7 - 13, -R7 - 13, 2 * R7 + 26, 2 * R7 + 26, 16, "#2a7f86", "rgba(220,255,248,.4)", 3);
  sheet(ctx, -R7, -R7, R7, R7, false);
}
export const plate = {
  spots: (_k, v, out) => spot(out, 0, OX + v[0] * G, OY - v[1] * G),
  pull: (_k, _v, _i, x, y) => [(x - OX) / G, (OY - y) / G],
  labels: () => ({}),
  draw(ctx, k, v, p) {
    ctx.save();
    board(ctx);
    const both = k.axis === "both";
    const flipX = k.axis !== "x"; // over the y-axis: left and right change places
    const u1 = both ? part(p, 0.35, 0.95) : part(p, 0.4, 1.4);
    const u2 = both ? part(p, 1.05, 1.7) : 0;
    const [sx, sy] = [Math.sign(k.x), Math.sign(k.y)];
    let x = k.x * G;
    let y = -k.y * G;
    axes(ctx);
    // Each fold lifts the half with the gold star and lays it down on the other side.
    const flap = (overY, sgn, u) => {
      if (u <= 0) return;
      const c = Math.cos(Math.PI * u);
      ctx.save();
      if (overY) ctx.scale(c, 1);
      else ctx.scale(1, c);
      ctx.globalAlpha = c < 0 ? 0.8 : 1;
      if (overY) sheet(ctx, sgn > 0 ? 0 : -R7, -R7, sgn > 0 ? R7 : 0, R7, c < 0);
      else sheet(ctx, -R7, sgn > 0 ? 0 : -R7, R7, sgn > 0 ? R7 : 0, c < 0);
      ctx.restore();
      ctx.globalAlpha = 1;
    };
    if (u1 > 0) {
      flap(flipX, flipX ? sx : -sy, u1);
      if (flipX) x *= Math.cos(Math.PI * u1);
      else y *= Math.cos(Math.PI * u1);
    }
    if (u2 > 0) {
      flap(false, -sy, u2);
      y *= Math.cos(Math.PI * u2);
    }
    if (u1 > 0) axes(ctx);
    if (flipX) hinge(ctx, true);
    if (k.axis !== "y") hinge(ctx, false);
    const [tx, ty] = [v[0] * G, -v[1] * G];
    if (u1 > 0) {
      ctx.globalAlpha = 0.35;
      star(ctx, k.x * G, -k.y * G, 13, C.gold);
      ctx.globalAlpha = 1;
    }
    if (p.set) {
      sign(ctx, `(${num(k.x)}, ${num(k.y)})`, x + (k.x > 3 ? -30 : k.x < -3 ? 30 : 0), y + (k.y > 0 ? -30 : 32), 21, C.goldLt);
      ctx.restore();
      knob(ctx, OX + tx, OY + ty, "xy", p);
      ctx.save();
      ctx.translate(OX, OY);
    }
    star(ctx, tx, ty, p.set ? 12 : 17, C.tealLt);
    star(ctx, x, y, 14 + Math.abs(Math.sin(Math.PI * u1)) * 6, C.gold);
    const end = both ? u2 : u1;
    if (!p.set && end === 1 && !p.j.ok) {
      const [fx, fy] = folded(k);
      // Along the grid, the way the steps are counted.
      line(ctx, fx * G, -fy * G, tx, -fy * G, C.bad, 4);
      line(ctx, tx, -fy * G, tx, ty, C.bad, 4);
      sign(ctx, `(${num(v[0])}, ${num(v[1])})`, tx + (v[0] > 3 ? -30 : v[0] < -3 ? 30 : 0), ty + (v[1] > fy ? -32 : 34), 20, C.tealLt);
    }
    ctx.restore();
  },
};

const LINK = 26;
function link(ctx, x, y, flat) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.ellipse(x, y, flat ? 10 : 6, flat ? 6 : 10, 0, 0, 7);
  ctx.stroke();
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 5;
  ctx.stroke();
}
export const chain = {
  spots: (_k, v, out) => spot(out, 0, 562, 380 - v[0] * LINK),
  pull: (_k, _v, _i, _x, y) => (380 - y) / LINK,
  labels: () => ({}),
  draw(ctx, k, v, p) {
    ctx.save();
    board(ctx);
    axes(ctx);
    const out = part(p, 0.4, 1.5) * v[0];
    const dir = Math.sign(k.x2 - k.x1);
    const y = -k.y * G;
    for (let i = 0; i < Math.ceil(out); i++) link(ctx, (k.x1 + dir * (Math.min(i + 1, out) - 0.5)) * G, y, true);
    star(ctx, k.x1 * G, y, 15, C.gold);
    star(ctx, k.x2 * G, y, 15, C.tealLt);
    if (!p.set && !p.j.ok && out === v[0]) {
      const end = (k.x1 + dir * v[0]) * G;
      line(ctx, end, y - 24, k.x2 * G, y - 24, C.bad, 5);
      line(ctx, end, y - 34, end, y - 14, C.bad, 5);
      line(ctx, k.x2 * G, y - 34, k.x2 * G, y - 14, C.bad, 5);
    }
    const lift = k.y > 0 ? -34 : 36;
    sign(ctx, `(${num(k.x1)}, ${num(k.y)})`, k.x1 * G, y + (p.set || p.j.ok ? lift : 34), 20, C.goldLt);
    sign(ctx, `(${num(k.x2)}, ${num(k.y)})`, k.x2 * G, y + (p.set || p.j.ok ? lift : 34), 20, C.tealLt);
    ctx.restore();
    solid(ctx, 540, 382, 44, 20, 6, C.wood);
    if (p.set) {
      for (let i = 0; i < v[0]; i++) link(ctx, 562, 369 - i * LINK, false);
      sign(ctx, String(v[0]), 562, Math.max(26, 380 - v[0] * LINK - 40), 24, C.goldLt);
      knob(ctx, 562, 380 - v[0] * LINK, "y", p);
    }
  },
};

// ---------- unit 8: a beam and sealed jars ----------
const PX = 344;
const PY = 72;
const ARM = 146;
const JAR = 10;
const jarBase = 386;
export const beam = {
  spots: (_k, v, out) => spot(out, 0, PX + 56, jarBase - v[0] * JAR),
  pull: (_k, _v, _i, _x, y) => (jarBase - y) / JAR,
  labels: () => ({}),
  draw(ctx, k, v, p) {
    const free = part(p, 0.55, 1.35);
    const off = p.set ? 0 : p.j.off;
    const lean = Math.max(-0.3, Math.min(0.3, off * 0.03)) * free * (p.calm || !free ? 1 : 1 + Math.sin((p.t - 1.3) * 6) * 0.25 * Math.exp(-(p.t - 0.9) * 1.8));
    const c = Math.cos(lean);
    const s = Math.sin(lean);
    // Heavier on the left goes down on the left.
    const [lx, ly] = [PX - ARM * c, PY + ARM * s];
    const [rx, ry] = [PX + ARM * c, PY - ARM * s];
    solid(ctx, PX - 9, PY, 18, 330, 5, C.gold, null);
    solid(ctx, PX - 60, 394, 120, 12, 5, C.gold, C.goldLt);
    // The scale at the top: one mark for each unit of difference.
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    for (let i = -8; i <= 8; i += 2) {
      const a = -Math.PI / 2 - i * 0.075;
      line(ctx, PX + Math.cos(a) * 46, PY + Math.sin(a) * 46, PX + Math.cos(a) * (i ? 54 : 62), PY + Math.sin(a) * (i ? 54 : 62), INK, i ? 2 : 4);
    }
    const na = -Math.PI / 2 - Math.max(-9, Math.min(9, off)) * 0.075 * free;
    line(ctx, PX, PY, PX + Math.cos(na) * 50, PY + Math.sin(na) * 50, C.bad, 4);
    ctx.save();
    ctx.translate(PX, PY);
    ctx.rotate(-lean);
    solid(ctx, -ARM - 10, -8, 2 * ARM + 20, 16, 7, "#c4703f", "rgba(255,226,190,.7)", 2.6);
    ctx.restore();
    disc(ctx, PX, PY, 13, C.gold);
    const pan = (x, y, w) => {
      line(ctx, x, y, x - w / 2 + 6, y + 122, INK, 2.4);
      line(ctx, x, y, x + w / 2 - 6, y + 122, INK, 2.4);
      solid(ctx, x - w / 2, y + 120, w, 14, 7, C.gold, C.goldLt);
      disc(ctx, x, y, 6, C.cream);
    };
    // Left: the jars, and the loose weights beside them.
    const loose = Math.max(0, k.b);
    const wide = k.a * 34 + (loose ? 46 : 0);
    pan(lx, ly, Math.max(150, wide + 22));
    let x = lx - wide / 2;
    const fill = part(p, 0.2, 0.6);
    for (let i = 0; i < k.a; i++, x += 34) {
      const top = ly + 64;
      solid(ctx, x + 1, top, 31, 56, 7, "#eaf7ef", null, 2.2);
      if (fill) {
        const h = Math.min(50, (v[0] / 15) * 50) * fill;
        solid(ctx, x + 4, top + 53 - h, 25, h, 4, "#e6805f", null, 0);
      }
      solid(ctx, x - 1, top - 6, 35, 10, 4, C.terra, null, 2);
      words(ctx, fill > 0.6 ? String(v[0]) : "x", x + 16.5, top + 32, 23);
    }
    for (let i = 0; i < loose; i++) solid(ctx, x + 6 + (i % 2) * 19, ly + 102 - Math.floor(i / 2) * 18, 18, 17, 3, "#46b3a6", null, 1.8);
    if (loose) words(ctx, String(loose), x + 25, ly + 104 - Math.ceil(loose / 2) * 18, 23);
    if (k.b < 0) {
      // A balloon that lifts: the left side is that much lighter.
      const bx = Math.max(140, lx - 78);
      const by = ly + 20 + (p.calm ? 0 : Math.sin(p.now * 1.6) * 3);
      line(ctx, bx, by + 30, lx - wide / 2 - 4, ly + 122, INK, 2);
      ctx.beginPath();
      ctx.ellipse(bx, by, 31, 36, 0, 0, 7);
      ctx.fillStyle = "#f0b54d";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      words(ctx, num(k.b), bx, by + 1, 26, INK, "center", null);
    }
    pan(rx, ry, 150);
    const per = k.c > 24 ? 8 : 6;
    const z = per === 8 ? 16 : 19;
    for (let i = 0; i < k.c; i++) solid(ctx, rx - (per * z) / 2 + (i % per) * z, ry + 120 - z - Math.floor(i / per) * z, z - 1, z - 1, 3, "#46b3a6", null, 1.7);
    words(ctx, String(k.c), rx, ry + 104 - Math.ceil(k.c / per) * z, 25);
    // The master jar: what goes in here goes in every jar.
    const h = v[0] * JAR;
    solid(ctx, PX - 38, jarBase - 160, 76, 162, 12, "rgba(238,250,242,.94)", null, 3);
    if (h) solid(ctx, PX - 33, jarBase - h, 66, h - 2, 7, "#e6805f", "rgba(255,238,214,.7)", 0);
    for (let i = 1; i < v[0]; i++) line(ctx, PX - 33, jarBase - i * JAR, PX + 33, jarBase - i * JAR, "rgba(77,26,12,.45)", 1.4);
    words(ctx, `x = ${v[0]}`, PX, jarBase - 178, 25);
    knob(ctx, PX + 56, jarBase - h, "y", p);
  },
};

// ---------- unit 9: a rail over a grid ----------
const GX = 262;
const GY = 388;
const UX = 52;
const UY = 11;
const TOP = 30;
/** Where the rail's far knob is: at x = 6, or where the rail leaves the grid. */
const far = (v, two, at) => {
  const b = two ? v[1] : 0;
  const x = v[0] * 6 + b > TOP ? (TOP - b) / v[0] : 6;
  at.x = x;
  at.y = v[0] * x + b;
  return at;
};
const tip = { x: 0, y: 0 };
export const equationText = (m, b, two) => `y = ${m === 1 && two ? "" : m}x${two ? ` + ${b}` : ""}`;
export const rail = {
  spots(k, v, out) {
    far(v, k.two, tip);
    spot(out, 0, GX + tip.x * UX, GY - tip.y * UY);
    if (k.two) spot(out, 1, GX, GY - v[1] * UY);
    return out;
  },
  pull(k, v, i, x, y) {
    const Y = (GY - y) / UY;
    if (i === 1) return Y;
    return (Y - (k.two ? v[1] : 0)) / Math.max(1, Math.min(6, (x - GX) / UX));
  },
  labels: () => ({}),
  draw(ctx, k, v, p) {
    const list = rows(k);
    const b = k.two ? v[1] : 0;
    // The table, cut in a slate of cream enamel.
    solid(ctx, 106, 50, 122, 58 + list.length * 46, 12, C.cream, null, 3);
    solid(ctx, 106, 50, 122, 46, 12, "#7cc5b2", null, 3);
    words(ctx, "x", 136, 74, 27, INK, "center", null);
    words(ctx, "y", 197, 74, 27, INK, "center", null);
    line(ctx, 167, 52, 167, 104 + list.length * 46, INK, 2.4);
    const go = part(p, 0.4, 1.6) * 6;
    list.forEach(([x, y], i) => {
      const hit = !p.set && go >= x;
      if (hit) {
        ctx.fillStyle = v[0] * x + b === y ? "#bfe6b8" : "#f6b79c";
        rr(ctx, 110, 102 + i * 46, 114, 42, 7);
        ctx.fill();
      }
      words(ctx, String(x), 136, 124 + i * 46, 26, INK, "center", null);
      words(ctx, String(y), 197, 124 + i * 46, 26, INK, "center", null);
    });
    sign(ctx, equationText(v[0], b, k.two), 167, 306, 25, C.goldLt);
    // The grid.
    solid(ctx, GX - 16, GY - TOP * UY - 12, 6 * UX + 32, TOP * UY + 24, 12, "#8a5a34", "rgba(255,226,170,.5)", 3);
    ctx.fillStyle = "#fff4da";
    ctx.fillRect(GX - 4, GY - TOP * UY, 6 * UX + 8, TOP * UY);
    ctx.strokeStyle = "rgba(31,140,140,.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      ctx.moveTo(GX + i * UX, GY - TOP * UY);
      ctx.lineTo(GX + i * UX, GY);
    }
    for (let j = 0; j <= TOP; j += 5) {
      ctx.moveTo(GX, GY - j * UY);
      ctx.lineTo(GX + 6 * UX, GY - j * UY);
    }
    ctx.stroke();
    line(ctx, GX, GY, GX + 6 * UX, GY, INK, 3.4);
    line(ctx, GX, GY, GX, GY - TOP * UY, INK, 3.4);
    for (let i = 1; i <= 6; i++) words(ctx, String(i), GX + i * UX - (i === 6 ? 6 : 0), GY + 20, 19);
    for (let j = 10; j <= TOP; j += 10) words(ctx, String(j), GX - 24, GY - j * UY + (j === TOP ? 8 : 0), 19);
    far(v, k.two, tip);
    const [ex, ey] = [GX + tip.x * UX, GY - tip.y * UY];
    line(ctx, GX, GY - b * UY, ex, ey, INK, 13);
    line(ctx, GX, GY - b * UY, ex, ey, C.gold, 8);
    line(ctx, GX, GY - b * UY - 2, ex, ey - 2, C.goldLt, 2.4);
    if (!p.set) {
      for (const [x, y] of list) {
        if (go < x) continue;
        const [qx, qy] = [GX + x * UX, GY - y * UY];
        const mineY = GY - Math.min(TOP + 1, v[0] * x + b) * UY;
        const hit = v[0] * x + b === y;
        if (!hit) line(ctx, qx, qy, qx, mineY, C.bad, 5);
        disc(ctx, qx, qy, 11, hit ? "#7bd08a" : C.terra, 3);
      }
      const cx = Math.min(go, tip.x);
      const cy = v[0] * cx + b;
      ctx.save();
      ctx.translate(GX + cx * UX, GY - cy * UY);
      ctx.rotate(-Math.atan2(v[0] * UY, UX));
      solid(ctx, -17, -27, 34, 20, 7, C.teal, "rgba(220,255,248,.6)");
      disc(ctx, -9, -6, 5.5, C.cream, 2);
      disc(ctx, 9, -6, 5.5, C.cream, 2);
      ctx.restore();
    }
    knob(ctx, ex, ey, "y", p, 0);
    if (k.two) knob(ctx, GX, GY - b * UY, "y", p, 1);
  },
};
