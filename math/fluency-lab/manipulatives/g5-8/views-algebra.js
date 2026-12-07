// SVG views for the algebra and statistics models. The balance draws the Balance Builder's equation state; its
// moves are buttons (model.actions), so the scale is operated by keyboard or tap.
import * as B from "../../../../algebra-balance-scale/balance-model.js";
import { L, R, say } from "./model-kit.js";
import { balance, proportional, scatterplot, systems } from "./models-algebra.js";
import { esc, grid, lineAcross, plane } from "./svg-kit.js";

const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));
const txt = (x, y, s, cls = "mv-label", anchor = "middle") =>
  `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${esc(s)}</text>`;
const sgn = (n) => (n < 0 ? `−${-n}` : String(n));
const planeHit = (P, i) =>
  `<rect class="mv-plane-hit" data-plane="${i}" x="${P.pad}" y="${P.pad}" width="${P.w - 2 * P.pad}" height="${P.h - 2 * P.pad}"/>`;
const dot = (P, x, y, cls = "mv-point") =>
  `<circle class="${cls}" cx="${P.sx(x)}" cy="${P.sy(y)}" r="5"/>`;

export const algebraTilesView = {
  render(p, s, lang) {
    const xw = 48;
    const t = 22;
    const y0 = 16;
    let body = "";
    for (let r = 0; r < s.rows; r += 1) {
      const y = y0 + r * (t + 8);
      for (let i = 0; i < 4; i += 1) {
        const on = i < s.xs;
        body += `<rect class="mv-tile ${on ? "mv-q2-soft" : "mv-ghost"}" x="${36 + i * (xw + 4)}" y="${y}" width="${xw}" height="${t}" rx="3"${r === 0 ? ` data-tap='{"xs":${i + 1 === s.xs ? i : i + 1}}'` : ""}/>`;
        if (on) body += txt(36 + i * (xw + 4) + xw / 2, y + 16, "x", "mv-label mv-strong");
      }
      const sign = s.units < 0 ? -1 : 1;
      for (let j = 0; j < 3; j += 1) {
        const on = j < Math.abs(s.units);
        const x = 250 + (j % 3) * (t + 3);
        const yy = y;
        body += `<rect class="mv-tile ${on ? (sign < 0 ? "mv-neg" : "mv-q1-soft") : "mv-ghost"}" x="${x}" y="${yy}" width="${t}" height="${t}" rx="3"${r === 0 ? ` data-tap='{"units":${sign * (j + 1)}}'` : ""}/>`;
        if (on) body += txt(x + t / 2, yy + 16, sign < 0 ? "−1" : "1", "mv-tick mv-strong");
      }
      if (Math.abs(s.units) > 3)
        body += txt(330, y + 16, `+${Math.abs(s.units) - 3}`, "mv-tick", "start");
    }
    const X = s.rows * s.xs;
    const U = s.rows * s.units;
    const yEnd = y0 + s.rows * (t + 8);
    body += txt(
      180,
      yEnd + 22,
      say(
        L(`${X} x-tiles, ${sgn(U)} in unit tiles`, `${X} fichas x, ${sgn(U)} en fichas de unidad`),
        lang,
      ),
      "mv-label mv-strong",
    );
    const handles = [
      {
        x: 36 + s.xs * (xw + 4) - 2,
        y: y0 + t / 2,
        keyX: "xs",
        label: L("x-tiles per row", "Fichas x por fila"),
        map: (Xp) => ({ xs: clampN((Xp - 36) / (xw + 4), 0, 4) }),
      },
      {
        x: 16,
        y: yEnd - 4,
        keyY: "rows",
        invertY: true,
        label: L("Number of rows", "Número de filas"),
        map: (Xp, Yp) => ({ rows: clampN((Yp - y0) / (t + 8), 1, 6) }),
      },
    ];
    return { viewBox: `0 0 360 ${yEnd + 34}`, body, handles };
  },
};

function panTiles(side, cx, y) {
  let out = "";
  const xs = side.a;
  const n = side.b;
  const items = [];
  if (!R.isZero(xs)) {
    const count = R.isInt(xs) && Math.abs(xs.n) <= 6 ? Math.abs(xs.n) : 1;
    const label = count === 1 && !R.eq(R.abs(xs), R.ONE) ? `${R.fmt(R.abs(xs))}x` : "x";
    for (let i = 0; i < count; i += 1)
      items.push({ w: 26, label, cls: xs.n < 0 ? "mv-neg" : "mv-q2-soft" });
  }
  if (!R.isZero(n)) items.push({ w: 40, label: R.fmt(n), cls: n.n < 0 ? "mv-neg" : "mv-q1-soft" });
  const raw = items.reduce((a, it) => a + it.w + 3, 0);
  const k = raw > 150 ? 150 / raw : 1;
  for (const it of items) it.w *= k;
  const total = raw * k;
  let x = cx - total / 2;
  for (const it of items) {
    out += `<rect class="mv-tile ${it.cls}" x="${x}" y="${y - 26}" width="${it.w}" height="24" rx="3"/>${txt(x + it.w / 2, y - 9, it.label, "mv-tick mv-strong")}`;
    x += it.w + 3 * k;
  }
  return out;
}

export const balanceView = {
  render(p, s, lang) {
    const e = balance.current(s);
    let body = `<polygon class="mv-fulcrum" points="180,150 165,180 195,180"/><line class="mv-beam" x1="40" y1="150" x2="320" y2="150"/>`;
    body += `<line class="mv-string" x1="90" y1="150" x2="90" y2="112"/><line class="mv-string" x1="270" y1="150" x2="270" y2="112"/>`;
    body += `<path class="mv-pan" d="M10 112 h160 l-14 14 h-132 z"/><path class="mv-pan" d="M190 112 h160 l-14 14 h-132 z"/>`;
    body += panTiles(e.l, 90, 110) + panTiles(e.r, 270, 110);
    body += txt(180, 30, B.eqText(e, "x"), "mv-label mv-strong mv-big");
    body += txt(
      170,
      200,
      say(L("Level: both sides are equal", "Nivelada: los dos lados son iguales"), lang),
      "mv-tick",
    );
    return { viewBox: "0 0 360 212", body, handles: [] };
  },
};

export const proportionalView = {
  render(p, s) {
    const tab = proportional.table(p);
    const xmax = tab[3].x + 1;
    const ymax = Math.max(tab[3].y, 12) + 1;
    const P = plane({ xmin: 0, xmax, ymin: 0, ymax });
    let body = grid(P, { label: xmax > 10 ? 2 : 1, every: 1 }) + planeHit(P, 0);
    body += lineAcross(P, s.rise / s.run, 0, "mv-line mv-line-a");
    for (const t of tab) body += dot(P, t.x, t.y, "mv-point mv-data");
    body += `<line class="mv-guide" x1="${P.sx(0)}" y1="${P.sy(0)}" x2="${P.sx(s.run)}" y2="${P.sy(0)}"/><line class="mv-guide" x1="${P.sx(s.run)}" y1="${P.sy(0)}" x2="${P.sx(s.run)}" y2="${P.sy(s.rise)}"/>`;
    const handles = [
      {
        x: P.sx(Math.min(s.run, xmax)),
        y: P.sy(Math.min(s.rise, ymax)),
        keyX: "run",
        keyY: "rise",
        label: L("Line handle (run, rise)", "Control de la recta (avance, elevación)"),
        map: (X, Y) => ({ run: clampN(P.ix(X), 1, 6), rise: clampN(P.iy(Y), 0, 12) }),
      },
    ];
    return { viewBox: "0 0 320 320", body, handles };
  },
};

export const slopeView = {
  render(p, s) {
    const P = plane({ xmin: -10, xmax: 10, ymin: -10, ymax: 10 });
    let body = grid(P) + planeHit(P, 0);
    body += lineAcross(
      P,
      (p.y2 - p.y1) / (p.x2 - p.x1),
      p.y1 - ((p.y2 - p.y1) / (p.x2 - p.x1)) * p.x1,
      "mv-line mv-line-faint",
    );
    const cx = p.x1 + s.run;
    const cy = p.y1 + s.rise;
    body += `<line class="mv-run" x1="${P.sx(p.x1)}" y1="${P.sy(p.y1)}" x2="${P.sx(cx)}" y2="${P.sy(p.y1)}"/><line class="mv-rise" x1="${P.sx(cx)}" y1="${P.sy(p.y1)}" x2="${P.sx(cx)}" y2="${P.sy(cy)}"/>`;
    body +=
      dot(P, p.x1, p.y1, "mv-point mv-data") +
      txt(P.sx(p.x1) - 8, P.sy(p.y1) - 8, "P", "mv-label mv-strong", "end");
    body +=
      dot(P, p.x2, p.y2, "mv-point mv-data") +
      txt(P.sx(p.x2) + 8, P.sy(p.y2) - 8, "Q", "mv-label mv-strong", "start");
    if (s.run)
      body += txt(
        (P.sx(p.x1) + P.sx(cx)) / 2,
        P.sy(p.y1) + (s.rise > 0 ? 16 : -8),
        `${sgn(s.run)}`,
        "mv-tick mv-strong",
      );
    if (s.rise)
      body += txt(
        P.sx(cx) + 8,
        (P.sy(p.y1) + P.sy(cy)) / 2,
        `${sgn(s.rise)}`,
        "mv-tick mv-strong",
        "start",
      );
    const handles = [
      {
        x: P.sx(cx),
        y: P.sy(cy),
        keyX: "run",
        keyY: "rise",
        label: L("End of the walk from P", "Final del recorrido desde P"),
        map: (X, Y) => ({
          run: clampN(P.ix(X), -10, 10) - p.x1,
          rise: clampN(P.iy(Y), -10, 10) - p.y1,
        }),
      },
    ];
    return { viewBox: "0 0 320 320", body, handles };
  },
};

export const linearGraphView = {
  render(p, s) {
    const P = plane({ xmin: -10, xmax: 10, ymin: -10, ymax: 10 });
    let body = grid(P) + planeHit(P, 1);
    body += lineAcross(P, s.rise / s.run, s.b, "mv-line mv-line-a");
    body += `<line class="mv-run" x1="${P.sx(0)}" y1="${P.sy(s.b)}" x2="${P.sx(s.run)}" y2="${P.sy(s.b)}"/><line class="mv-rise" x1="${P.sx(s.run)}" y1="${P.sy(s.b)}" x2="${P.sx(s.run)}" y2="${P.sy(s.b + s.rise)}"/>`;
    const handles = [
      {
        x: P.sx(0),
        y: P.sy(s.b),
        keyY: "b",
        label: L("y-intercept", "Intersección con el eje y"),
        map: (X, Y) => ({ b: clampN(P.iy(Y), -8, 8) }),
      },
      {
        x: P.sx(s.run),
        y: P.sy(s.b + s.rise),
        keyX: "run",
        keyY: "rise",
        label: L("Slope handle (run, rise)", "Control de pendiente (avance, elevación)"),
        map: (X, Y) => ({ run: clampN(P.ix(X), 1, 4), rise: clampN(P.iy(Y) - s.b, -6, 6) }),
      },
    ];
    return {
      viewBox: "0 0 320 320",
      body,
      handles,
    };
  },
};

export const systemsView = {
  render(p, s) {
    const P = plane({ xmin: -10, xmax: 10, ymin: -10, ymax: 10 });
    let body = grid(P) + planeHit(P, 0);
    body +=
      lineAcross(P, p.m1, p.b1, "mv-line mv-line-a") +
      lineAcross(P, p.m2, p.b2, "mv-line mv-line-b");
    const lab = (m, b, n, cls) => {
      const x = m === 0 ? 7 : Math.max(-9, Math.min(9, (8 * Math.sign(m) - b) / m));
      const y = m * x + b;
      return txt(
        P.sx(x) + 6,
        P.sy(Math.max(-9, Math.min(9, y))) - 6,
        `${n}: ${systems.lineText(m, b)}`,
        `mv-tick mv-strong ${cls}`,
        "start",
      );
    };
    body += lab(p.m1, p.b1, "1", "mv-a") + lab(p.m2, p.b2, "2", "mv-b");
    const handles = [
      {
        x: P.sx(s.x),
        y: P.sy(s.y),
        keyX: "x",
        keyY: "y",
        label: L("Point", "Punto"),
        map: (X, Y) => ({ x: clampN(P.ix(X), -10, 10), y: clampN(P.iy(Y), -10, 10) }),
      },
    ];
    return { viewBox: "0 0 320 320", body, handles };
  },
};

export const exponentsView = {
  render(p, s, lang) {
    let body = "";
    const w = 34;
    for (let i = 0; i < 8; i += 1) {
      const on = i < s.factors;
      const x = 10 + i * (w + 8);
      body += `<rect class="mv-tile ${on ? "mv-q3-soft" : "mv-ghost"}" x="${x}" y="50" width="${w}" height="34" rx="4" data-tap='{"factors":${i + 1 === s.factors ? i : i + 1}}'/>`;
      if (on) body += txt(x + w / 2, 72, String(p.base), "mv-label mv-strong");
      if (on && i < s.factors - 1) body += txt(x + w + 4, 72, "×", "mv-tick");
    }
    if (p.mode === "product") {
      const bx = (n0, n, label) => {
        const x = 10 + n0 * (w + 8);
        const width = n * (w + 8) - 8;
        return `<path class="mv-bracket" d="M${x} 42 v-8 h${width} v8"/>${txt(x + width / 2, 26, label, "mv-tick mv-strong")}`;
      };
      body += bx(0, p.m, `${p.base}^${p.m}`) + bx(p.m, p.n, `${p.base}^${p.n}`);
    }
    const value = p.base ** s.factors;
    body += txt(
      180,
      112,
      say(L(`${p.base}^${s.factors} = ${value}`, `${p.base}^${s.factors} = ${value}`), lang),
      "mv-label mv-strong",
    );
    const handles = [
      {
        x: 10 + s.factors * (w + 8) - 4,
        y: 67,
        keyX: "factors",
        label: L("End of the chain", "Final de la cadena"),
        map: (X) => ({ factors: clampN((X - 10 + 4) / (w + 8), 0, 8) }),
      },
    ];
    return { viewBox: "0 0 350 124", body, handles };
  },
};

export const scatterplotView = {
  render(p, s) {
    const P = plane({ xmin: 0, xmax: 11, ymin: 0, ymax: 30, h: 300 });
    let body = grid(P, { every: 1, label: 5 }) + planeHit(P, 1);
    for (const pt of scatterplot.points(p))
      body += dot(P, pt.x, R.toNumber(pt.y), "mv-point mv-data");
    body += lineAcross(P, s.rise / s.run, s.b, "mv-line mv-line-a");
    const handles = [
      {
        x: P.sx(0),
        y: P.sy(s.b),
        keyY: "b",
        label: L("Line height at x = 0", "Altura de la recta en x = 0"),
        map: (X, Y) => ({ b: clampN(P.iy(Y), 0, 30) }),
      },
      {
        x: P.sx(s.run * 2),
        y: P.sy(Math.max(0, Math.min(30, s.b + s.rise * 2))),
        keyX: "run",
        keyY: "rise",
        label: L("Slope handle", "Control de pendiente"),
        map: (X, Y) => ({
          run: clampN(P.ix(X) / 2, 1, 4),
          rise: clampN((P.iy(Y) - s.b) / 2, -6, 6),
        }),
      },
    ];
    return { viewBox: "0 0 320 300", body, handles };
  },
};
