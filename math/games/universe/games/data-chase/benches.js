// The Data Chase — the desks. Each desk is a set of objects the student works with
// (widgets), a picture under them (draw) and the claim they add up to (claim).
// Drawing reads the desk and never writes it.
//
// Before a claim is made the picture holds only the student's own marks. After it,
// the picture shows what that claim does to the real values.

import { dots, numberLine, tape, weight } from "./props.js";
import { binsOf, mean, num } from "./math.js";
import { FIVE, manyAnswers } from "./rules.js";
import { BOX_MAX } from "./levels.js";

/** Where things go: a tall desk on a phone, or a desk with a side column. */
export function layout(view) {
  const { W, H, scale } = view;
  const narrow = W < 700;
  const T = Math.max(44, Math.ceil(46 / scale));
  const fs = Math.max(15, 14.4 / scale);
  if (narrow) {
    const headH = Math.max(120, fs * 6.6);
    const foot = H - T - 10;
    const art = { x: 12, y: headH + 12, w: W - 24, h: foot - headH - 26 };
    return {
      W, H, T, fs, narrow, art,
      head: { x: 12, y: 6, w: W - 24, h: headH },
      // What happened is said where the instructions were, so the picture keeps its room.
      slip: { x: 12, y: 6, w: W - 24, h: headH },
      back: { x: 12, y: foot, w: (W - 34) * 0.36, h: T },
      act: { x: 22 + (W - 34) * 0.36, y: foot, w: (W - 34) * 0.64, h: T },
    };
  }
  const col = Math.max(258, W * 0.28);
  const x = W - col - 12;
  const headY = 62;
  const headH = 140;
  return {
    W, H, T, fs, narrow,
    art: { x: 14, y: 14, w: x - 28, h: H - 28 },
    head: { x, y: headY, w: col, h: headH },
    slip: { x, y: headY + headH + 8, w: col, h: H - headY - headH - 2 * T - 32 },
    back: { x, y: H - T - 10, w: col, h: T },
    act: { x, y: H - 2 * T - 18, w: col, h: T },
  };
}

/**
 * Room for the number keys, clear of everything the student reads: over the instructions
 * on a tall screen, else in the side column above its button.
 */
export function padArea(L) {
  if (L.narrow) return { x: 0, y: 0, w: L.W, h: L.art.y };
  return { x: L.act.x, y: 0, w: L.act.w, h: L.act.y - 6 };
}

/* ---------- shared objects ---------- */

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const blank = "—";

/** A brass counter with its two keys. */
function counter(out, id, r, L, o) {
  const k = L.T;
  const step = (d, sign, name) =>
    out.push({
      id: `${id}${name}`,
      x: d < 0 ? r.x : r.x + r.w - k,
      y: r.y,
      w: k,
      h: r.h,
      text: sign,
      label: `${o.label}: ${o.t(name)}`,
      disabled: o.disabled,
      tap: () => {
        const v = o.value === null ? (d > 0 ? o.min : o.max) : o.value + d * o.step;
        o.set(Math.max(o.min, Math.min(o.max, Math.round(v * 100) / 100)));
      },
    });
  step(-1, "−", "less");
  out.push({ id, kind: "dial", cls: "dial", x: r.x + k + 4, y: r.y, w: r.w - 2 * k - 8, h: r.h, label: o.label, value: o.value, empty: o.t("blank"), text: o.value === null ? blank : `${o.value}`, min: o.min, max: o.max, step: o.step, set: o.set, disabled: o.disabled });
  step(1, "+", "more");
}

const tag = (id, x, y, w, h, text, extra) => ({ id, kind: "tag", cls: "tag", x, y, w, h, text, ...extra });

/** A page of the notebook: the values to work with, in the order they were collected. */
const pad = (id, r, title, values) => ({ id, kind: "tag", cls: "paper tag", x: r.x, y: r.y, w: r.w, h: r.h, html: `<span style="text-shadow:none">${esc(title)}: <b style="white-space:nowrap">${values.join(" &nbsp; ")}</b></span>` });

/* ---------- five posts on rails (box plots and the practice court) ---------- */

function railRows(b, top, h) {
  const { art } = b.L;
  const rowH = Math.min(h / 5, 76);
  const labelW = Math.max(100, b.L.fs * 5.6);
  const line = { x: art.x + labelW + 30, w: art.w - labelW - 56 };
  return { rowH, line, labelW, y: (i) => top + i * rowH };
}

function posts(b, out, top, h, names, values, max, setAt) {
  const R = railRows(b, top, h);
  const { art, T } = b.L;
  names.forEach((name, i) => {
    const v = values[i];
    const y = R.y(i);
    out.push(tag(`name${i}`, art.x, y, R.labelW, R.rowH - 4, name));
    const set = (x) => {
      b.sel = i;
      setAt(i, x);
    };
    const common = { line: R.line, min: 0, max, step: 0.5, set, value: v, empty: b.t("parked"), disabled: b.shown };
    out.push({ ...common, id: `rail${i}`, kind: "rail", cls: "rail", x: R.line.x, y, w: R.line.w, h: R.rowH - 4, label: name, text: "" });
    const w = T + 8;
    const cx = v === null ? R.line.x - 4 : R.line.x + (v / max) * R.line.w;
    out.push({ ...common, id: `post${i}`, kind: "post", cls: "post", x: cx - w / 2, y, w, h: R.rowH - 3, label: name, text: v === null ? "?" : `${v}` });
  });
  return R;
}

function drawRails(ctx, b, R, values, max) {
  values.forEach((v, i) => {
    const y = R.y(i) + R.rowH / 2 - 2;
    ctx.fillStyle = "rgba(2,13,18,.5)";
    ctx.fillRect(R.line.x, y - 3, R.line.w, 6);
    ctx.fillStyle = "#c9932f";
    ctx.fillRect(R.line.x, y - 1, R.line.w, 2);
    if (v !== null) {
      ctx.fillStyle = "rgba(242,193,91,.45)";
      ctx.fillRect(R.line.x + (v / max) * R.line.w - 1, y, 2, R.y(5) - y + 12);
    }
  });
}

/** The two half-step keys for whichever post was touched last (a finger is wider than a half). */
function nudges(b, out, x, y, names, values, max, setAt) {
  const i = b.sel ?? 0;
  for (const [d, text] of [[-0.5, "−½"], [0.5, "+½"]])
    out.push({
      id: `nudge${d}`,
      x: x + (d > 0 ? b.L.T + 6 : 0),
      y,
      w: b.L.T,
      h: b.L.T,
      text,
      label: `${names[i]}: ${b.t(d > 0 ? "more" : "less")}`,
      disabled: b.shown || values[i] === null,
      tap: () => setAt(i, Math.max(0, Math.min(max, values[i] + d))),
    });
}

/* ---------- the desks ---------- */

const PIN = '<i style="position:absolute;top:8px;width:13px;height:13px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffb08f,#a3432a);box-shadow:0 3px 4px rgba(0,0,0,.35)"></i>';

const sort = {
  fresh: () => ({ piles: [null, null, null, null] }),
  claim: (d) => ({ type: "sort", piles: d.piles }),
  act: "send",
  widgets(b, out) {
    const { art, narrow } = b.L;
    const cols = narrow ? 1 : 2;
    const rows = 4 / cols;
    const h = (art.h - 10 * (rows - 1)) / rows;
    const w = (art.w - 14 * (cols - 1)) / cols;
    b.data.forEach((id, i) => {
      const pile = b.draft.piles[i];
      const stamp = pile === null ? b.t("unstamped") : b.t(pile ? "street" : "oneAnswer");
      // What came back once it was sent: the question doing what that question does.
      let back = "";
      if (b.shown) {
        const many = manyAnswers(id);
        back = pile ? (many ? "● ● ●● ● ●" : "●") : many ? "▤▤▤▤▤▤▤" : "▤";
        back = `<i style="font-style:normal;letter-spacing:2px;color:#1b6f6b">${back}<span class="sr">${b.t(many ? "manyBack" : "oneBack")}</span></i>`;
      }
      const chip = pile === null ? "border:2px dashed #8a7a55;color:#5a4d33" : pile ? "background:#1b5f5c;color:#f7f4ec;border:2px solid #1b5f5c" : "background:#8d3f27;color:#f7f4ec;border:2px solid #8d3f27";
      out.push({
        id: `card${i}`,
        cls: "paper",
        x: art.x + (i % cols) * (w + 14),
        y: art.y + Math.floor(i / cols) * (h + 10),
        w,
        h,
        html: `<span style="display:grid;gap:${narrow ? 2 : 8}px;justify-items:center;padding:2px 10px;font-size:${narrow ? 1 : 1.3}em">${narrow ? "" : PIN}<span>${esc(b.t(`q_${id}`))}</span>${back}<b style="${chip};border-radius:6px;padding:0 10px">${esc(stamp)}</b></span>`,
        label: `${b.t(`q_${id}`)} ${stamp}`,
        disabled: b.shown,
        tap: () => {
          b.draft.piles[i] = pile === 1 ? 0 : 1;
          b.change("paper");
        },
      });
    });
  },
  draw() {},
};

const hist = {
  fresh: (data) => ({ width: null, assign: data.map(() => null), sel: 0 }),
  claim: (d) => ({ type: "histogram", width: d.width, assign: d.assign }),
  act: "print",
  widgets(b, out) {
    const { art, T, narrow } = b.L;
    const d = b.draft;
    [5, 10].forEach((n, i) =>
      out.push({
        id: `w${n}`,
        cls: "wood",
        x: art.x + i * (art.w / 2 + 4),
        y: art.y,
        w: art.w / 2 - 4,
        h: T,
        text: b.t("cols", { n }),
        pressed: d.width === n,
        disabled: b.shown,
        tap: () => {
          if (d.width === n) return;
          d.width = n;
          d.assign = d.assign.map(() => null);
          d.sel = 0;
          b.change("lock");
        },
      }),
    );
    const per = narrow ? 5 : 10;
    const w = (art.w - (per - 1) * 6) / per;
    const trayY = art.y + T + 10;
    b.data.forEach((v, i) => {
      const placed = d.assign[i] !== null;
      out.push({
        id: `slip${i}`,
        cls: "paper",
        x: art.x + (i % per) * (w + 6),
        y: trayY + Math.floor(i / per) * (T + 6),
        w,
        h: T,
        html: placed ? `<span style="opacity:.6">${v} ↩</span>` : `${v}`,
        label: b.t(placed ? "slipBack" : "slipPick", { v }),
        pressed: !placed && d.sel === i,
        disabled: b.shown,
        tap: () => {
          if (placed) d.assign[i] = null;
          d.sel = i;
          b.change("paper");
        },
      });
    });
    const top = trayY + Math.ceil(10 / per) * (T + 6) + 6;
    const h = art.y + art.h - top;
    b.colTop = top;
    if (d.width === null) {
      out.push(tag("nocols", art.x, top, art.w, h, b.t("noCols")));
      return;
    }
    const bins = binsOf(b.data, d.width);
    const cw = art.w / bins.length;
    bins.forEach((bin, c) => {
      const inside = b.data.map((v, i) => ({ v, i })).filter(({ i }) => d.assign[i] === c);
      const block = Math.min(30, (h - b.L.fs * 2.6) / Math.max(6, inside.length));
      const wrong = b.shown && b.miss?.step === 1 && inside.some(({ v }) => v < bin.from || v >= bin.to);
      const blocks = inside.map(({ v }) => `<span style="display:block;height:${block * b.scale - 2}px;margin-top:2px;line-height:${block * b.scale - 2}px;background:#f2c15b;color:#17324d;border-radius:3px">${v}</span>`).join("");
      out.push({
        id: `bin${c}`,
        cls: "col",
        x: art.x + c * cw + 3,
        y: top,
        w: cw - 6,
        h,
        html: `<span style="display:flex;flex-direction:column;justify-content:flex-end;width:100%;height:100%;${wrong ? "outline:4px solid #ff9d7a" : ""}">${blocks}<span style="border-top:4px solid #f7f4ec;margin-top:3px;white-space:nowrap">${bin.from}–${bin.to - 1}</span></span>`,
        label: b.t("binLabel", { a: bin.from, b: bin.to - 1, list: inside.map((x) => x.v).join(", ") || b.t("empty") }),
        disabled: b.shown,
        tap: () => {
          if (d.sel === null || d.assign[d.sel] !== null) return;
          d.assign[d.sel] = c;
          const next = d.assign.indexOf(null);
          d.sel = next < 0 ? null : next;
          b.change("land");
        },
      });
    });
  },
  draw() {},
};

const headline = {
  fresh: () => ({ measure: null, value: null }),
  claim: (d) => ({ type: "headline", measure: d.measure, value: d.value }),
  act: "print",
  widgets(b, out) {
    const { art, T } = b.L;
    const d = b.draft;
    const padH = Math.max(T, b.L.fs * 3.2);
    out.push(pad("data", { x: art.x, y: art.y, w: art.w, h: padH }, b.t("commutes"), b.data));
    let y = art.y + padH + 14;
    ["mean", "median"].forEach((m, i) =>
      out.push({
        id: m,
        cls: "ink",
        x: art.x + i * (art.w / 2 + 6),
        y,
        w: art.w / 2 - 6,
        h: T,
        text: b.t(m),
        pressed: d.measure === m,
        disabled: b.shown,
        tap: () => {
          d.measure = m;
          b.change("lock");
        },
      }),
    );
    y += T + 16;
    out.push(tag("says", art.x, y, art.w, b.L.fs * 1.6, b.t("headNote")));
    y += b.L.fs * 1.6 + 6;
    counter(out, "value", { x: art.x + art.w / 2 - 130, y, w: 260, h: T }, b.L, {
      t: b.t,
      label: b.t("headValue"),
      value: d.value,
      min: 0,
      max: 120,
      step: 1,
      disabled: b.shown,
      set: (v) => {
        d.value = v;
        b.change("tick");
      },
    });
    b.plot = { y: y + T + 20, h: art.y + art.h - (y + T + 20) };
  },
  draw(ctx, b) {
    const { art, fs } = b.L;
    const base = b.plot.y + b.plot.h - fs * 1.8;
    const ax = numberLine(ctx, art.x + 14, base, art.w - 28, 0, 100, 10, 0, fs * 0.9);
    proof(ctx, b);
    if (!b.shown) return;
    const a = b.desk.answer;
    dots(ctx, a.data, ax, base - 4, "#f7f4ec", 5);
    const x = ax(Math.min(100, a.value));
    ctx.fillStyle = b.desk.done ? "#7fd4cf" : "#ff9d7a";
    ctx.fillRect(x - 2, base - Math.min(90, b.plot.h - fs), 4, Math.min(90, b.plot.h - fs));
  },
};

/** The front page as it will print: the student's own words and number. */
function proof(ctx, b) {
  const { art, fs } = b.L;
  const d = b.shown ? b.desk.answer : b.draft;
  const h = Math.min(b.plot.h - fs * 1.8 - 100, fs * 7);
  if (h < fs * 3.4) return;
  const w = Math.min(art.w - 20, 460);
  const x = art.x + (art.w - w) / 2;
  const y = b.plot.y;
  ctx.fillStyle = "#f4ead0";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#24323f";
  ctx.textAlign = "center";
  ctx.font = `700 ${fs * 0.85}px Georgia, serif`;
  ctx.fillText("THE MERIDIAN LEDGER", x + w / 2, y + fs * 1.15);
  ctx.fillRect(x + 14, y + fs * 1.5, w - 28, 2);
  ctx.font = `700 ${fs * 1.25}px Georgia, serif`;
  const measure = d.measure ? b.t(d.measure) : "—";
  ctx.fillText(`${measure}: ${d.value === null ? "—" : d.value} min`, x + w / 2, y + fs * 3);
  ctx.fillStyle = "rgba(36,50,63,.25)";
  for (let i = 0, ly = y + fs * 3.8; ly < y + h - 8; i++, ly += 9) ctx.fillRect(x + 14, ly, w - 28 - (i % 3) * 40, 3);
}

const tips = {
  fresh: () => ({ value: null }),
  claim: (d) => ({ type: "mean", value: d.value }),
  act: "pour",
  widgets(b, out) {
    const { art, T, fs } = b.L;
    const jw = art.w / 6;
    b.data.forEach((v, i) => out.push({ id: `tip${i}`, kind: "tag", cls: "paper tag", x: art.x + i * jw + 4, y: art.y, w: jw - 8, h: fs * 2.2, html: `<span style="text-shadow:none">$${v}</span>`, label: b.t("tipTag", { v }) }));
    b.jars = { y: art.y + fs * 2.2 + 16, w: jw };
    b.jars.h = art.y + art.h - b.jars.y - T - 56;
    out.push(tag("says", art.x, b.jars.y + b.jars.h + 26, art.w, fs * 1.6, b.t("fillLine")));
    counter(out, "value", { x: art.x + art.w / 2 - 130, y: art.y + art.h - T, w: 260, h: T }, b.L, {
      t: b.t,
      label: b.t("fillLine"),
      value: b.draft.value,
      min: 1,
      max: 30,
      step: 1,
      disabled: b.shown,
      set: (v) => {
        b.draft.value = v;
        b.change("tick");
      },
    });
  },
  draw(ctx, b) {
    const { art } = b.L;
    const { y, h, w } = b.jars;
    const value = b.shown ? b.desk.answer.value : b.draft.value;
    const at = (v) => y + h - (v / 30) * h;
    let rest = b.shown ? b.desk.answer.data.reduce((s, v) => s + v, 0) : 0;
    const rise = b.rise;
    for (let i = 0; i < 6; i++) {
      const x = art.x + i * w + 8;
      const got = b.shown ? Math.min(value, rest) : 0;
      rest -= got;
      if (got > 0) {
        const hh = (got / 30) * h * Math.max(0, Math.min(1, rise * 6 - i * 0.7));
        ctx.fillStyle = "#e0a93f";
        ctx.fillRect(x + 4, y + h - hh, w - 24, hh);
        ctx.fillStyle = "#fff2c8";
        ctx.fillRect(x + 4, y + h - hh, w - 24, 3);
      }
      ctx.strokeStyle = "rgba(190,236,232,.85)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2, y + h - 8);
      ctx.quadraticCurveTo(x + 2, y + h, x + 12, y + h);
      ctx.lineTo(x + w - 28, y + h);
      ctx.quadraticCurveTo(x + w - 18, y + h, x + w - 18, y + h - 8);
      ctx.lineTo(x + w - 16, y);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.16)";
      ctx.fillRect(x + 7, y + 6, 4, h - 16);
      if (b.shown && got < value) {
        ctx.strokeStyle = "#ff9d7a";
        ctx.strokeRect(x - 3, at(value), w - 10, y + h - at(value) + 3);
      }
    }
    if (value !== null) {
      ctx.fillStyle = "#f7f4ec";
      for (let x = art.x + 2; x < art.x + art.w - 6; x += 14) ctx.fillRect(x, at(value) - 1.5, 9, 3);
    }
    if (b.shown && rest > 1e-9) {
      // One heap, whatever is left: its size is not an answer to read off.
      const { fs } = b.L;
      const cx = art.x + Math.max(48, (art.w - 260) / 4);
      const base = art.y + art.h - 10;
      ctx.fillStyle = "#e0a93f";
      for (const [dx, dy] of [[-18, 0], [-6, 0], [6, 0], [18, 0], [-12, -9], [0, -9], [12, -9], [0, -18]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, base + dy, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#f7f4ec";
      ctx.textAlign = "center";
      ctx.font = `700 ${fs}px "Atkinson Hyperlegible", system-ui, sans-serif`;
      ctx.fillText(b.t("leftOver"), cx, base - 32);
    }
  },
};

const box = {
  fresh: () => ({ five: { min: null, q1: null, median: null, q3: null, max: null } }),
  claim: (d) => ({ type: "boxplot", five: d.five }),
  act: "print",
  widgets(b, out) {
    const { art, T, fs } = b.L;
    const d = b.draft;
    const padH = Math.max(T, fs * 3.2);
    out.push(pad("data", { x: art.x, y: art.y, w: art.w - 2 * T - 14, h: padH }, b.t(b.desk.set), b.data));
    const names = FIVE.map((k) => b.t(k));
    const values = FIVE.map((k) => d.five[k]);
    const setAt = (i, v) => {
      d.five[FIVE[i]] = v;
      b.change("tick");
    };
    nudges(b, out, art.x + art.w - 2 * T - 6, art.y, names, values, BOX_MAX, setAt);
    const top = art.y + padH + 8;
    b.base = art.y + art.h - fs * 1.8;
    b.rails = posts(b, out, top, b.base - top - 56, names, values, BOX_MAX, setAt);
  },
  draw(ctx, b) {
    const { fs } = b.L;
    const R = b.rails;
    const values = FIVE.map((k) => b.draft.five[k]);
    const line = R.line;
    drawRails(ctx, b, R, values, BOX_MAX);
    const ax = numberLine(ctx, line.x, b.base, line.w, 0, BOX_MAX, 5, 1, fs * 0.9);
    if (values.every((v) => v !== null) && values.every((v, i) => !i || values[i - 1] <= v)) boxPlot(ctx, b.draft.five, ax, b.base - 30, b.shown ? (b.desk.done ? "#7fd4cf" : "#ff9d7a") : "#f2c15b");
    if (b.shown) dots(ctx, b.desk.answer.data, ax, b.base - 6 - (1 - b.rise) * 200, "#f7f4ec", 5);
  },
};

export function boxPlot(ctx, five, ax, y, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.fillStyle = "rgba(242,193,91,.14)";
  ctx.fillRect(ax(five.q1), y - 17, ax(five.q3) - ax(five.q1), 34);
  ctx.strokeRect(ax(five.q1), y - 17, ax(five.q3) - ax(five.q1), 34);
  ctx.beginPath();
  ctx.moveTo(ax(five.min), y);
  ctx.lineTo(ax(five.q1), y);
  ctx.moveTo(ax(five.q3), y);
  ctx.lineTo(ax(five.max), y);
  ctx.moveTo(ax(five.median), y - 17);
  ctx.lineTo(ax(five.median), y + 17);
  for (const v of [five.min, five.max]) {
    ctx.moveTo(ax(v), y - 10);
    ctx.lineTo(ax(v), y + 10);
  }
  ctx.stroke();
}

const DISTRICTS = ["north", "south"];
const fiveCache = new WeakMap();

const compare = {
  fresh: () => ({ iqr: { north: null, south: null }, pick: null }),
  claim: (d) => ({ type: "compare", iqr: d.iqr, pick: d.pick }),
  act: "print",
  widgets(b, out) {
    const { art, T, fs } = b.L;
    const d = b.draft;
    let y = art.y + art.h - T;
    DISTRICTS.forEach((set, i) =>
      out.push({
        id: `pick-${set}`,
        cls: "ink",
        x: art.x + i * (art.w / 2 + 6),
        y,
        w: art.w / 2 - 6,
        h: T,
        text: b.t("steadier", { set: b.t(set) }),
        pressed: d.pick === set,
        disabled: b.shown,
        tap: () => {
          d.pick = set;
          b.change("lock");
        },
      }),
    );
    y -= 2 * (T + 8) + 8;
    DISTRICTS.forEach((set, i) => {
      out.push(tag(`iq-${set}`, art.x, y + i * (T + 8), art.w - 270, T, b.t("iqrOf", { set: b.t(set) })));
      counter(out, `iqr-${set}`, { x: art.x + art.w - 260, y: y + i * (T + 8), w: 260, h: T }, b.L, {
        t: b.t,
        label: b.t("iqrOf", { set: b.t(set) }),
        value: d.iqr[set],
        min: 0,
        max: BOX_MAX,
        step: 0.5,
        disabled: b.shown,
        set: (v) => {
          d.iqr[set] = v;
          b.change("tick");
        },
      });
    });
    b.plot = { y: art.y, h: y - art.y - 10 };
    let five = fiveCache.get(b.data);
    if (!five) fiveCache.set(b.data, (five = Object.fromEntries(DISTRICTS.map((s) => [s, b.five(b.data[s])]))));
    b.boxes = five;
    // For a reader who cannot see them: what the two drawings show.
    out.push({ id: "read", kind: "tag", cls: "tag sr", x: art.x, y: art.y, w: 1, h: 1, text: DISTRICTS.map((s) => b.t("boxSays", { set: b.t(s), list: FIVE.map((k) => five[s][k]).join(", ") })).join(" ") });
    out.push(...DISTRICTS.map((set, i) => tag(`name-${set}`, art.x, art.y + i * ((b.plot.h - fs * 2) / 2), 110, fs * 1.6, b.t(set))));
  },
  draw(ctx, b) {
    const { art, fs } = b.L;
    const base = b.plot.y + b.plot.h - fs * 1.6;
    const ax = numberLine(ctx, art.x + 14, base, art.w - 28, 0, BOX_MAX, 5, 1, fs * 0.9);
    const band = (b.plot.h - fs * 2) / 2;
    DISTRICTS.forEach((set, i) => {
      const y = b.plot.y + i * band + band * 0.55;
      const f = b.boxes[set];
      boxPlot(ctx, f, ax, y, "#f2c15b");
      if (b.shown) tape(ctx, ax(f.q1), y + 24, ax(b.desk.answer.iqr[set]) - ax(0), num(b.desk.answer.iqr[set]), fs * 0.9);
    });
  },
};

const beam = {
  fresh: () => ({ value: null }),
  claim: (d) => ({ type: "beam", value: d.value }),
  act: "letGo",
  widgets(b, out) {
    const { art, T, fs } = b.L;
    const w = (art.w - 24) / 5;
    b.data.forEach((v, i) => out.push({ id: `crate${i}`, kind: "tag", cls: "wood tag", x: art.x + i * (w + 6), y: art.y, w, h: Math.max(T, fs * 2.6), text: `${v}`, label: b.t("scoreTag", { n: i + 1, v }) }));
    out.push(tag("says", art.x, art.y + art.h - T - fs * 1.8, art.w, fs * 1.6, b.t("balance")));
    counter(out, "value", { x: art.x + art.w / 2 - 130, y: art.y + art.h - T, w: 260, h: T }, b.L, {
      t: b.t,
      label: b.t("balance"),
      value: b.draft.value,
      min: 0,
      max: BOX_MAX,
      step: 1,
      disabled: b.shown,
      set: (v) => {
        b.draft.value = v;
        b.change("tick");
      },
    });
    b.plot = { y: art.y + Math.max(T, fs * 2.6) + 10, h: art.h - T - Math.max(T, fs * 2.6) - fs * 1.8 - 20 };
  },
  draw(ctx, b) {
    const { art, fs } = b.L;
    const y = b.plot.y + b.plot.h * 0.55;
    const x = art.x + 20;
    const w = art.w - 40;
    const at = (v) => x + (v / BOX_MAX) * w;
    const value = b.shown ? b.desk.answer.value : b.draft.value;
    // With no balance point chosen, the stand waits off the end of the rule.
    const pivot = value === null ? -0.8 : value;
    let tilt = 0;
    if (b.shown) {
      const pull = b.desk.answer.data.reduce((s, v) => s + (v - value), 0);
      tilt = Math.max(-0.14, Math.min(0.14, pull * 0.006)) * b.rise;
    }
    const deep = fs * 1.15 + 18;
    const foot = y + deep + 40;
    // The stand holds the beam level until it is let go.
    ctx.fillStyle = "#c9932f";
    ctx.beginPath();
    ctx.moveTo(at(pivot), y + deep);
    ctx.lineTo(at(pivot) - 22, foot);
    ctx.lineTo(at(pivot) + 22, foot);
    ctx.fill();
    ctx.fillStyle = "#35200f";
    ctx.fillRect(x - 10, foot, w + 20, 8);
    if (!b.shown)
      for (const e of [0, BOX_MAX]) {
        ctx.fillStyle = "#6d8078";
        ctx.fillRect(at(e) - 6, y + deep, 12, 40);
      }
    ctx.save();
    ctx.translate(at(pivot), y + deep);
    ctx.rotate(tilt);
    ctx.translate(-at(pivot), -y - deep);
    ctx.fillStyle = "#6c4222";
    ctx.fillRect(x - 14, y, w + 28, deep);
    ctx.fillStyle = "#ffe2b4";
    ctx.fillRect(x - 14, y, w + 28, 2);
    numberLine(ctx, x, y + 5, w, 0, BOX_MAX, 5, 1, fs * 0.9);
    if (b.shown) {
      // Crates too close to stand side by side are stacked.
      const s = Math.max(26, fs * 1.6);
      const placed = [];
      for (const v of [...b.desk.answer.data].sort((p, q) => p - q)) {
        let k = 0;
        while (placed.some((c) => c.k === k && at(v) - c.x < s)) k++;
        placed.push({ k, x: at(v) });
        weight(ctx, at(v), y - k * (s + 2) - (1 - Math.min(1, b.rise * 2)) * 120, s, String(v), fs * 0.75);
      }
    }
    ctx.restore();
  },
};

const ribbons = {
  fresh: () => ({ lengths: [null, null, null, null, null], cut: null }),
  claim: (d) => ({ type: "ribbons", lengths: d.lengths, cut: d.cut }),
  act: "cutIt",
  widgets(b, out) {
    const { art, T, fs } = b.L;
    const d = b.draft;
    const m = mean(b.data);
    const headH = fs * 1.6;
    out.push(tag("avg", art.x, art.y, art.w, headH, b.t("avg", { m: num(m) })));
    const rowH = Math.min(T + 8, (art.h - headH - T - 58) / 5);
    const nameW = fs * 4.4;
    const dialW = 2 * T + 96;
    b.rows = { y: art.y + headH + 4, h: rowH, x: art.x + nameW + dialW + 14 };
    b.data.forEach((v, i) => {
      const y = b.rows.y + i * rowH;
      out.push({ id: `score${i}`, kind: "tag", cls: "paper tag", x: art.x, y: y + 2, w: nameW, h: rowH - 4, html: `<span style="text-shadow:none">${v}</span>`, label: b.t("scoreTag", { n: i + 1, v }) });
      counter(out, `len${i}`, { x: art.x + nameW + 6, y: y + 1, w: dialW, h: rowH - 2 }, b.L, {
        t: b.t,
        label: b.t("ribbonFor", { n: i + 1, v }),
        value: d.lengths[i],
        min: 0,
        max: BOX_MAX,
        step: 1,
        disabled: b.shown,
        set: (x) => {
          d.lengths[i] = x;
          b.change("paper");
        },
      });
    });
    b.tapeY = b.rows.y + 5 * rowH + 8;
    const y = art.y + art.h - T;
    out.push(tag("piece", art.x, y, art.w - 270, T, b.t("piece")));
    counter(out, "cut", { x: art.x + art.w - 260, y, w: 260, h: T }, b.L, {
      t: b.t,
      label: b.t("piece"),
      value: d.cut,
      min: 0,
      max: BOX_MAX,
      step: 0.2,
      disabled: b.shown,
      set: (x) => {
        d.cut = x;
        b.change("tick");
      },
    });
  },
  draw(ctx, b) {
    const { art, fs } = b.L;
    const { x, y, h } = b.rows;
    const room = art.x + art.w - x - 8;
    const a = b.shown ? b.desk.answer : b.draft;
    const data = b.shown ? a.data : b.data;
    const m = mean(data);
    // Before the cut the scale knows only the student's ribbons, never the true distances.
    const far = Math.max(12, ...a.lengths.map((v) => v || 0), ...(b.shown ? data.map((v) => Math.abs(v - m)) : []));
    data.forEach((v, i) => {
      const cy = y + i * h + h / 2;
      const len = a.lengths[i] || 0;
      if (b.shown) {
        // The ribbon leaves the average flag toward its ball, and stops where it was cut.
        const mid = x + room / 2;
        const k = (room / 2 - 10) / far;
        ctx.fillStyle = "#f7f4ec";
        ctx.fillRect(mid - 1, cy - h / 2 + 3, 2, h - 6);
        const side = v < m ? -1 : 1;
        ctx.fillStyle = Math.abs(len - Math.abs(v - m)) < 1e-9 ? "#7fd4cf" : "#ff9d7a";
        ctx.fillRect(Math.min(mid, mid + side * len * k * b.rise), cy - 4, len * k * b.rise, 8);
        ctx.fillStyle = "#f2c15b";
        ctx.beginPath();
        ctx.arc(mid + (v - m) * k, cy, 9, 0, Math.PI * 2);
        ctx.fill();
      } else if (len) {
        ctx.fillStyle = "#e0704a";
        ctx.fillRect(x, cy - 6, (len / far) * room, 12);
        ctx.fillStyle = "#ffc3a6";
        ctx.fillRect(x, cy - 6, (len / far) * room, 3);
      }
    });
    // The five ribbons tied end to end; after the cut, five pieces of the student's length.
    const total = a.lengths.reduce((s, v) => s + (v || 0), 0);
    if (!total && !(b.shown && a.cut)) return;
    const k = (art.w - 30) / Math.max(total, b.shown ? a.cut * 5 : total, 1);
    let at = art.x + 8;
    a.lengths.forEach((v, i) => {
      ctx.fillStyle = i % 2 ? "#e0704a" : "#c65a37";
      ctx.fillRect(at, b.tapeY, (v || 0) * k, 14);
      at += (v || 0) * k;
    });
    if (b.shown) {
      ctx.strokeStyle = "#f7f4ec";
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) ctx.strokeRect(art.x + 8 + i * a.cut * k, b.tapeY - 3, a.cut * k * b.rise, 20);
    }
    ctx.fillStyle = "#f7f4ec";
    ctx.textAlign = "left";
    ctx.font = `700 ${fs * 0.85}px "Atkinson Hyperlegible", system-ui, sans-serif`;
    if (b.shown && !b.desk.done && a.cut * 5 > total) ctx.fillText(b.t("tapeOut"), art.x + 8, b.tapeY + 32);
    else if (b.shown && !b.desk.done && a.cut * 5 < total) ctx.fillText(b.t("leftOver"), art.x + 8, b.tapeY + 32);
  },
};

const build = {
  fresh: () => ({ points: [null, null, null, null, null] }),
  claim: (d) => ({ type: "build", points: d.points }),
  act: "print",
  widgets(b, out) {
    const { art, T, fs } = b.L;
    const d = b.draft;
    const padH = Math.max(T, fs * (b.L.narrow ? 4.4 : 3.2));
    out.push({ id: "coach", kind: "tag", cls: "paper tag", x: art.x, y: art.y, w: art.w - 2 * T - 14, h: padH, html: `<span style="text-shadow:none">${esc(b.t("coach", { mean: num(b.data.mean), mad: num(b.data.mad) }))}</span>` });
    const names = [1, 2, 3, 4, 5].map((n) => b.t("ball", { n }));
    const setAt = (i, v) => {
      d.points[i] = v;
      b.change("tick");
    };
    nudges(b, out, art.x + art.w - 2 * T - 6, art.y, names, d.points, BOX_MAX, setAt);
    const top = art.y + padH + 8;
    b.base = art.y + art.h - fs * 1.8;
    b.rails = posts(b, out, top, b.base - top - 56, names, d.points, BOX_MAX, setAt);
  },
  draw(ctx, b) {
    const { fs } = b.L;
    const R = b.rails;
    drawRails(ctx, b, R, b.draft.points, BOX_MAX);
    const ax = numberLine(ctx, R.line.x, b.base, R.line.w, 0, BOX_MAX, 5, 1, fs * 0.9);
    const set = b.draft.points.filter((v) => v !== null);
    dots(ctx, set, ax, b.base - 6, "#f2c15b", 8);
    if (!b.shown) return;
    const t = b.desk.answer.data;
    ctx.fillStyle = "#f7f4ec";
    ctx.fillRect(ax(t.mean) - 1.5, b.base - 52, 3, 50);
    ctx.fillStyle = b.desk.done ? "#7fd4cf" : "#ff9d7a";
    b.desk.answer.points.forEach((v, i) => ctx.fillRect(Math.min(ax(v), ax(t.mean)), b.base - 48 + i * 8, Math.abs(ax(v) - ax(t.mean)) * b.rise, 4));
  },
};

export const BENCH = { sort, hist, headline, mean: tips, boxplot: box, compare, beam, ribbons, build };
